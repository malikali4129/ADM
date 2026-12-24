# ADM (Ali Download Manager) — Developer & AI Agent Guide

This file is the single source of truth for developing, releasing, and syncing upstream features into **`D:\Work\Github Repositories\ADM`**.

---

## 1. Project Identity & Paths

* **Name:** **ADM** (**Ali Download Manager**)
* **GitHub Repo:** `https://github.com/malikali4129/ADM`
* **Upstream Repo:** `https://github.com/FortoGraphy/prism-download-manager` (local mirror: `D:\Work\Github Repositories\prism-download-manager`)
* **Last Synced Upstream Baseline:** `1c7441f` (**Prism `1.4.3`**)
* **Auto-Updater Endpoint:** `https://github.com/malikali4129/ADM/releases/latest/download/latest.json` (`app/src-tauri/tauri.conf.json` → `plugins.updater`)
* **Updater Signing Key:** `D:\DEV\adm-updater.key` (private — **never commit!**) / `D:\DEV\adm-updater.key.pub` (embedded in `tauri.conf.json`).
* **Stable vs. Dev Side-by-Side Profiles** *(both can run simultaneously on the same PC)*:

| Setting | Stable (`ADM`) | Dev (`ADM Dev`, `npm run tauri:dev`) |
|---|---|---|
| Product / Window | `ADM` (`tauri.conf.json`) | `ADM Dev` (`tauri.dev.conf.json`) |
| App Identifier | `dev.adm.manager` | `dev.adm.manager.dev` |
| Install Location (NSIS) | `%LOCALAPPDATA%\ADM` | *(runs from `target/debug/adm.exe`)* |
| Data Directory | `%APPDATA%\ADM` (`adm.db`) | `%APPDATA%\ADM-Dev` (`adm.db`) |
| Native Host Name | `dev.adm.host` | `dev.adm.host.dev` |
| Chrome / Firefox Ext IDs | `mmcdeiglkbfbicdjboocmhehodogilfl` / `adm@alidownloadmanager.app` | `kfnkpfppfikbahbafdhbjhplpgoclpoj` / `adm-dev@alidownloadmanager.app` |

---

## 2. Local Windows Dev Environment (`D:\DEV`)

