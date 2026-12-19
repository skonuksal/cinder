# Cinder development build

The current branch adds a red Steam menu icon and refreshed previews after the 1.0.1-rc.8 release candidate. The tagged archive still contains the original ember icon.

**rc.8** preserves Steam navigation and support links in Clean Store, migrates local preferences once, and pauses background polling in hidden windows.

**rc.7:** the same toolbar button switches both ways between Steam Home and Cinder
Home. It is visible on either Home and not on unrelated pages.

**rc.6:** Home repaints its cards and hero when
Steam recreates the page after opening game Details. If the library is not
available yet, Steam's own Home stays visible. Friend Activity uses a simple
pulse icon. The library drawer button is icon-only at all widths, with a
tooltip and an accessible label in each state. Friends context menus use
padded action rows, clear section dividers and readable submenu arrows.

## Surfaces and behavior covered

| Surface | What Cinder owns | What Steam still owns |
|---|---|---|
| Game page | Neutral canvas, softened separators, detached panels and review callout | Artwork, account data, links, game actions |
| Library drawer | Named Show / Hide control and persisted preference | Search, filters, game list and resize |
| Dock | Edit Dock Tabs: show, hide, move and reset destinations; pinned games are separate | Native destinations and launch actions |
| Friend Activity | Direct link to Steam Community's authenticated activity feed; separate way back to Steam's own Library Home | Feed, authentication and the native shelf |
| Notifications / Friends & Chat | Popup, cards, composer, tab, keyboard focus and status treatments | Every existing notification and chat action |
| Context | No generic CEF menu on ordinary desktop chrome; styled Steam context menus | Menus on games and links, text selection, editing and embedded browsers |
| Downloads | Neutral background, queue styling and buttons | Device selection, transfer graph, downloading and drag-and-drop |

Shift + right click keeps the unmodified browser fallback on desktop chrome
where the host supports it. Ctrl+B toggles the library drawer. Ctrl+K can reach
Edit Dock Tabs even if that control has scrolled offscreen. Recovery shortcut:
Ctrl+Alt+Shift+C switches back to the native navigation without resetting data.

## Verified vs. pending

- Current Valve Windows x64 production UI **1797451042**; the package includes
  original theme code and targeted selectors, not Valve's bundle.
- `python3 checks/validate.py` validates local dependencies, imports, options,
  tokens and JS syntax. `python3 checks/valve-contract.py path/to/valve-ui.zip`
  checks class anchors against the actual distributed Valve archive.
- `node checks/smoke.cjs`, `node checks/nav-smoke.cjs` and
  `node checks/social-smoke.cjs`, `node checks/settings-smoke.cjs` and
  `node checks/friend-menu-smoke.cjs` are browser tests. Set
  `CHROMIUM_BIN` and, if needed, `PLAYWRIGHT_MODULE` for the local Chromium
  and Playwright dependency. The downloads and app fixtures do not contact
  Valve; the social fixture can exercise Valve's installed CSS if supplied.
- **Pending: live Windows Steam + Millennium verification.** Test the exact
  paths: game page and review card; pop-up notification click/View All; open a
  chat, type and attach without sending; Home and game drawer toggle; reorder
  and reload the dock; Friend Activity while signed in; right-click blank space
  vs. a game. Check narrow/maximized and normal desktop scale. Browser checks
  cannot certify that Millennium correctly injects into every native window.

## Install / roll back

Quit Steam. Move the old Cinder folder **out of** the themes directory. Extract
the ZIP so the new file is `millennium/themes/cinder/skin.json`. Restart Steam
and select Cinder if Steam did not keep it selected. Do not merge files.

Windows Run: `steam://millennium/settings/themes/disable` returns to the default
theme when Millennium is running. Otherwise quit Steam and remove the Cinder
folder before relaunching. Never distribute the recovered historical archive.
