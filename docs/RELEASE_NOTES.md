# ADM 1.2.12 — Ali Download Manager

A fast multi-connection download manager for Windows, Linux and macOS, with browser integration,
video downloads, queues, torrents, and a Dynamic-Island-style download pill.

## What's new in 1.2.12

* **OLED Black Top-Center Download Pill.** Shows live download progress in a compact pill at
  the top center of your screen, expands on hover with Pause, Resume, Cancel, and Open ADM
  controls, and auto-hides after completion. Configurable in **Settings → General**, including
  notch attachment, position, and monitor selection.
* **Side-by-side Stable & Dev profiles.** Stable builds install as `ADM` (`%APPDATA%\ADM`,
  `dev.adm.host`) and local development builds run independently as `ADM Dev`
  (`%APPDATA%\ADM-Dev`, `dev.adm.host.dev`), so both can run simultaneously on the same PC.
* **Full ADM rebrand & polish.** Updated binaries (`adm`, `adm-native-host`), icons, locales,
  installers, and browser extension manifests.

## Downloads

| Your system | File | Install location |
|---|---|---|
| Windows 10 / 11 (recommended) | `ADM_1.2.12_x64-setup.exe` | `%LOCALAPPDATA%\ADM` (current user) |
| Windows 10 / 11 (all users) | `ADM_1.2.12_x64_en-US.msi` | `%ProgramFiles%\ADM` (per machine) |
| Windows 10 / 11 (portable) | `ADM-1.2.12-windows-x64-portable.zip` | Portable (`.\data` next to `adm.exe`) |
| macOS — Apple Silicon | `ADM_1.2.12_aarch64.dmg` | `/Applications/ADM.app` |
| macOS — Intel | `ADM_1.2.12_x64.dmg` | `/Applications/ADM.app` |
| Ubuntu / Debian / Mint | `ADM_1.2.12_amd64.deb` | System package |
| Fedora / openSUSE | `ADM-1.2.12-1.x86_64.rpm` | System package |
| Any Linux | `ADM_1.2.12_amd64.AppImage` | Portable AppImage |
| Browser extension | `adm-chromium.zip` · `adm-firefox.zip` | Load in Chrome/Edge/Brave/Firefox |

Verify downloads with `SHA256SUMS.txt`.

## Known limitations

* The installers are **not code-signed**:
  * **Windows SmartScreen:** click **More info → Run anyway**.
  * **macOS:** run `xattr -dr com.apple.quarantine /Applications/ADM.app` once (or **System
    Settings → Privacy & Security → Open Anyway**).
* **In-app updater manifest (`latest.json`)** is omitted when the release is built without
  `TAURI_SIGNING_PRIVATE_KEY`; download newer releases from
  [GitHub Releases](https://github.com/malikali4129/ADM/releases).
* Flatpak browsers on Linux can't talk to native apps due to the browser sandbox — use the
  deb/rpm version of your browser.

Found a bug? [Open an issue](https://github.com/malikali4129/ADM/issues/new/choose).
