<p align="center">
  <img src="./assets/banner.jpg" alt="Cinder — Obsidian Interface for Steam" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Millennium-Steam%20Theme-e85d5d?style=for-the-badge&logo=steam&logoColor=white" alt="Millennium Steam Theme" />
  <img src="https://img.shields.io/badge/Version-1.0.0-1e1e21?style=for-the-badge" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/License-MIT-1e1e21?style=for-the-badge" alt="MIT License" />
</p>

<p align="center">
  <strong>A warm obsidian &amp; ember interface for Steam built for <a href="https://steambrew.app/">Millennium</a>.</strong><br/>
  Detached spatial surfaces, customizable pinned dock games, a custom Home screen, global <code>Ctrl+K</code> Command Palette, and a complete dark WebKit overhaul with zero legacy Steam navy or green leaks.
</p>

---

## Design Language

Built around a calm, high-contrast warm obsidian surface ladder paired with a single coral-ember accent and subtle `1px` specular highlights — designed to feel like a modern native desktop OS rather than legacy web chrome.

<p align="center">
  <img src="./assets/palette.jpg" alt="Cinder Obsidian & Ember Design Tokens" width="100%" />
</p>

---

## Highlights

- **Floating Capsule Dock + Customizable Pinned Games**
  - Detached glass navigation rail on the left (or centered bottom capsule mode) with quick-jump game orbs.
  - Pin up to **6 favorite games** directly to the dock via the `+` button, right-clicking any orb, or `Ctrl+K → Pin / Manage Dock Games` — reorder with `↑`/`↓`, remove anytime, or reset to your 4 most recent games.
  - `Click` an orb to open its Library page, or `Shift + Click` to launch immediately.
- **Custom Cinder Home Screen**
  - Full-bleed **Hero Spotlight** with smart alpha-checked game logos and dynamic ambient glow extracted live from the active game's artwork.
  - At-a-glance telemetry chips (*Installed*, *Playtime*, *Last 14 Days*, *On Disk*) and a proportional **14-Day Activity Bar**.
  - **Random Picker** with an inline **`Installed` / `All`** scope toggle so you can roll from installed games or rediscover uninstalled backlog titles (with instant **Install** trigger).
  - Live **Running / Stop** state synced across both the Hero CTA and game grid cards.
  - GPU-clipped (`clip-path`), lazy-loaded, filterable & sortable game grid with zero edge bleed.
- **Global Command Palette (`Ctrl + K`)**
  - Fuzzy-search your entire library (`Enter` to open, `Shift + Enter` to launch immediately), search the Steam Store, manage dock pins, change startup pages, or toggle layout modes from anywhere.
- **Unified Top Bar & Live Download Pill**
  - Forged ember Steam menu trigger, working client + browser `Back` / `Forward` / `Refresh` controls, live active download progress bar with speed indicator, and **Focus Mode** (`Ctrl + Shift + Z`).
- **Complete 2026 WebKit & Client Overhaul**
  - Re-themes **Store**, **2026 SSR Community Market**, **Cart & Wishlist**, **News Hub & Event Detail Modals**, **Community Hubs**, **Collections**, **Downloads**, **Friends Chat**, **Settings**, and **In-Game Overlay** into one seamless obsidian & ember experience.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` | Open Command Palette |
| `Ctrl + B` | Toggle detached Game List drawer |
| `Ctrl + Shift + Z` | Toggle Focus Mode (hide dock & drawer) |
| `Shift + Enter` *(in `Ctrl + K`)* | Launch selected installed game immediately |
| `Shift + Click` *(on Dock orb)* | Launch pinned/recent game immediately |

---

## Installation

1. Install [**Millennium**](https://steambrew.app/) for Steam.
2. Download or clone this repository into your Millennium themes directory:
   ```bash
   git clone https://github.com/skonuksal/cinder.git
   ```
   Move or clone directly into:
   - **Windows:** `C:\Program Files (x86)\Steam\millennium\themes\cinder`
   - **Linux:** `~/.local/share/Steam/millennium/themes/cinder`
3. Open **Steam → Millennium → Themes**, select **Cinder**, and reload Steam.

---

## Theme Options (Millennium → Themes → Cinder)

- **Appearance:** Corner Radius (*Rounded* / *Crisp* / *Soft*), Dynamic Ambient Glow (*On* / *Off*), Scrollbar Width (*2px* / *4px* / *6px*)
- **Layout:** Startup Page (*Home* / *Store* / *Last Played Game* / *Collections* / *Downloads* / *Community* / *Steam Default*), Dock Position (*Left* / *Bottom* / *Hidden*), Home Screen (*Cinder* / *Steam*), Game List Drawer (*Show* / *Hidden*)
- **Store & Privacy:** Clean Store (*On* / *Off*), Hide Wallet Balance (*Off* / *Blur Until Hovered*), Overlay Position (*Bottom* / *Left*), Profile Background (*Default* / *Transparent*)

---

## License

Released under the [MIT License](./LICENSE).
