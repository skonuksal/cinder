/* ==========================================================================
   CINDER — SHELL (TOP BAR, FLOATING DOCK, PINNED GAMES, LIVE DOWNLOAD PILL)
   ========================================================================== */

import { ICONS } from './icons.js';
import {
	getShared,
	isMainSteamWindow,
	getAllPlayableApps,
	getAppById,
	getCurrentRoute,
	getSteamUrl,
	navigateLibrary,
	navigateBrowser,
	openGamePage,
	launchGame,
	openSteamProtocol,
	openNativeSteamMenu,
	goBack,
	goForward,
	getNavHistoryState,
	reloadCurrentView,
	iconUrls,
	heroUrls,
	imgChain,
	extractAmbientRgb,
	applyAmbientRgb,
	formatBytes,
	formatHours,
} from './steamApi.js';

const STORAGE = {
	DOCK: 'f2_dock_mode',
	DRAWER: 'f2_drawer_collapsed',
	ZEN: 'f2_zen_mode',
	HOME_CLASSIC: 'f2_home_classic',
	STARTUP: 'f2_startup_page',
	PINNED: 'cinder_pinned_apps',
};

const MAX_PINNED_DOCK = 6;

function readPinnedIds() {
	try {
		const raw = localStorage.getItem(STORAGE.PINNED);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed
			.map((n) => Number(n))
			.filter((n) => Number.isFinite(n) && n > 0)
			.slice(0, MAX_PINNED_DOCK);
	} catch (_) {
		return [];
	}
}

function writePinnedIds(ids) {
	try {
		const clean = [...new Set(ids.map((n) => Number(n)).filter((n) => n > 0))].slice(0, MAX_PINNED_DOCK);
		if (!clean.length) {
			localStorage.removeItem(STORAGE.PINNED);
		} else {
			localStorage.setItem(STORAGE.PINNED, JSON.stringify(clean));
		}
		return clean;
	} catch (_) {
		return [];
	}
}

export const ShellState = {
	setStartupPage(mode) {
		if (!mode || mode === 'reset') {
			localStorage.removeItem(STORAGE.STARTUP);
		} else {
			localStorage.setItem(STORAGE.STARTUP, mode);
		}
	},
	getStartupPage() {
		const saved = localStorage.getItem(STORAGE.STARTUP);
		if (saved) return saved;
		const raw = getComputedStyle(document.documentElement)
			.getPropertyValue('--f2-start-page') || '';
		const cssVal = raw.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
		return cssVal || '';
	},
	toggleDockPosition() {
		const isBottom = document.documentElement.classList.toggle('f2-dock-bottom');
		localStorage.setItem(STORAGE.DOCK, isBottom ? 'bottom' : 'left');
	},
	toggleDrawer() {
		const collapsed = document.documentElement.classList.toggle('f2-drawer-collapsed');
		localStorage.setItem(STORAGE.DRAWER, collapsed ? '1' : '0');
		document.getElementById('f2-drawer-btn')?.classList.toggle('is-active', !collapsed);
	},
	toggleZen() {
		const zen = document.documentElement.classList.toggle('f2-zen');
		localStorage.setItem(STORAGE.ZEN, zen ? '1' : '0');
		document.getElementById('f2-zen-btn')?.classList.toggle('is-active', zen);
	},
	toggleHomeMode() {
		const classic = document.documentElement.classList.toggle('f2-home-classic');
		localStorage.setItem(STORAGE.HOME_CLASSIC, classic ? '1' : '0');
	},
	restorePreferences() {
		localStorage.removeItem('f2_palette');
		document.documentElement.removeAttribute('data-f2-palette');
		if (localStorage.getItem(STORAGE.DOCK) === 'bottom') {
			document.documentElement.classList.add('f2-dock-bottom');
		}
		if (localStorage.getItem(STORAGE.DRAWER) === '1') {
			document.documentElement.classList.add('f2-drawer-collapsed');
		}
		if (localStorage.getItem(STORAGE.ZEN) === '1') {
			document.documentElement.classList.add('f2-zen');
		}
		if (localStorage.getItem(STORAGE.HOME_CLASSIC) === '1') {
			document.documentElement.classList.add('f2-home-classic');
		}
	},
};

