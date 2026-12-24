# ADM 1.4.3 — Ali Download Manager

A fast multi-connection download manager for Windows, Linux and macOS, with browser integration,
video downloads, queues, torrents, and a Dynamic-Island-style download pill.

## What's new in 1.4.3

* **Synced upstream Prism 1.2.13 → 1.4.3 improvements & fixes** while preserving all ADM
  customizations:
  * **ADM Send (beta):** LocalSend-compatible encrypted LAN file, folder, and text transfer with
    multi-connection transfers, completion sound/notification, and certificate verification.
  * **Archive auto-extraction:** Automatic extraction for ZIP (Deflate64/bzip2/AES), 7z, RAR
    (including split archives and saved passwords), and tar (gz/xz/bz2/zst).
  * **Torrents:** Dedicated torrent folder, watched `.torrent` folder, configurable listen port
    + UPnP, re-choose files on running/finished torrents, SOCKS5 proxy support, `librqbit 9.1.0`,
    and duplicate/excluded/zombie torrent fixes.
  * **Download engine & video:** Adaptive slow-start chunk sizing, gzip response unpacking,
    per-download `.admpart` ownership tracking, Mark of the Web (Windows), audio format & dubbed
    language selection, standalone subtitles, Kick/Douyin/bilibili support, and HTTP 468 / YouTube
    403 retries.
  * **UI & UX:** Setup guide, Statistics, Lightweight mode, System title bar, Interface size zoom
    (80–200%), Custom font, Drag-to-move Explorer tracking, Queue reordering & *New queue*,
    Ctrl+V paste links, Remaining bytes in status bar, Quick speed limits & proxy switch, Recent
    folders, Keep in list, and Browser Extension `1.4.0`.
* **OLED Black Top-Center Download Pill** (ADM custom) with notch attachment, position, and
  monitor selection in **Settings → General**.
* **Side-by-side Stable & Dev profiles** (ADM custom): `ADM` (`%APPDATA%\ADM`, `dev.adm.host`)
  and `ADM Dev` (`%APPDATA%\ADM-Dev`, `dev.adm.host.dev`) run simultaneously on the same PC.

## Downloads

| Your system | File | Install location |
|---|---|---|
| Windows 10 / 11 (recommended) | `ADM_1.4.3_x64-setup.exe` | `%LOCALAPPDATA%\ADM` (current user) |
| Windows 10 / 11 (all users) | `ADM_1.4.3_x64_en-US.msi` | `%ProgramFiles%\ADM` (per machine) |
| Windows 10 / 11 (portable) | `ADM-1.4.3-windows-x64-portable.zip` | Portable (`.\data` next to `adm.exe`) |
| macOS — Apple Silicon | `ADM_1.4.3_aarch64.dmg` | `/Applications/ADM.app` |
| macOS — Intel | `ADM_1.4.3_x64.dmg` | `/Applications/ADM.app` |
| Ubuntu / Debian / Mint | `ADM_1.4.3_amd64.deb` | System package |
| Fedora / openSUSE | `ADM-1.4.3-1.x86_64.rpm` | System package |
| Any Linux | `ADM_1.4.3_amd64.AppImage` | Portable AppImage |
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
