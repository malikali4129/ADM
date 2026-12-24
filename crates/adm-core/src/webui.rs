//! Lightweight LAN Mobile Web Remote (`http://<lan-ip>:<port>`).
//!
//! Serves a single embedded ~10 KB mobile-first SPA and a tiny JSON API over `axum`.
//! Uses zero extra crates, binds only when enabled in Settings, and consumes virtually
//! zero CPU/RAM when idle.

use crate::events::CaptureSource;
use crate::manager::{Core, NewItem};
use crate::model::Status;
use crate::settings::WebUiSettings;
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::response::{Html, IntoResponse};
use axum::routing::{get, post};
use axum::{Json, Router};
use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use std::net::{SocketAddr, UdpSocket};
use tokio::sync::oneshot;

const INDEX_HTML: &str = include_str!("webui.html");

/// Runtime status returned to the desktop Settings UI.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WebUiStatus {
    pub running: bool,
    pub port: u16,
    pub urls: Vec<String>,
    pub error: Option<String>,
}

/// Manages the lifecycle of the optional LAN Web Remote server.
#[derive(Default)]
pub struct WebUiController {
    inner: Mutex<Option<Running>>,
    last_error: Mutex<Option<String>>,
}

struct Running {
    port: u16,
    shutdown: oneshot::Sender<()>,
}

impl WebUiController {
    pub fn new() -> Self {
        Self::default()
    }

    /// Start, stop, or restart the server to match `cfg`.
    pub fn sync(&self, core: Core, cfg: &WebUiSettings) {
        let mut guard = self.inner.lock();
        if !cfg.enabled {
            if let Some(prev) = guard.take() {
                let _ = prev.shutdown.send(());
                tracing::info!("mobile web remote stopped");
            }
            *self.last_error.lock() = None;
            return;
        }
        let port = cfg.port.max(1024);
        if let Some(prev) = guard.as_ref()
            && prev.port == port
        {
            return;
        }
        if let Some(prev) = guard.take() {
            let _ = prev.shutdown.send(());
        }
        let (tx, rx) = oneshot::channel::<()>();
        let addr = SocketAddr::from(([0, 0, 0, 0], port));
        let err_slot = self.last_error.lock();
        drop(err_slot);

        match std::net::TcpListener::bind(addr) {
            Ok(std_listener) => {
                if let Err(e) = std_listener.set_nonblocking(true) {
                    *self.last_error.lock() = Some(format!("Web remote failed: {e}"));
                    return;
                }
                let Ok(listener) = tokio::net::TcpListener::from_std(std_listener) else {
                    *self.last_error.lock() = Some("Web remote listener init failed".into());
                    return;
                };
                *self.last_error.lock() = None;
                *guard = Some(Running { port, shutdown: tx });
                tracing::info!("mobile web remote listening on http://0.0.0.0:{port}");
                let app = router(core);
                tokio::spawn(async move {
                    let srv = axum::serve(listener, app).with_graceful_shutdown(async move {
                        let _ = rx.await;
                    });
                    if let Err(e) = srv.await {
                        tracing::warn!("mobile web remote error: {e}");
                    }
                });
            }
            Err(e) => {
                let msg = format!("Port {port} unavailable: {e}");
                tracing::warn!("mobile web remote: {msg}");
                *self.last_error.lock() = Some(msg);
            }
        }
    }

    pub fn status(&self, cfg: &WebUiSettings) -> WebUiStatus {
        let running = self.inner.lock().as_ref().map(|r| r.port);
        let port = running.unwrap_or_else(|| cfg.port.max(1024));
        let urls = if running.is_some() {
            lan_urls(port)
        } else {
            Vec::new()
        };
        WebUiStatus {
            running: running.is_some(),
            port,
            urls,
            error: self.last_error.lock().clone(),
        }
    }
}

/// Detect the PC's primary LAN IPv4 address (no packets sent) + localhost fallback.
pub fn lan_urls(port: u16) -> Vec<String> {
    let mut urls = Vec::new();
    if let Ok(sock) = UdpSocket::bind("0.0.0.0:0")
        && sock.connect("8.8.8.8:80").is_ok()
        && let Ok(local) = sock.local_addr()
        && let std::net::IpAddr::V4(ip) = local.ip()
        && !ip.is_loopback()
    {
        urls.push(format!("http://{ip}:{port}"));
    }
    urls.push(format!("http://127.0.0.1:{port}"));
    urls
}

fn router(core: Core) -> Router {
    Router::new()
        .route("/", get(index))
        .route("/api/state", get(api_state))
        .route("/api/pause", post(api_pause))
        .route("/api/resume", post(api_resume))
        .route("/api/cancel", post(api_cancel))
        .route("/api/pause-all", post(api_pause_all))
        .route("/api/resume-all", post(api_resume_all))
        .route("/api/queue/start", post(api_queue_start))
        .route("/api/queue/stop", post(api_queue_stop))
        .route("/api/redownload", post(api_redownload))
        .route("/api/add", post(api_add))
        .with_state(core)
}

fn authorized(core: &Core, headers: &HeaderMap) -> bool {
    let expected = core.settings().web_ui.pin;
    let expected = expected.trim();
    if expected.is_empty() {
        return true;
    }
    headers
        .get("x-adm-pin")
        .and_then(|v| v.to_str().ok())
        .is_some_and(|got| got.trim() == expected)
}