export function initSpatialShell({ onOpenCommandPalette, onRouteChange, onRefreshHome }) {
	if (!isMainSteamWindow()) return { openPinManager: () => {} };
	if (document.getElementById('f2-topbar')) return { openPinManager: () => {} };

	ShellState.restorePreferences();

	/* ---- 1. Build Spatial Top Command Island ---- */
	const topbar = document.createElement('div');
	topbar.id = 'f2-topbar';
	topbar.innerHTML = `
		<div class="f2-tb-left">
			<button id="f2-brand-btn" type="button" title="Menu">
				<span class="f2-emblem">${ICONS.emblem}</span>
				<span>Cinder</span>
			</button>
			<div class="f2-tb-group">
				<button id="f2-back-btn" class="f2-icon-btn" type="button" title="Back">${ICONS.back}</button>
				<button id="f2-fwd-btn" class="f2-icon-btn" type="button" title="Forward">${ICONS.forward}</button>
				<button id="f2-reload-btn" class="f2-icon-btn" type="button" title="Refresh">${ICONS.reload}</button>
				<button id="f2-drawer-btn" class="f2-icon-btn" type="button" title="Game List (Ctrl+B)">${ICONS.drawer}</button>
			</div>
		</div>

		<button id="f2-omnibar" type="button" title="Search & Commands (Ctrl+K)">
			<span class="f2-omni-icon">${ICONS.search}</span>
			<span class="f2-omni-label">
				<span class="f2-omni-context" id="f2-omni-context">Home</span>
				<span class="f2-omni-sep">·</span>
				<span>Search games or commands…</span>
			</span>
			<span class="f2-kbd">Ctrl K</span>
		</button>

		<div class="f2-tb-right">
			<button id="f2-dl-pill" type="button" title="Downloads">
				<span class="f2-dl-fill" id="f2-dl-fill"></span>
				<span class="f2-dl-dot"></span>
				<span class="f2-dl-text" id="f2-dl-text">Downloading…</span>
				<span class="f2-dl-speed" id="f2-dl-speed"></span>
			</button>
			<div class="f2-tb-group">
				<button id="f2-zen-btn" class="f2-icon-btn" type="button" title="Focus Mode (Ctrl+Shift+Z)">${ICONS.zen}</button>
			</div>
		</div>
	`;
	document.body.appendChild(topbar);

	/* ---- 2. Build Floating Spatial Dock ---- */
	const dock = document.createElement('nav');
	dock.id = 'f2-dock';
	dock.setAttribute('aria-label', 'Primary Navigation');
	dock.innerHTML = `
		<div class="f2-dock-section">
			<button class="f2-dock-btn" data-nav="home" data-tooltip="Home" type="button">${ICONS.home}</button>
			<button class="f2-dock-btn" data-nav="collections" data-tooltip="Collections" type="button">${ICONS.collections}</button>
			<button class="f2-dock-btn" data-nav="store" data-tooltip="Store" type="button">${ICONS.store}</button>
			<button class="f2-dock-btn" data-nav="community" data-tooltip="Community" type="button">${ICONS.community}</button>
			<button class="f2-dock-btn" data-nav="market" data-tooltip="Market" type="button">${ICONS.market}</button>
			<button class="f2-dock-btn" data-nav="news" data-tooltip="News" type="button">${ICONS.news}</button>
		</div>

		<div class="f2-dock-divider"></div>
		<div id="f2-dock-recents" aria-label="Pinned & Recent Games"></div>
		<div class="f2-dock-divider"></div>

		<div class="f2-dock-section">
			<button class="f2-dock-btn" data-nav="downloads" data-tooltip="Downloads" type="button">
				${ICONS.downloads}
				<span class="f2-dl-badge"></span>
			</button>
			<button class="f2-dock-btn" data-nav="friends" data-tooltip="Friends" type="button">${ICONS.friends}</button>
			<button class="f2-dock-btn" data-nav="settings" data-tooltip="Settings" type="button">${ICONS.settings}</button>
		</div>
	`;
	document.body.appendChild(dock);

	/* ---- 3. Bind Topbar & Dock Interactions ---- */
	const backBtn = topbar.querySelector('#f2-back-btn');
	const fwdBtn = topbar.querySelector('#f2-fwd-btn');
	const reloadBtn = topbar.querySelector('#f2-reload-btn');
	const drawerBtn = topbar.querySelector('#f2-drawer-btn');
	const zenBtn = topbar.querySelector('#f2-zen-btn');
	drawerBtn.classList.toggle('is-active', !document.documentElement.classList.contains('f2-drawer-collapsed'));
	zenBtn.classList.toggle('is-active', document.documentElement.classList.contains('f2-zen'));

	function syncNavButtons() {
		const state = getNavHistoryState();
		backBtn.classList.toggle('is-disabled', !state.canBack);
		fwdBtn.classList.toggle('is-disabled', !state.canForward);
	}

	topbar.querySelector('#f2-brand-btn').addEventListener('click', openNativeSteamMenu);
	backBtn.addEventListener('click', () => {
		goBack();
		setTimeout(syncRoute, 80);
	});
	fwdBtn.addEventListener('click', () => {
		goForward();
		setTimeout(syncRoute, 80);
	});
	reloadBtn.addEventListener('click', () => {
		reloadBtn.classList.remove('is-spinning');
		void reloadBtn.offsetWidth;
		reloadBtn.classList.add('is-spinning');
		setTimeout(() => reloadBtn.classList.remove('is-spinning'), 560);
		lastRecentsKey = '';
		reloadCurrentView(() => {
			onRefreshHome?.();
			refreshDockRecents();
		});
	});
	drawerBtn.addEventListener('click', () => ShellState.toggleDrawer());
	zenBtn.addEventListener('click', () => ShellState.toggleZen());
	topbar.querySelector('#f2-omnibar').addEventListener('click', (e) => {
		e.stopPropagation();
		onOpenCommandPalette?.();
	});
	topbar.querySelector('#f2-dl-pill').addEventListener('click', () => navigateLibrary('/library/Downloads'));

	dock.querySelectorAll('.f2-dock-btn').forEach((btn) => {
		btn.addEventListener('click', () => {
			const nav = btn.dataset.nav;
			switch (nav) {
				case 'home':
					navigateLibrary('/library/home');
					break;
				case 'collections':
					navigateLibrary('/library/collections');
					break;
				case 'downloads':
					navigateLibrary('/library/Downloads');
					break;
				case 'store':
					navigateBrowser(getSteamUrl('StoreFrontPage', 'https://store.steampowered.com/'));
					break;
				case 'community':
					navigateBrowser(getSteamUrl('CommunityHome', 'https://steamcommunity.com/'));
					break;
				case 'market':
					navigateBrowser(getSteamUrl('CommunityMarket', 'https://steamcommunity.com/market/'));
					break;
				case 'news':
					navigateBrowser(getSteamUrl('NewsHomePage', 'https://store.steampowered.com/news/'));
					break;
				case 'friends':
					openSteamProtocol('steam://open/friends');
					break;
				case 'settings':
					openSteamProtocol('steam://open/settings');
					break;
			}
		});
	});

	/* ---- 4. Global Keyboard Shortcuts ---- */
	document.addEventListener(
		'keydown',
		(e) => {
			const tag = document.activeElement?.tagName;
			const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;

			if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				closePinManager();
				onOpenCommandPalette?.();
				return;
			}
			if (e.ctrlKey && !e.shiftKey && !isInput && e.key.toLowerCase() === 'b') {
				e.preventDefault();
				ShellState.toggleDrawer();
				return;
			}
			if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'z') {
				e.preventDefault();
				ShellState.toggleZen();
			}
		},
		true,
	);

	/* ---- 5. Customizable Pinned & Recent Game Orbs on Dock ---- */
	const recentsEl = dock.querySelector('#f2-dock-recents');
	let lastRecentsKey = '';

	// Pin Games Modal
	const pinBackdrop = document.createElement('div');
	pinBackdrop.id = 'f2-pin-backdrop';
	pinBackdrop.innerHTML = `
		<div id="f2-pin-modal" role="dialog" aria-modal="true" aria-label="Pin Games to Dock">
			<div class="f2-pin-head">
				<div class="f2-pin-title-row">
					<span class="f2-pin-icon">${ICONS.pin}</span>
					<span class="f2-pin-title">Dock Games</span>
					<span class="f2-pin-count" id="f2-pin-count">Auto</span>
				</div>
				<div class="f2-pin-head-actions">
					<button class="f2-pin-reset" id="f2-pin-reset" type="button" title="Clear pins and show 4 recent games">Reset to Auto</button>
					<button class="f2-pin-close" id="f2-pin-close" type="button" title="Close">${ICONS.close}</button>
				</div>
			</div>
			<div class="f2-pin-search-wrap">
				${ICONS.search}
				<input id="f2-pin-search" type="text" placeholder="Search library to pin or unpin games (up to ${MAX_PINNED_DOCK})…" autocomplete="off" spellcheck="false" />
			</div>
			<div class="f2-pin-body" id="f2-pin-body"></div>
			<div class="f2-pin-foot">
				<span>Click orb to open · Shift+Click to launch · Right-click to edit</span>
				<span>Cinder</span>
			</div>
		</div>
	`;
	document.body.appendChild(pinBackdrop);

	const pinCountEl = pinBackdrop.querySelector('#f2-pin-count');
	const pinResetBtn = pinBackdrop.querySelector('#f2-pin-reset');
	const pinSearchInput = pinBackdrop.querySelector('#f2-pin-search');
	const pinBodyEl = pinBackdrop.querySelector('#f2-pin-body');
	let pinBrowserHidden = false;

	function setPinBrowserVisibility(visible) {
		try {
			const browser = getShared()?.MainWindowBrowserManager?.m_browser;
			const host = document.querySelector('._1bGewp3tfzqAF6fVTFFUOz');
			const isBrowserVisible = host && window.getComputedStyle(host).display !== 'none';
			if (!visible && isBrowserVisible) {
				browser?.SetVisible?.(false);
				pinBrowserHidden = true;
			} else if (visible && pinBrowserHidden) {
				browser?.SetVisible?.(true);
				pinBrowserHidden = false;
			}
		} catch (_) {}
	}

	function renderPinManager() {
		const apps = getAllPlayableApps();
		const appMap = new Map(apps.map((a) => [Number(a.appid), a]));
		const pinnedIds = readPinnedIds().filter((id) => appMap.has(id));
		const pinnedSet = new Set(pinnedIds);
		const q = (pinSearchInput.value || '').trim().toLowerCase();

		pinCountEl.textContent = pinnedIds.length
			? `${pinnedIds.length} / ${MAX_PINNED_DOCK} pinned`
			: 'Auto (4 recent)';
		pinResetBtn.disabled = pinnedIds.length === 0;

		pinBodyEl.textContent = '';

		// Section 1: Currently Pinned (with reorder & remove)
		if (pinnedIds.length && !q) {
			const hdr = document.createElement('div');
			hdr.className = 'f2-pin-sec-label';
			hdr.textContent = 'Pinned on Dock';
			pinBodyEl.appendChild(hdr);

			pinnedIds.forEach((id, idx) => {
				const app = appMap.get(id);
				if (!app) return;
				const row = document.createElement('div');
				row.className = 'f2-pin-row is-pinned';

				const img = document.createElement('img');
				img.className = 'f2-pin-thumb';
				img.alt = '';
				img.decoding = 'async';
				imgChain(img, iconUrls(app));

				const info = document.createElement('div');
				info.className = 'f2-pin-info';
				const name = document.createElement('div');
				name.className = 'f2-pin-name';
				name.textContent = app.display_name || '';
				const sub = document.createElement('div');
				sub.className = 'f2-pin-sub';
				sub.textContent = app.installed ? 'Installed' : 'In Library';
				info.appendChild(name);
				info.appendChild(sub);

				const ctrls = document.createElement('div');
				ctrls.className = 'f2-pin-ctrls';

				const upBtn = document.createElement('button');
				upBtn.type = 'button';
				upBtn.className = 'f2-pin-mini-btn';
				upBtn.innerHTML = ICONS.chevronUp;
				upBtn.title = 'Move up';
				upBtn.disabled = idx === 0;
				upBtn.addEventListener('click', () => {
					const next = [...pinnedIds];
					[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
					writePinnedIds(next);
					lastRecentsKey = '';
					refreshDockRecents();
					renderPinManager();
				});

				const dnBtn = document.createElement('button');
				dnBtn.type = 'button';
				dnBtn.className = 'f2-pin-mini-btn';
				dnBtn.innerHTML = ICONS.chevronDown;
				dnBtn.title = 'Move down';
				dnBtn.disabled = idx === pinnedIds.length - 1;
				dnBtn.addEventListener('click', () => {
					const next = [...pinnedIds];
					[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
					writePinnedIds(next);
					lastRecentsKey = '';
					refreshDockRecents();
					renderPinManager();
				});

				const rmBtn = document.createElement('button');
				rmBtn.type = 'button';
				rmBtn.className = 'f2-pin-mini-btn is-danger';
				rmBtn.innerHTML = ICONS.close;
				rmBtn.title = 'Remove from Dock';
				rmBtn.addEventListener('click', () => {
					writePinnedIds(pinnedIds.filter((x) => x !== id));
					lastRecentsKey = '';
					refreshDockRecents();
					renderPinManager();
				});

				ctrls.appendChild(upBtn);
				ctrls.appendChild(dnBtn);
				ctrls.appendChild(rmBtn);
				row.appendChild(img);
				row.appendChild(info);
				row.appendChild(ctrls);
				pinBodyEl.appendChild(row);
			});
		}

		// Section 2: Library Games (click to pin/unpin)
		const hdr2 = document.createElement('div');
		hdr2.className = 'f2-pin-sec-label';
		hdr2.textContent = q ? 'Search Results' : 'Library Games';
		pinBodyEl.appendChild(hdr2);

		let filtered = apps;
		if (q) {
			filtered = apps.filter((a) => (a.display_name || '').toLowerCase().includes(q));
		}
		filtered = [...filtered]
			.sort(
				(a, b) =>
					(b.installed ? 1 : 0) - (a.installed ? 1 : 0) ||
					(b.rt_last_time_played || 0) - (a.rt_last_time_played || 0) ||
					(a.display_name || '').localeCompare(b.display_name || ''),
			)
			.slice(0, 60);

		if (!filtered.length) {
			const empty = document.createElement('div');
			empty.className = 'f2-pin-empty';
			empty.textContent = `No games matched "${q}"`;
			pinBodyEl.appendChild(empty);
			return;
		}

		const full = pinnedIds.length >= MAX_PINNED_DOCK;
		for (const app of filtered) {
			const isPinned = pinnedSet.has(Number(app.appid));
			const row = document.createElement('button');
			row.type = 'button';
			row.className = 'f2-pin-row f2-pin-pick' + (isPinned ? ' is-pinned' : '');
			if (!isPinned && full) row.disabled = true;

			const img = document.createElement('img');
			img.className = 'f2-pin-thumb';
			img.alt = '';
			img.decoding = 'async';
			imgChain(img, iconUrls(app));

			const info = document.createElement('div');
			info.className = 'f2-pin-info';
			const name = document.createElement('div');
			name.className = 'f2-pin-name';
			name.textContent = app.display_name || '';
			const sub = document.createElement('div');
			sub.className = 'f2-pin-sub';
			const hrs = app.minutes_playtime_forever ? ` · ${formatHours(app.minutes_playtime_forever)}` : '';
			sub.textContent = (app.installed ? 'Installed' : 'Not Installed') + hrs;
			info.appendChild(name);
			info.appendChild(sub);

			const badge = document.createElement('span');
			badge.className = 'f2-pin-state' + (isPinned ? ' is-pinned' : '');
			badge.innerHTML = isPinned ? `${ICONS.check}<span>Pinned</span>` : `${ICONS.plus}<span>Pin</span>`;

			row.appendChild(img);
			row.appendChild(info);
			row.appendChild(badge);
			row.addEventListener('click', () => {
				const cur = readPinnedIds();
				const id = Number(app.appid);
				if (cur.includes(id)) {
					writePinnedIds(cur.filter((x) => x !== id));
				} else if (cur.length < MAX_PINNED_DOCK) {
					writePinnedIds([...cur, id]);
				}
				lastRecentsKey = '';
				refreshDockRecents();
				renderPinManager();
			});
			pinBodyEl.appendChild(row);
		}
	}

	function openPinManager() {
		setPinBrowserVisibility(false);
		pinBackdrop.classList.add('is-open');
		pinSearchInput.value = '';
		renderPinManager();
		requestAnimationFrame(() => pinSearchInput.focus());
	}

	function closePinManager() {
		if (!pinBackdrop.classList.contains('is-open')) return;
		pinBackdrop.classList.remove('is-open');
		pinSearchInput.blur();
		setPinBrowserVisibility(true);
	}

	pinBackdrop.querySelector('#f2-pin-close').addEventListener('click', closePinManager);
	pinResetBtn.addEventListener('click', () => {
		writePinnedIds([]);
		lastRecentsKey = '';
		refreshDockRecents();
		renderPinManager();
	});
	pinSearchInput.addEventListener('input', renderPinManager);
	pinSearchInput.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			e.preventDefault();
			closePinManager();
		}
	});
	pinBackdrop.addEventListener('click', (e) => {
		if (e.target === pinBackdrop) closePinManager();
	});

	function refreshDockRecents() {
		const apps = getAllPlayableApps();
		if (!apps.length) return;

		const appMap = new Map(apps.map((a) => [Number(a.appid), a]));
		const pinnedIds = readPinnedIds();
		const pinnedApps = pinnedIds.map((id) => appMap.get(id)).filter(Boolean);
		const isCustom = pinnedApps.length > 0;

		let list = pinnedApps;
		if (!isCustom) {
			const top = apps
				.filter((a) => a.rt_last_time_played)
				.sort((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0))
				.slice(0, 4);
			list = top.length ? top : apps.slice(0, 4);
		}

		const key = `${isCustom ? 'P' : 'A'}:${list.map((a) => a.appid).join(',')}`;
		if (key === lastRecentsKey) return;
		lastRecentsKey = key;

		recentsEl.textContent = '';
		for (const app of list) {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = isCustom ? 'f2-orb-btn is-pinned' : 'f2-orb-btn';
			const hrs = app.minutes_playtime_forever ? ` · ${formatHours(app.minutes_playtime_forever)}` : '';
			btn.dataset.tooltip = `${app.display_name || 'Game'}${hrs}`;
			const img = document.createElement('img');
			img.alt = app.display_name || '';
			img.decoding = 'async';
			imgChain(img, iconUrls(app));
			btn.appendChild(img);
			btn.addEventListener('click', (e) => {
				if (e.shiftKey && app.installed) launchGame(app);
				else openGamePage(app);
			});
			btn.addEventListener('contextmenu', (e) => {
				e.preventDefault();
				openPinManager();
			});
			recentsEl.appendChild(btn);
		}

		// Subtle '+' button right under the orbs to pin/manage dock games
		const addBtn = document.createElement('button');
		addBtn.type = 'button';
		addBtn.id = 'f2-dock-pin-btn';
		addBtn.className = 'f2-orb-add';
		addBtn.dataset.tooltip = isCustom ? 'Edit Pinned Games' : 'Pin Games to Dock';
		addBtn.innerHTML = ICONS.plus;
		addBtn.addEventListener('click', openPinManager);
		recentsEl.appendChild(addBtn);
	}

	/* ---- 6. Live Download Status Pill ---- */
	function bindDownloadMonitor() {
		const o = getShared();
		const dlApi = o?.SteamClient?.Downloads;
		if (!dlApi?.RegisterForDownloadOverview) {
			setTimeout(bindDownloadMonitor, 1500);
			return;
		}
		const pill = topbar.querySelector('#f2-dl-pill');
		const fill = topbar.querySelector('#f2-dl-fill');
		const txt = topbar.querySelector('#f2-dl-text');
		const spd = topbar.querySelector('#f2-dl-speed');
		const dockDlBtn = dock.querySelector('[data-nav="downloads"]');

		dlApi.RegisterForDownloadOverview((data) => {
			const active = data && data.update_appid && data.update_appid !== 0;
			const isDownloading = data?.update_state === 'Downloading';
			const isPaused = !!data?.paused;

			dockDlBtn?.classList.toggle('is-downloading', !!(active && isDownloading));
			dockDlBtn?.classList.toggle('is-paused', !!(active && isPaused));

			if (!active) {
				pill.classList.remove('is-visible', 'is-paused');
				return;
			}

			const app = getAppById(data.update_appid);
			const total = data.update_bytes_to_download || data.update_bytes_to_process || 1;
			const done = data.update_bytes_downloaded || data.update_bytes_processed || 0;
			const pct = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
			const speed = data.update_network_bytes_per_second || 0;

			pill.classList.add('is-visible');
			pill.classList.toggle('is-paused', isPaused);
			fill.style.width = `${pct}%`;
			txt.textContent = `${app?.display_name || 'Updating'} · ${pct}%`;
			spd.textContent = isPaused ? 'Paused' : speed > 0 ? `${formatBytes(speed, 1)}/s` : '';
		});
	}

	/* ---- 7. Route Sync & Dynamic Ambient Game Tint ---- */
	const omniContextEl = topbar.querySelector('#f2-omni-context');
	let lastRouteSig = '';
	let lastAmbientAppId = null;

	function sampleGameAmbient(appid) {
		if (!appid) {
			if (lastAmbientAppId !== null) {
				lastAmbientAppId = null;
				applyAmbientRgb(null);
			}
			return;
		}
		if (appid === lastAmbientAppId) return;
		lastAmbientAppId = appid;
		const app = getAppById(appid);
		if (!app) return;

		const urls = heroUrls(app);
		let i = 0;
		const probe = new Image();
		probe.crossOrigin = 'anonymous';
		probe.onload = () => {
			const rgb = extractAmbientRgb(probe);
			if (rgb) applyAmbientRgb(rgb);
		};
		probe.onerror = () => {
			if (i < urls.length) probe.src = urls[i++];
		};
		probe.onerror();
	}

	function syncRoute() {
		const route = getCurrentRoute();
		const sig = `${route.nav}:${route.appid || ''}:${route.label}`;
		if (sig !== lastRouteSig) {
			lastRouteSig = sig;
			omniContextEl.textContent = route.label;

			dock.querySelectorAll('.f2-dock-btn').forEach((btn) => {
				const isMatch = btn.dataset.nav === route.nav || (route.nav === 'library' && btn.dataset.nav === 'home');
				btn.classList.toggle('is-active', isMatch);
			});

			if (route.appid) {
				sampleGameAmbient(route.appid);
			} else if (route.nav !== 'home') {
				sampleGameAmbient(null);
			}

			onRouteChange?.(route);
		}
		syncNavButtons();
		refreshDockRecents();
	}

	// Listen to Steam router history
	function hookHistory() {
		const o = getShared();
		const cHist = o?.SteamUIStore?.WindowStore?.MainWindowInstance?.m_history;
		const bHist = o?.MainWindowBrowserManager?.m_history;
		if (cHist?.listen) cHist.listen(() => setTimeout(syncRoute, 60));
		if (bHist?.listen && bHist !== cHist) bHist.listen(() => setTimeout(syncRoute, 60));
		if (!cHist?.listen && !bHist?.listen) {
			setTimeout(hookHistory, 800);
		}
	}

	// Apply user's preferred Startup Page once per Steam launch
	function applyStartupPageOnce() {
		if (sessionStorage.getItem('f2_startup_applied') === '1') return;
		const target = ShellState.getStartupPage();
		if (!target || target === 'steam') {
			sessionStorage.setItem('f2_startup_applied', '1');
			return;
		}
		let attempts = 0;
		const tryNav = () => {
			attempts++;
			const o = getShared();
			const ready = !!(o?.SteamUIStore?.Navigate && o?.MainWindowBrowserManager?.ShowURL);
			if (!ready) {
				if (attempts < 25) setTimeout(tryNav, 350);
				return;
			}
			sessionStorage.setItem('f2_startup_applied', '1');
			switch (target) {
				case 'home':
				case 'studio':
					navigateLibrary('/library/home');
					break;
				case 'store':
					navigateBrowser(getSteamUrl('StoreFrontPage', 'https://store.steampowered.com/'));
					break;
				case 'collections':
					navigateLibrary('/library/collections');
					break;
				case 'downloads':
					navigateLibrary('/library/Downloads');
					break;
				case 'community':
					navigateBrowser(getSteamUrl('CommunityHome', 'https://steamcommunity.com/'));
					break;
				case 'lastgame': {
					const apps = getAllPlayableApps()
						.filter((a) => a.rt_last_time_played)
						.sort((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0));
					if (apps[0]) openGamePage(apps[0]);
					else navigateLibrary('/library/home');
					break;
				}
			}
			setTimeout(syncRoute, 180);
		};
		setTimeout(tryNav, 450);
	}

	bindDownloadMonitor();
	hookHistory();
	applyStartupPageOnce();
	syncRoute();
	setInterval(syncRoute, 750);

	return { openPinManager, closePinManager };
}
