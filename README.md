<p align="center">
  <img src="./assets/banner.svg" alt="Cinder — Obsidian Interface for Steam" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Millennium-Steam%20Theme-e85d5d?style=for-the-badge&logo=steam&logoColor=white" alt="Millennium Steam Theme" />
  <img src="https://img.shields.io/badge/Version-1.0.1--rc.8-1e1e21?style=for-the-badge" alt="Version 1.0.1-rc.8" />
  <img src="https://img.shields.io/badge/License-MIT-1e1e21?style=for-the-badge" alt="MIT License" />
</p>

<p align="center">
  <strong>A warm obsidian &amp; ember interface for Steam built for <a href="https://steambrew.app/">Millennium</a>.</strong><br/>
  Detached spatial surfaces, customizable pinned dock games, a custom Home screen, global <code>Ctrl+K</code> Command Palette, and coordinated dark Steam client, Store, and Community surfaces.
</p>

---

## Preview

Click the red Steam icon in the upper left to open the native Steam menu.
Use `Ctrl + K` to search your library or **Edit Dock Tabs** to rearrange shortcuts.

![Cinder Home with the red Steam menu icon, Cyberpunk 2077 in Spotlight and a two-game Up Next queue](./assets/previews/home.webp)

| Command Palette | Edit Dock Tabs |
| --- | --- |
| ![Warframe search in the Cinder Command Palette](./assets/previews/command.webp) | ![Reorder and show destinations in the Edit Dock Tabs dialog](./assets/previews/dock.webp) |

These previews show the current theme running in Chromium with a sample Steam library and illustrative playtime data. The artwork comes from Steam, including [Cyberpunk 2077](https://store.steampowered.com/app/1091500/), [Counter-Strike 2](https://store.steampowered.com/app/730/) and [Warframe](https://store.steampowered.com/app/230410/).

## Design Language

Built around a calm, high-contrast warm obsidian surface ladder paired with a single coral-ember accent and subtle `1px` specular highlights — designed to feel like a modern native desktop OS rather than legacy web chrome.

<p align="center">
  <img src="./assets/palette.svg" alt="Cinder Obsidian & Ember Design Tokens" width="100%" />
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
  - Clipped, lazy-loaded game cards with library filters and sorting.
- **Global Command Palette (`Ctrl + K`)**
  - Fuzzy-search your entire library (`Enter` to open, `Shift + Enter` to launch immediately), search the Steam Store, manage dock pins, change startup pages, or toggle layout modes from anywhere.
- **Unified Top Bar & Live Download Pill**
  - Red Steam menu button, working client + browser `Back` / `Forward` / `Refresh` controls, live active download progress bar with speed indicator, and **Focus Mode** (`Ctrl + Shift + Z`).
- **Desktop & WebKit Styling**
  - Re-themes **Store**, **2026 SSR Community Market**, **Cart & Wishlist**, **News Hub & Event Detail Modals**, **Community Hubs**, **Collections**, **Downloads**, **Friends Chat**, **Settings**, and parts of the **In-Game Overlay**. Steam continues to own native actions and data.

- **Up Next**
  - Keep five games in a local shortlist, separate from the dock. Add the spotlight game from Home or search for any library game with **Ctrl+K → Alt+Enter**. Remove titles from the Home list without touching the dock.
- **Always Calm & Native Recovery**
  - **Always Calm** turns off Cinder animation and blur and lowers the glow. **Ctrl+Alt+Shift+C** restores native navigation for the current session; press again to return.

---

## Desktop checks

- **Steam Home / Cinder Home** switches both ways from the same toolbar button.
- **Show / Hide game list** works on both Home and game pages. Use the
  toolbar button or Ctrl+B.
- **Edit Dock Tabs** lets you show, hide and reorder destinations without
  changing pinned games. Open it from the dock or Ctrl+K.
- **Friend Activity** opens Steam's community feed. For Steam's original
  library shelves, use Ctrl+K → Open Native Steam Library Home.
- Stock install target and the remaining native test checklist are in
  [RELEASE.md](./RELEASE.md).

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` | Open Command Palette |
| `Ctrl + B` | Toggle detached Game List drawer |
| `Ctrl + Shift + Z` | Toggle Focus Mode (hide dock & drawer) |
| `Shift + Enter` *(in `Ctrl + K`)* | Launch selected installed game immediately |
| `Shift + Click` *(on Dock orb)* | Launch pinned/recent game immediately |
| `Alt + Enter` *(in `Ctrl + K`)* | Queue or remove the highlighted game in Up Next |
| `Ctrl + Alt + Shift + C` | Temporarily restore Steam navigation; press again to return to Cinder |

---

## Installation

1. Install [Millennium](https://steambrew.app/).
2. Use GitHub’s **Code → Download ZIP**, extract it, and rename the top-level folder to `cinder`. If you already have a Cinder release ZIP, extract that instead. Move its `cinder` folder into the [Millennium themes directory](https://docs.steambrew.app/users/getting-started/structure). The result must be `themes/cinder/skin.json`, not a nested ZIP folder.
   - Windows: `%STEAM%/millennium/themes/cinder`
   - Linux: `~/.steam/steam/millennium/themes/cinder`
3. Select **Cinder** under **Steam → Millennium → Themes**, then reload Steam. If you have an older Cinder, put that folder outside `themes` first so you can roll back without merging the two builds.

Cinder targets the current Steam desktop client with Millennium. It includes original Cinder artwork and uses system fonts; it does not need a separate theme or companion plugin. If Steam's native menu cannot be located, Cinder leaves native navigation available instead of hiding it.

---

## Theme Options (Millennium → Themes → Cinder)

- **Appearance:** Motion (*Follow System* / *Always Calm*), Corner Radius (*Rounded* / *Crisp* / *Soft*), Dynamic Ambient Glow (*On* / *Off*), Scrollbar Width (*2px* / *4px* / *6px*)
- **Layout:** Startup Page (*Home* / *Store* / *Last Played Game* / *Collections* / *Downloads* / *Community* / *Steam Default*), Dock Position (*Left* / *Bottom* / *Hidden*), Home Screen (*Cinder* / *Steam*), Game List Drawer (*Show* / *Hidden*)
- **Store & Privacy:** Clean Store (hide embedded broadcasts, *On* / *Off*), Hide Wallet Balance (*Off* / *Blur Until Hovered*), Profile Background (*Default* / *Transparent*)

---

## License

Cinder source and the original ember artwork in this package are provided under the [MIT License](./LICENSE). Cinder is unofficial and not affiliated with Valve. Steam and the Steam logo are trademarks of Valve Corporation and are excluded from the MIT license. Game artwork appears only in the illustrative gallery and belongs to its respective owners. It is not bundled as standalone theme assets or covered by Cinder’s MIT license.

See [release checks](./RELEASE.md) before tagging or distributing this candidate.