async fn index() -> Html<&'static str> {
    Html(INDEX_HTML)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RemoteItem {
    id: String,
    file_name: String,
    status: String,
    size: Option<u64>,
    downloaded: u64,
    pct: f64,
    speed: u64,
    eta_secs: Option<u64>,
    host: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RemoteQueue {
    id: String,
    name: String,
    running: bool,
    items: Vec<RemoteItem>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RemoteState {
    version: String,
    total_speed: u64,
    active_count: usize,
    queued_count: usize,
    completed_count: usize,
    active: Vec<RemoteItem>,
    queues: Vec<RemoteQueue>,
    history: Vec<RemoteItem>,
}

async fn api_state(State(core): State<Core>, headers: HeaderMap) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return (StatusCode::UNAUTHORIZED, Json(serde_json::json!({"error": "PIN required"})))
            .into_response();
    }
    let boot = core.bootstrap();

    let mut total_speed = 0u64;
    let mut active = Vec::new();
    let mut history = Vec::new();
    let mut active_count = 0usize;
    let mut queued_count = 0usize;
    let mut completed_count = 0usize;

    let to_remote = |it: &crate::model::DownloadItem| -> (Status, RemoteItem) {
        let pr = if it.status.is_active() {
            core.item_details(&it.id).and_then(|d| d.progress)
        } else {
            None
        };
        let status = pr.as_ref().map(|p| p.status).unwrap_or(it.status);
        let downloaded = pr.as_ref().map(|p| p.downloaded).unwrap_or(it.downloaded);
        let size = pr.as_ref().and_then(|p| p.size).or(it.size);
        let pct = match size {
            Some(t) if t > 0 => (downloaded as f64 / t as f64 * 100.0).clamp(0.0, 100.0),
            _ if status == Status::Completed => 100.0,
            _ => 0.0,
        };
        let speed = pr.as_ref().map(|p| p.speed).unwrap_or(0);
        let eta_secs = pr.as_ref().and_then(|p| p.eta_secs);
        let host = url::Url::parse(&it.url)
            .ok()
            .and_then(|u| u.host_str().map(str::to_string))
            .unwrap_or_default();
        (
            status,
            RemoteItem {
                id: it.id.clone(),
                file_name: it.file_name.clone(),
                status: status.as_str().to_string(),
                size,
                downloaded,
                pct,
                speed,
                eta_secs,
                host,
            },
        )
    };

    for it in boot.items.iter().filter(|i| !i.trashed) {
        let (st, ri) = to_remote(it);
        if st.is_active() {
            active_count += 1;
            total_speed = total_speed.saturating_add(ri.speed);
            active.push(ri);
        } else if st == Status::Queued {
            queued_count += 1;
            active.push(ri);
        } else if st == Status::Paused || st == Status::Idle {
            active.push(ri);
        } else {
            if st == Status::Completed {
                completed_count += 1;
            }
            history.push(ri);
        }
    }

    history.truncate(60);

    let queues: Vec<RemoteQueue> = boot
        .queues
        .iter()
        .map(|q| {
            let qitems: Vec<RemoteItem> = boot
                .items
                .iter()
                .filter(|i| !i.trashed && i.queue_id.as_deref() == Some(q.id.as_str()))
                .map(|i| to_remote(i).1)
                .collect();
            RemoteQueue {
                id: q.id.clone(),
                name: q.name.clone(),
                running: q.running,
                items: qitems,
            }
        })
        .collect();

    Json(RemoteState {
        version: boot.version,
        total_speed,
        active_count,
        queued_count,
        completed_count,
        active,
        queues,
        history,
    })
    .into_response()
}

#[derive(Deserialize)]
struct IdsBody {
    ids: Vec<String>,
}

#[derive(Deserialize)]
struct IdBody {
    id: String,
}

#[derive(Deserialize)]
struct AddBody {
    url: String,
}

async fn api_pause(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<IdsBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    core.pause_items(&body.ids);
    Json(serde_json::json!({"ok": true, "message": "Paused"})).into_response()
}

async fn api_resume(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<IdsBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    core.start_items(&body.ids);
    Json(serde_json::json!({"ok": true, "message": "Resumed"})).into_response()
}

async fn api_cancel(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<IdsBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let permanent = !core.settings().general.use_trash;
    let _ = core.delete_items(&body.ids, false, permanent).await;
    Json(serde_json::json!({"ok": true, "message": "Cancelled"})).into_response()
}

async fn api_pause_all(State(core): State<Core>, headers: HeaderMap) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    core.pause_all();
    Json(serde_json::json!({"ok": true, "message": "Paused all"})).into_response()
}

async fn api_resume_all(State(core): State<Core>, headers: HeaderMap) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    core.resume_all();
    Json(serde_json::json!({"ok": true, "message": "Resumed all"})).into_response()
}

async fn api_queue_start(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<IdBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    core.start_queue(&body.id);
    Json(serde_json::json!({"ok": true, "message": "Queue started"})).into_response()
}

async fn api_queue_stop(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<IdBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    core.stop_queue(&body.id);
    Json(serde_json::json!({"ok": true, "message": "Queue stopped"})).into_response()
}

async fn api_redownload(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<IdBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    match core.redownload(&body.id) {
        Ok(()) => Json(serde_json::json!({"ok": true, "message": "Restarted"})).into_response(),
        Err(e) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"error": e.to_string()})),
        )
            .into_response(),
    }
}

async fn api_add(
    State(core): State<Core>,
    headers: HeaderMap,
    Json(body): Json<AddBody>,
) -> impl IntoResponse {
    if !authorized(&core, &headers) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let url = body.url.trim().to_string();
    if !(url.contains("://") || url.starts_with("magnet:")) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"error": "Enter a valid http(s), ftp, or magnet link"})),
        )
            .into_response();
    }
    let info = core.capture(
        NewItem {
            url,
            ..Default::default()
        },
        CaptureSource::Manual,
    );
    match core.confirm_capture_default(&info.id) {
        Ok(name) => Json(serde_json::json!({"ok": true, "message": format!("Added {name}")}))
            .into_response(),
        Err(e) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"error": e.to_string()})),
        )
            .into_response(),
    }
}