All toolchains and caches live on `D:\DEV` (not `C:\`):
* `RUSTUP_HOME=D:\DEV\rustup`
* `CARGO_HOME=D:\DEV\cargo`
* `NPM_CONFIG_CACHE=D:\DEV\npm-cache`
* `NPM_CONFIG_PREFIX=D:\DEV\npm-global`
* `PLAYWRIGHT_BROWSERS_PATH=D:\DEV\pw-browsers`
* Visual Studio Build Tools 2022 (MSVC v143 + Windows 11 SDK): `D:\DEV\VSBuildTools2022`

> **PowerShell tip:** If PowerShell execution policy blocks `npm.ps1`, invoke `npm.cmd` and `npx.cmd`. Always pass `-j 2` (or `CARGO_BUILD_JOBS=2`) on Windows to avoid parallel LLVM OOM.

---

## 3. Common Development Commands

```powershell
# First-time or after cleaning caches
npm.cmd ci --prefix app
npm.cmd ci --prefix extension
npm.cmd run build --prefix extension

# Run ADM Dev side-by-side with Stable ADM (hot-reloads Vite + Rust)
$env:CARGO_BUILD_JOBS = "2"
cd "D:\Work\Github Repositories\ADM\app"
npm.cmd run tauri:dev

# Frontend & extension checks
npm.cmd run typecheck --prefix app; npm.cmd run build --prefix app
npm.cmd run typecheck --prefix extension; npm.cmd run build --prefix extension

# Rust workspace checks
cargo check --workspace -j 2
cargo check -p adm-app --features dev-profile -j 2
cargo test --workspace --exclude adm-app -j 2
cargo clippy --workspace --all-targets -- -D warnings -j 2
```

---

## 4. Clean Windows Release & In-App Auto-Update Flow

Only **one** GitHub Actions workflow exists: [`.github/workflows/release.yml`](.github/workflows/release.yml) (Windows-only, cached with `Swatinem/rust-cache` + npm cache for fast ~2–4 min builds).

### Published Release Assets (Windows-only, no clutter)
1. `ADM_<ver>_x64-setup.exe` — NSIS installer (`%LOCALAPPDATA%\ADM`, bundles Chromium & Firefox extensions inside `extension/`, registers `adm-native-host.exe` & `magnet:` handler, supports silent in-app auto-update).
2. `latest.json` — Tauri in-app updater manifest (generated automatically when `TAURI_SIGNING_PRIVATE_KEY` is set in GitHub Secrets).
3. `SHA256SUMS.txt` — SHA-256 checksum of the installer.

### How to Cut a New Release
1. Bump version to `X.Y.Z` in all 4 places:
   * `Cargo.toml` (`[workspace.package].version`)
   * `app/src-tauri/tauri.conf.json` (`version`)
   * `app/package.json` & `app/package-lock.json` (`version`)
2. Update `docs/RELEASE_NOTES.md` (`## What's new in X.Y.Z` — `make-latest-json.py` extracts this section for the in-app update dialog).
3. Commit, tag `vX.Y.Z`, and push:
   ```powershell
   git add -A
   git commit -m "Release vX.Y.Z"
   git tag -a vX.Y.Z -m "ADM vX.Y.Z"
   git push origin main vX.Y.Z
   ```
4. GitHub Actions builds, signs, generates `latest.json`, and publishes the release. Existing installed ADM apps automatically detect and install the update in-app!

### GitHub Secret for In-App Auto-Update
In `https://github.com/malikali4129/ADM/settings/secrets/actions`, keep:
* `TAURI_SIGNING_PRIVATE_KEY` = full contents of `D:\DEV\adm-updater.key`

---

## 5. AI Agent Guidelines — Syncing Future Upstream Commits Easily

When asked to port new features or fixes from `FortoGraphy/prism-download-manager`, follow this exact checklist:

### A. Inspect Only the Delta Since Last Sync
```powershell
$up = "D:\Work\Github Repositories\prism-download-manager"
git -C $up pull
git -C $up log --oneline 1c7441f..HEAD
git -C $up diff --name-status 1c7441f..HEAD
```
*(Update the "Last Synced Upstream Baseline" SHA in Section 1 after every sync!)*

### B. Deterministic Rebrand Mapping (Apply to Text Files Only, Never Binaries)
1. `crates/prism-*` → `crates/adm-*` (folder & crate names)
2. `https://github.com/FortoGraphy/prism-download-manager` → `https://github.com/malikali4129/ADM`
3. `FortoGraphy/prism-download-manager` → `malikali4129/ADM`
4. `prism@prismdownload.app` → `adm@alidownloadmanager.app`
5. Case-sensitive: `PRISM` → `ADM`, `Prism` → `ADM`, `prism` → `adm`

### C. ADM Customizations That MUST Always Be Preserved
1. **OLED Black Notch / Dynamic Island Pill + Real-Time Adjuster:**
   * `app/src/windows/PillWindow.tsx` (lightweight GPU CSS, working Pause/Resume/Cancel, live preview, tight `resize_pill` bounds)
   * `app/src/styles/windows.css` (`.pill-frame`, `.pill-stage`, `.adm-pill*`)
   * `app/src/views/sheets/SettingsSheet.tsx` (`NotchPlacement` adjuster)
   * `crates/adm-core/src/settings.rs` (`PillPosition`, `PillStyle`, `show_download_pill`, `download_pill_*`)
   * `app/src-tauri/src/windows.rs` (`"pill"` spec, `target_pill_monitor`, `place_pill`, `reposition_pill`, `resize_pill`, `open_pill`, `restore_main` `920×560` min size)
   * `app/src-tauri/src/commands.rs` & `app/src-tauri/src/main.rs` (`resize_pill`, `reposition_pill`, `open_pill`)
   * `app/src/App.tsx`, `app/src/lib/route.ts`, `app/src/lib/types.ts`, `app/src/lib/mock.ts`, `app/src/components/WindowFrame.tsx`
2. **Side-by-Side `ADM Dev` Profile:**
   * `app/src-tauri/tauri.dev.conf.json` (must keep full window geometry `1320×820`, `minWidth: 920`, `minHeight: 560`, `decorations: false`, `transparent: true`)
   * `[features] dev-profile` in `crates/adm-core/Cargo.toml`, `crates/adm-native-host/Cargo.toml`, `app/src-tauri/Cargo.toml`
   * `dev-profile` guards in `crates/adm-core/src/paths.rs`, `crates/adm-native-host/src/{lib.rs,paths.rs,registration.rs}`
   * `scripts/build-sidecar.mjs` (`--dev-profile`), `app/package.json` (`tauri:dev`, `build:sidecar:debug`)
   * `extension/build.mjs` (`--dev`), `extension/src/shared/protocol.ts` (`__NATIVE_HOST_NAME__`), `extension/keys/dev-public-key.txt`
3. **ADM Branding & Release Pipeline:**
   * `app/src/components/LogoMark.tsx`
   * `.github/workflows/release.yml` (Windows-only fast NSIS release)
   * `scripts/make-latest-json.py` & `app/src-tauri/tauri.conf.json` (`plugins.updater.pubkey` & `endpoints`)

### D. Upstream Items Intentionally Excluded From ADM
Do **not** port these unless the user explicitly asks:
* **MCP & CLI:** `crates/adm-native-host/src/{cli,control,mcp}.rs`, `crates/adm-core/src/manager/control.rs`, Settings → MCP & CLI.
* **Upstream-only branding/telemetry:** `announcements.rs`, `AnnouncementSheet.tsx`, `lib/announcements*`, FortoGraphy Discord links, GitHub-star/funding prompts, `.well-known/funding-manifest-urls`, `site/`, `marketing/`, `fuzz/`.
* **MSIX Store packaging:** `app/src-tauri/src/packaged.rs`.
* **Extra languages:** Only keep `en`, `ar`, `cs`, `de`, `es`, `fr`, `id`, `it`, `pt`, `ru`, `tr`, `vi`, `zh` (skip `bn`, `el`, `fa`/Jalali, `hy`, `ja`, `pl`, `zh-TW` and extension `fa`/`ja`).

### E. Post-Sync Verification Checklist
1. Audit for zero stray `Prism` / `FortoGraphy` / `prismdl` strings across `crates/`, `app/src/`, `app/src-tauri/src/`, `extension/src/`, `packaging/`.
2. Run `npm.cmd run typecheck --prefix app`, `npm.cmd run build --prefix app`, `npm.cmd run build --prefix extension`.
3. Run `cargo check --workspace -j 2` and `cargo check -p adm-app --features dev-profile -j 2`.
4. Confirm `ADM Dev` (`npm.cmd run tauri:dev`) runs cleanly side-by-side with stable `ADM` and the OLED notch Preview works.
