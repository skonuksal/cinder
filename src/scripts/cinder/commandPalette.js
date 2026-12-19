import { toggleUpNext } from './upNext.js';
import { DOM } from './steamDom.js';
/* ==========================================================================
   CINDER — GLOBAL COMMAND PALETTE (Ctrl+K)
   Fuzzy-search games, launch immediately (Shift+Enter), jump anywhere
   ========================================================================== */

import { ICONS } from './icons.js';
import { ShellState } from './spatialShell.js';
import {
	getShared,
	isMainSteamWindow,
	getAllPlayableApps,
	openGamePage,
	launchGame,
	navigateLibrary,
	navigateBrowser,
	getSteamUrl,
	openSteamProtocol,
	openFriendActivity,
	iconUrls,
	imgChain,
	formatHours,
} from './steamApi.js';

export function initCommandPalette({ onOpenPinManager } = {}) {
	if (!isMainSteamWindow()) return { open: () => {}, toggle: () => {} };
	if (document.getElementById('f2-cmdk-backdrop')) {
		return {
			open: () => document.getElementById('f2-cmdk-backdrop').classList.add('is-open'),
			toggle: () => document.getElementById('f2-cmdk-backdrop').classList.toggle('is-open'),
		};
	}

	const backdrop = document.createElement('div');
	backdrop.id = 'f2-cmdk-backdrop';
	backdrop.innerHTML = `
		<div id="f2-cmdk" role="dialog" aria-modal="true" aria-label="Command Palette">
			<div class="f2-cmdk-head">
				${ICONS.search}
				<input id="f2-cmdk-input" type="text" placeholder="Search games, launch, or run a command…" autocomplete="off" spellcheck="false" />
				<span class="f2-cmdk-esc">ESC</span>
			</div>
			<div id="f2-cmdk-list" role="listbox"></div>
			<div class="f2-cmdk-foot">
				<div class="f2-cmdk-hints">
					<span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
					<span><kbd>Enter</kbd> Open</span>
					<span><kbd>Shift+Enter</kbd> Play</span>
					<span><kbd>Alt+Enter</kbd> Up Next</span>
				</div>
				<span id="f2-cmdk-queue-status" role="status" aria-live="polite">Cinder</span>
			</div>
		</div>
	`;
	document.body.appendChild(backdrop);

	const input = backdrop.querySelector('#f2-cmdk-input');
	const listEl = backdrop.querySelector('#f2-cmdk-list');

	let items = [];
	let selectedIdx = 0;

	function playRandomInstalled() {
		const apps = getAllPlayableApps().filter((a) => a.installed);
		if (!apps.length) return;
		const pick = apps[Math.floor(Math.random() * apps.length)];
		openGamePage(pick);
	}

	function getBuiltInCommands() {
		return [
			{
				type: 'action',
				group: 'Actions',
				title: 'Pin / Manage Dock Games',
				sub: 'Choose up to 6 favorite games for the left navigation dock',
				icon: ICONS.pin,
				keywords: 'pin dock games favorites icons sidebar orbs customize',
				run: () => onOpenPinManager?.(),
			},
			{
				type: 'action',
				group: 'Actions',
                title: 'Edit Dock Tabs',
                sub: 'Show, hide, or reorder destinations without changing pinned games',
                icon: ICONS.dock,
                keywords: 'edit customize dock tabs navigation reorder show hide',
                run: () => ShellState.openDockEditor(),
            },
            {
                type: 'action',
                group: 'Actions',
				title: 'Pick Random Installed Game',
				sub: 'Open a random installed game from your library',
				icon: ICONS.shuffle,
				keywords: 'random shuffle surprise pick game',
				run: playRandomInstalled,
			},
			{
				type: 'action',
				group: 'Actions',
				title: 'Switch Dock Position (Left / Bottom)',
				sub: 'Move navigation dock between left rail and bottom pill',
				icon: ICONS.dock,
				keywords: 'dock bottom left rail sidebar position layout',
				run: () => ShellState.toggleDockPosition(),
			},
			{
				type: 'action',
				group: 'Actions',
				title: 'Toggle Game List Drawer',
				sub: 'Show or collapse the game list sidebar (Ctrl+B)',
				icon: ICONS.drawer,
				keywords: 'drawer sidebar game list hide show toggle',
				run: () => ShellState.toggleDrawer(),
			},
			{
				type: 'action',
				group: 'Actions',
				title: 'Toggle Focus Mode',
				sub: 'Hide peripheral navigation chrome (Ctrl+Shift+Z)',
				icon: ICONS.zen,
				keywords: 'zen focus cinema hide chrome fullscreen',
				run: () => ShellState.toggleZen(),
			},
			{
				type: 'action',
				group: 'Actions',
				title: 'Switch Home Screen (Cinder / Steam)',
				sub: 'Toggle between Cinder Home and default Steam shelves',
				icon: ICONS.sparkles,
				keywords: 'home shelves classic toggle view cinder steam',
				run: () => ShellState.toggleHomeMode(),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Go to Home',
				sub: 'Open Library Home screen',
				icon: ICONS.home,
				keywords: 'home library dashboard cinder',
				run: () => navigateLibrary('/library/home'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Go to Store',
				sub: 'Browse the Store front page',
				icon: ICONS.store,
				keywords: 'store shop buy browse',
				run: () => navigateBrowser(getSteamUrl('StoreFrontPage', 'https://store.steampowered.com/')),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Go to Downloads',
				sub: 'View active updates and download queue',
				icon: ICONS.downloads,
				keywords: 'downloads updates queue speed',
				run: () => navigateLibrary('/library/Downloads'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Go to Collections',
				sub: 'Browse library collections',
				icon: ICONS.collections,
				keywords: 'collections shelves categories',
				run: () => navigateLibrary('/library/collections'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Go to Community',
				sub: 'Open Community Home',
				icon: ICONS.community,
				keywords: 'community hub discussions',
				run: () => navigateBrowser(getSteamUrl('CommunityHome', 'https://steamcommunity.com/')),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Go to Market',
				sub: 'Open Community Market',
				icon: ICONS.market,
				keywords: 'market items trade',
				run: () => navigateBrowser(getSteamUrl('CommunityMarket', 'https://steamcommunity.com/market/')),
			},
			{
				type: 'action',
				group: 'Navigation',
                title: 'Open Friend Activity',
                sub: 'Open your official Steam Community activity feed',
                icon: ICONS.activityFeed,
                keywords: 'friend activity feed achievements games community',
                run: openFriendActivity,
            },
            {
                type: 'action',
                group: 'Navigation',
                title: 'Open Native Steam Library Home',
                sub: 'Use Steam Home and its Recent Friend Activity shelf',
                icon: ICONS.home,
                keywords: 'native steam library shelf recent friend activity classic',
                run: () => { ShellState.setHomeMode(true); navigateLibrary('/library/home'); },
            },
            {
                type: 'action',
                group: 'Navigation',
				title: 'Open Friends',
				sub: 'Open Friends List & Chat',
				icon: ICONS.friends,
				keywords: 'friends chat social online',
				run: () => openSteamProtocol('steam://open/friends'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Open Millennium',
				sub: 'Manage themes, Cinder options, and plugins',
				icon: ICONS.palette,
				keywords: 'millennium themes plugins customize settings skin',
				run: () => navigateLibrary('/millennium'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Open Settings',
				sub: 'Open client settings',
				icon: ICONS.settings,
				keywords: 'settings preferences options',
				run: () => openSteamProtocol('steam://open/settings'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Steam Announcements',
				sub: 'Open the native Steam announcements window',
				icon: ICONS.news,
				keywords: 'news megaphone updates announcements',
				run: () => openSteamProtocol('steam://url/SteamAnnouncements'),
			},
			{
				type: 'action',
				group: 'Navigation',
				title: 'Big Picture Mode',
				sub: 'Launch full-screen gamepad interface',
				icon: ICONS.gamepad,
				keywords: 'big picture controller gamepad tv',
				run: () => openSteamProtocol('steam://open/bigpicture'),
			},
			{
				type: 'action',
				group: 'Startup Page',
				title: 'Startup Page: Home',
				sub: 'Open Cinder Home automatically on launch',
				icon: ICONS.home,
				keywords: 'startup start page boot launch home library',
				run: () => ShellState.setStartupPage('home'),
			},
			{
				type: 'action',
				group: 'Startup Page',
				title: 'Startup Page: Store',
				sub: 'Open Store automatically on launch',
				icon: ICONS.store,
				keywords: 'startup start page boot launch store shop',
				run: () => ShellState.setStartupPage('store'),
			},
			{
				type: 'action',
				group: 'Startup Page',
				title: 'Startup Page: Last Played Game',
				sub: 'Jump straight into your most recently played game on launch',
				icon: ICONS.play,
				keywords: 'startup start page boot launch last game recent',
				run: () => ShellState.setStartupPage('lastgame'),
			},
			{
				type: 'action',
				group: 'Startup Page',
				title: 'Startup Page: Collections',
				sub: 'Open Collections on launch',
				icon: ICONS.collections,
				keywords: 'startup start page boot launch collections',
				run: () => ShellState.setStartupPage('collections'),
			},
			{
				type: 'action',
				group: 'Startup Page',
				title: 'Startup Page: Downloads',
				sub: 'Open Downloads on launch',
				icon: ICONS.downloads,
				keywords: 'startup start page boot launch downloads',
				run: () => ShellState.setStartupPage('downloads'),
			},
			{
				type: 'action',
				group: 'Startup Page',
				title: 'Startup Page: Follow Millennium Setting',
				sub: 'Use the Startup Page chosen in Millennium settings',
				icon: ICONS.settings,
				keywords: 'startup start page reset default millennium',
				run: () => ShellState.setStartupPage('reset'),
			},
		];
	}

	function scoreMatch(text, query) {
		const t = text.toLowerCase();
		const q = query.toLowerCase().trim();
		if (!q) return 1;
		if (t === q) return 100;
		if (t.startsWith(q)) return 80;
		const idx = t.indexOf(q);
		if (idx !== -1) return 55 - Math.min(idx, 30);
		// subsequence fuzzy match
		let qi = 0;
		for (let i = 0; i < t.length && qi < q.length; i++) {
			if (t[i] === q[qi]) qi++;
		}
		return qi === q.length ? 20 : 0;
	}

	function renderList(query) {
		const q = (query || '').trim();
		const allApps = getAllPlayableApps();
		const builtIns = getBuiltInCommands();

		let gameMatches = [];
		if (!q) {
			gameMatches = allApps
				.filter((a) => a.rt_last_time_played || a.installed)
				.sort((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0))
				.slice(0, 6)
				.map((app) => ({ type: 'game', group: 'Jump Into Game', app, score: 10 }));
		} else {
			gameMatches = allApps
				.map((app) => ({
					type: 'game',
					group: 'Games',
					app,
					score: scoreMatch(app.display_name || '', q) + (app.installed ? 6 : 0),
				}))
				.filter((x) => x.score > 6)
				.sort((a, b) => b.score - a.score)
				.slice(0, 12);
		}

		const actionMatches = builtIns
			.map((cmd) => ({
				...cmd,
				score: q ? Math.max(scoreMatch(cmd.title, q), scoreMatch(cmd.keywords || '', q) * 0.85) : 5,
			}))
			.filter((x) => x.score > 0)
			.sort((a, b) => b.score - a.score)
			.slice(0, q ? 8 : 12);

		const storeSearchItem = q
			? [
					{
						type: 'action',
						group: 'Store Search',
						title: `Search Store for "${q}"`,
						sub: 'Find games, DLC, and bundles in Store',
						icon: ICONS.store,
						run: () => navigateBrowser(`https://store.steampowered.com/search/?term=${encodeURIComponent(q)}`),
					},
				]
			: [];

        // An exact command beats speculative Store search; game search order is otherwise unchanged.
        const exact = q && actionMatches.find(item => item.title.toLocaleLowerCase() === q.toLocaleLowerCase());
        items = exact ? [exact, ...gameMatches, ...storeSearchItem, ...actionMatches.filter(item => item !== exact)]
            : [...gameMatches, ...storeSearchItem, ...actionMatches];
		selectedIdx = 0;

		listEl.textContent = '';
		if (!items.length) {
			const empty = document.createElement('div');
			empty.className = 'f2-cmdk-group';
			empty.style.padding = '24px 12px';
			empty.style.textAlign = 'center';
			empty.textContent = `No games or commands matched "${q}"`;
			listEl.appendChild(empty);
			return;
		}

		let currentGroup = '';
		items.forEach((item, idx) => {
			if (item.group !== currentGroup) {
				currentGroup = item.group;
				const gh = document.createElement('div');
				gh.className = 'f2-cmdk-group';
				gh.textContent = currentGroup;
				listEl.appendChild(gh);
			}

			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'f2-cmdk-item' + (idx === 0 ? ' is-selected' : '');
			btn.dataset.idx = String(idx);

			const thumb = document.createElement('div');
			thumb.className = 'f2-cmdk-thumb';
			if (item.type === 'game') {
				const img = document.createElement('img');
				img.alt = '';
				img.decoding = 'async';
				imgChain(img, iconUrls(item.app));
				thumb.appendChild(img);
			} else if (item.swatch) {
				const sw = document.createElement('span');
				sw.className = 'f2-cmdk-swatch';
				sw.style.background = item.swatch;
				thumb.appendChild(sw);
			} else {
				thumb.innerHTML = item.icon || ICONS.sparkles;
			}

			const meta = document.createElement('div');
			meta.className = 'f2-cmdk-meta';
			const title = document.createElement('div');
			title.className = 'f2-cmdk-title';
			title.textContent = item.type === 'game' ? item.app.display_name : item.title;
			const sub = document.createElement('div');
			sub.className = 'f2-cmdk-sub';
			sub.textContent =
				item.type === 'game'
					? item.app.installed
						? 'Installed · Enter to open, Shift+Enter to launch'
						: 'In Library · Enter to open page'
					: item.sub;
			meta.appendChild(title);
			meta.appendChild(sub);

			const right = document.createElement('div');
			right.className = 'f2-cmdk-right';
			if (item.type === 'game') {
				if (item.app.minutes_playtime_forever) {
					const hr = document.createElement('span');
					hr.className = 'f2-cmdk-pill';
					hr.textContent = formatHours(item.app.minutes_playtime_forever);
					right.appendChild(hr);
				}
				if (item.app.installed) {
					const inst = document.createElement('span');
					inst.className = 'f2-cmdk-pill is-installed';
					inst.textContent = 'Ready';
					right.appendChild(inst);
				}
			}

			btn.appendChild(thumb);
			btn.appendChild(meta);
			btn.appendChild(right);

			btn.addEventListener('mouseenter', () => setSelection(idx, false));
			btn.addEventListener('click', (e) => executeItem(item, e.shiftKey));
			listEl.appendChild(btn);
		});
	}

	function setSelection(idx, scroll = true) {
		if (!items.length) return;
		selectedIdx = (idx + items.length) % items.length;
		const els = listEl.querySelectorAll('.f2-cmdk-item');
		els.forEach((el, i) => {
			el.classList.toggle('is-selected', i === selectedIdx);
			if (i === selectedIdx && scroll) {
				el.scrollIntoView({ block: 'nearest' });
			}
		});
	}

	function queueItem(item) {
		const status = backdrop.querySelector('#f2-cmdk-queue-status');
		status.textContent = item?.type === 'game' ? toggleUpNext(item.app.appid) : 'Select a game for Up Next';
	}

	function executeItem(item, launchImmediately = false) {
		if (!item) return;
		close();
		if (item.type === 'game') {
			if (launchImmediately && item.app.installed) {
				launchGame(item.app);
			} else {
				openGamePage(item.app);
			}
		} else if (typeof item.run === 'function') {
			item.run();
		}
	}

	let browserHiddenForModal = false;

	function setBrowserVisibility(visible) {
		try {
			const browser = getShared()?.MainWindowBrowserManager?.m_browser;
			const host = document.querySelector(DOM.browser);
			const isBrowserVisible = host && window.getComputedStyle(host).display !== 'none';
			if (!visible && isBrowserVisible) {
				browser?.SetVisible?.(false);
				browserHiddenForModal = true;
			} else if (visible && browserHiddenForModal) {
				browser?.SetVisible?.(true);
				browserHiddenForModal = false;
			}
		} catch (_) {}
	}

	let returnFocus;
	function open() {
		if (backdrop.classList.contains('is-open')) return;
		returnFocus = document.activeElement;
		input.value = '';
		backdrop.querySelector('#f2-cmdk-queue-status').textContent = 'Cinder';
		renderList('');
		backdrop.classList.add('is-open');
		setBrowserVisibility(false);
		requestAnimationFrame(() => {
			if (backdrop.classList.contains('is-open')) input.focus();
		});
	}

	function close() {
		if (!backdrop.classList.contains('is-open')) return;
		backdrop.classList.remove('is-open');
		setBrowserVisibility(true);
		if (returnFocus?.isConnected) returnFocus.focus();
		returnFocus = null;
	}

	function toggle() {
		if (backdrop.classList.contains('is-open')) close();
		else open();
	}

	input.addEventListener('input', () => renderList(input.value));
	document.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || !backdrop.classList.contains('is-open')) return;
		e.preventDefault();
		e.stopPropagation();
		close();
	}, true);
	input.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setSelection(selectedIdx + 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setSelection(selectedIdx - 1);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			if (e.altKey) queueItem(items[selectedIdx]);
			else executeItem(items[selectedIdx], e.shiftKey);
		}
	});

	backdrop.addEventListener('click', (e) => {
		if (e.target === backdrop) close();
	});

	return { open, close, toggle };
}
