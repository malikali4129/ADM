# ADM 1.4.5 — Ali Download Manager

A fast multi-connection download manager for Windows with browser integration, video downloads,
queues, torrents, ADM Send, a Dynamic-Island-style OLED download notch, and a lightweight
Mobile Web Remote.

## What's new in 1.4.5

* **Lightweight Mobile Web Remote (`http://<lan-ip>:7890`).** Turn it on in *Settings → General →
  Mobile Web Remote* to monitor live download speed, active downloads, queues (Start/Stop), and
  download history — plus Pause/Resume/Cancel or add new links — straight from your phone or any
  browser on your Wi-Fi. Optional PIN protection, zero overhead when off.
* **Borderless, 200Hz-smooth OLED Notch:** removed the Windows 11 DWM white rectangle around the
  notch, upgraded animations to GPU-only `scale3d`/`scaleX` compositor transitions with a soft
  feathered glow + 2px bottom progress hairline, refined the **Compact** mini-pill, and added a
  **Close preview** button right inside Settings.
* **Dev-profile tray distinction:** `ADM Dev` builds now use a red tray icon and *"ADM Dev"*
  tray label so they stand out instantly next to Stable `ADM`.

## Download

| Platform | File | Install location |
|---|---|---|
| Windows 10 / 11 (64-bit) | `ADM_1.4.5_x64-setup.exe` | `%LOCALAPPDATA%\ADM` (includes Chromium & Firefox extensions) |

Verify your download with `SHA256SUMS.txt`.

> **In-app auto-update:** Existing ADM `1.4.4` installs will detect `1.4.5` automatically and
> update in place with one click.
