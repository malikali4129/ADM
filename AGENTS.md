# ADM (Ali Download Manager) — Project & Agent Handoff

This file provides full context so you can continue development seamlessly in **`D:\Work\Github Repositories\ADM`**.

## 1. Project Overview & Branding
* **Name:** **ADM** (**Ali Download Manager**)
* **Target GitHub Repo:** `https://github.com/malikali4129/adm`
* **Auto-Updater Endpoint:** `https://github.com/malikali4129/adm/releases/latest/download/latest.json` (`app/src-tauri/tauri.conf.json` → `plugins.updater`)
* **Binaries & IDs:**
  * Desktop app: `adm.exe` (`dev.adm.manager`, data dir `%APPDATA%\ADM`, DB `adm.db`, env override `ADM_DATA_DIR`)
  * Native messaging host: `adm-native-host.exe` (`HOST_NAME = "dev.adm.host"`, Firefox Gecko ID `adm@alidownloadmanager.app`)
  * Partial download files: `.<filename>.admpart`
* **Stack:**
  * `app/` — React 19 + TypeScript + Vite UI + Tauri 2.12 (`app/src-tauri/`)
  * `crates/adm-engine` — Multi-connection HTTP/HTTPS, FTP/FTPS, HLS, DASH download engine
  * `crates/adm-core` — SQLite DB, queues, scheduler, categories, site grabber, clipboard monitor, `yt-dlp`/`ffmpeg` manager, `librqbit` torrents, loopback IPC server
  * `crates/adm-native-host` — Browser ↔ app native messaging relay
  * `crates/adm-video`, `crates/adm-torrent`, `crates/adm-testserver`
  * `extension/` — Chromium & Firefox MV3 browser extension (`npm run build --prefix extension`)

## 2. Local Windows Dev Environment (`D:\DEV`)
All toolchains and caches are configured on `D:\DEV` (not `C:\`):
* `RUSTUP_HOME=D:\DEV\rustup`
* `CARGO_HOME=D:\DEV\cargo`
* `PLAYWRIGHT_BROWSERS_PATH=D:\DEV\pw-browsers`
* `npm` global cache: `D:\DEV\npm-cache`
* Visual Studio Build Tools: `D:\DEV\VSBuildTools`

## 3. What Has Already Been Completed
1. **Full Rebrand & Cleanup:**
   * Removed `site/`, `marketing/`, `.github/FUNDING.yml`, and all open-source/GitHub-star prompts from UI (`Onboarding.tsx`, `SettingsSheet.tsx`, `WhatsNewSheet.tsx`, `UpdateBanner.tsx`).
   * Renamed all `crates/prism-*` crates to `crates/adm-*` and replaced `prism` / `Prism` / `PRISM` across the entire source, scripts, installers, and locales.
   * Replaced `app/src/components/LogoMark.tsx` with the ADM mark.
2. **Feature 1 — OLED Black Top-Center Download Pill:**
   * `app/src/windows/PillWindow.tsx` & `app/src/styles/windows.css`: OLED black (`#000000`) Dynamic-Island-style pill at top-center of the primary monitor (`place_top_center` in `app/src-tauri/src/windows.rs`).
   * Appears immediately when a download starts (`maybe_open_progress_window` in `app/src-tauri/src/main.rs`), animates upward into a compact pill with a live progress fill, expands on hover with active download details + Pause/Resume/Cancel/Open ADM controls, and auto-hides 3.5s after completion.
   * Controlled by `general.showDownloadPill` (`crates/adm-core/src/settings.rs`, `app/src/lib/types.ts`, **Settings → General → Show top download pill**).

## 4. Common Commands
```powershell
# Run full desktop app in dev mode (builds sidecar + Vite + Tauri)
cd "D:\Work\Github Repositories\ADM\app"
npm run tauri:dev

# Run JS/TS tests & builds
npm test --prefix app && npm run typecheck --prefix app && npm run build --prefix app
npm test --prefix extension && npm run typecheck --prefix extension && npm run build --prefix extension

# Run Rust workspace tests (use -j 2 on Windows to avoid parallel LLVM OOM)
cargo test --workspace --exclude adm-app -j 2
cargo check -p adm-app -j 2
```

## 5. Next Steps
* User will open this workspace (`D:\Work\Github Repositories\ADM`) and provide additional custom features to build on top of ADM.
