# Installing ADM

Download the latest version from the **[Releases page](https://github.com/FortoGraphy/adm-download-manager/releases/latest)**.

| Your system | Download | Notes |
|---|---|---|
| Windows 10 / 11 (64-bit) | `ADM_<version>_x64-setup.exe` | Recommended. Installs for your user account, no admin rights needed. |
| Windows (IT / all users) | `ADM_<version>_x64_en-US.msi` | Installs for all users; needs administrator rights. |
| Windows (no install) | `ADM-<version>-windows-x64-portable.zip` | Unzip anywhere (USB stick works). Settings stay next to `adm.exe`. |
| macOS 11+ — Apple Silicon (M1–M4) | `ADM_<version>_aarch64.dmg` | |
| macOS 11+ — Intel | `ADM_<version>_x64.dmg` | |
| Ubuntu, Debian, Mint, Pop!_OS, elementary | `ADM_<version>_amd64.deb` | |
| Fedora, openSUSE, RHEL | `ADM-<version>-1.x86_64.rpm` | |
| Any other Linux | `ADM_<version>_amd64.AppImage` | |

Every release also contains `SHA256SUMS.txt`, and from 1.2.8 on each file has a build
provenance attestation: see [Verify a download](../../SECURITY.md#verify-a-download).

After installing the app, **install the browser extension** — that is what lets ADM catch
downloads and videos from your browser: [browser-extension.md](browser-extension.md).

---

## Windows

1. Run `ADM_<version>_x64-setup.exe`.
2. Windows SmartScreen may say *"Windows protected your PC"* because the installer is not
   code-signed with a paid certificate. Click **More info → Run anyway**.
3. ADM starts and shows a short welcome tour. It sits in the system tray (bottom-right)
   while it works.

The installer also:
* registers ADM with Chrome, Edge, Brave, Opera, Vivaldi, Chromium and Firefox (so the
  extension can talk to the app),
* opens `magnet:` links and `.torrent` files with ADM,
* adds a Start-menu entry and an uninstaller (Settings → Apps → ADM → Uninstall).

**Portable version:** unzip, run `adm.exe`. Everything (settings, history, tools) stays in
the `data` folder next to it.

## macOS

1. Open the `.dmg` and drag **ADM** into **Applications**.
2. The app is not notarized by Apple (that needs a paid developer account), so macOS blocks
   it the first time — it may refuse to open, say it *"is damaged"*, or close it after a few
   seconds. Allow it once, either way:
   * **Terminal (simplest):**
     ```bash
     xattr -dr com.apple.quarantine /Applications/ADM.app
     ```
   * or open ADM once, then **System Settings → Privacy & Security** → scroll down →
     **Open Anyway** next to "ADM was blocked" → confirm with your password.

   Updates installed from inside ADM (it offers them by itself) don't need this again.
3. Optional but recommended for video downloads: `brew install ffmpeg` (ADM can also fetch a
   verified ffmpeg build by itself — Settings → Video & streams → Check tools).

## Linux

**Debian / Ubuntu family**

```bash
sudo apt install ./ADM_<version>_amd64.deb
```

**Fedora / openSUSE**

```bash
sudo dnf install ./ADM-<version>-1.x86_64.rpm      # openSUSE: sudo zypper install ./ADM-*.rpm
```

The package needs any `ffmpeg` (`/usr/bin/ffmpeg`): Fedora's `ffmpeg-free` or the full
`ffmpeg` from RPM Fusion both work, and ADM uses whichever is installed.

**AppImage (any distribution)**

```bash
chmod +x ADM_<version>_amd64.AppImage
./ADM_<version>_amd64.AppImage
```

The deb/rpm packages register ADM with Chrome, Chromium, Edge and Firefox for all users;
the app itself also registers Brave, Vivaldi and Opera for your user on every start.
`ffmpeg` is installed as a dependency of the deb/rpm packages (AppImage users: install
`ffmpeg` from your distribution for video features).

The tray icon needs an AppIndicator-capable desktop (KDE, Cinnamon, XFCE, MATE work out of the
box; on GNOME install the *AppIndicator and KStatusNotifierItem Support* extension).

## Updating

Install the newer version over the old one — your downloads, queues and settings are kept.
yt-dlp (used for video sites) updates itself automatically in the background.

## Uninstalling

* **Windows:** Settings → Apps → ADM → Uninstall (removes the browser registration too).
* **macOS:** drag ADM from Applications to the Trash. Settings live in
  `~/Library/Application Support/ADM` if you want to remove them as well.
* **Linux:** `sudo apt remove adm` / `sudo dnf remove adm`; settings live in
  `~/.local/share/adm`.
