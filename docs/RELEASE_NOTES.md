# ADM 1.4.4 — Ali Download Manager

A fast multi-connection download manager for Windows with browser integration, video downloads,
queues, torrents, ADM Send, and a Dynamic-Island-style OLED download notch.

## What's new in 1.4.4

* **In-app automatic updates enabled.** Signed Windows releases now ship with `latest.json`, so
  ADM automatically checks for updates, downloads them in-app, checkpoints running downloads,
  installs silently, and restarts into the new version.
* **Real-time OLED Notch Adjuster** (*Settings → General → Windows*): switch live between
  **Notch**, **Capsule**, **Compact**, and **Camera dot** (with circular SVG progress ring),
  adjust width, height/dot size, and X/Y offsets in real time, and use working Pause, Resume,
  and Cancel controls directly from the notch.
* **Tight click-through notch bounds & GPU-only animations:** the notch window hugs its exact
  visible size so surrounding browser tabs and windows remain 100% clickable.

## Download

| Platform | File | Install location |
|---|---|---|
| Windows 10 / 11 (64-bit) | `ADM_1.4.4_x64-setup.exe` | `%LOCALAPPDATA%\ADM` (includes Chromium & Firefox extensions) |

Verify your download with `SHA256SUMS.txt`.

> **First run:** Windows SmartScreen may show *"Windows protected your PC"* because the installer
> is not signed with a paid Authenticode certificate. Click **More info → Run anyway**.
