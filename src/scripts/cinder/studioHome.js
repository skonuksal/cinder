import { QUEUE_EVENT, QUEUE_LIMIT, upNextIds, toggleUpNext } from './upNext.js';
import { DOM } from './steamDom.js';
/* ==========================================================================
   CINDER — HOME SCREEN (HERO SPOTLIGHT, 14-DAY ACTIVITY & GAME GRID)
   ========================================================================== */

import { ICONS } from './icons.js';
import {
	isMainSteamWindow,
	getShared,
	getAllPlayableApps,
	getPersonaName,
	heroUrls,
	logoUrls,
	portraitUrls,
	iconUrls,
	bgChain,
	imgChain,
	looksLikeLogo,
	extractAmbientRgb,
	applyAmbientRgb,
	launchGame,
	installGame,
	stopGame,
	openGamePage,
	openStorePage,
	getRunningAppIds,
	isAppRunning,
	formatHours,
	formatAgo,
	formatBytes,
} from './steamApi.js';

const PULSE_COLORS = ['#e85d5d', '#5b9dff', '#4ade9f', '#a78bfa', '#f5a64b', '#38bdf8', '#fb7185'];

export function initStudioHome() {
	if (!isMainSteamWindow()) return { onRoute: () => {} };

	let host = null;
	let mounted = false;
	let allApps = [];
	let spotlightApps = [];
	let currentSpotlight = null;
	let activeTab = 'continue';
	let activeSort = 'recent';
	let searchQuery = '';
	let gridObserver = null;
	let lastAppsSignature = '';
	let lastRunningSignature = '';
	let randomIncludeUninstalled = (() => {
		try {
			return localStorage.getItem('cinder_random_scope') === 'all';
		} catch (_) {
			return false;
		}
	})();

	function getGreeting() {
		const h = new Date().getHours();
		if (h < 6) return 'Late night session';
		if (h < 12) return 'Good morning';
		if (h < 18) return 'Good afternoon';
		return 'Good evening';
	}

	function ensureMounted() {
		const container = document.querySelector(DOM.homePage);
		if (!container || !getShared()?.appStore?.allApps) return false;
		if (mounted && host?.parentElement === container) return true;

		// Steam recreates the library route's container when returning from
		// Details. Data equality doesn't imply this new DOM is populated.
		gridObserver?.disconnect();
		gridObserver = null;
		lastAppsSignature = '';
		lastRunningSignature = '';

		const existing = document.getElementById('f2-studio-home');
		if (existing) existing.remove();

		host = document.createElement('section');
		host.id = 'f2-studio-home';
		host.setAttribute('aria-label', 'Cinder Home');
		host.innerHTML = `
			<header class="f2-sh-header">
				<div>
					<div class="f2-sh-greet-eyebrow" id="f2-sh-date">HOME</div>
					<h1 class="f2-sh-greet-title" id="f2-sh-greeting">Welcome back</h1>
				</div>
				<div class="f2-sh-kpis">
					<div class="f2-kpi-chip">
						<span class="f2-kpi-val" id="f2-kpi-installed">—</span>
						<span class="f2-kpi-lbl">Installed</span>
					</div>
					<div class="f2-kpi-chip">
						<span class="f2-kpi-val" id="f2-kpi-hours">—</span>
						<span class="f2-kpi-lbl">Playtime</span>
					</div>
					<div class="f2-kpi-chip">
						<span class="f2-kpi-val" id="f2-kpi-2w">—</span>
						<span class="f2-kpi-lbl">Last 14 Days</span>
					</div>
					<div class="f2-kpi-chip">
						<span class="f2-kpi-val" id="f2-kpi-disk">—</span>
						<span class="f2-kpi-lbl">On Disk</span>
					</div>
					<div class="f2-shuffle-group">
						<button class="f2-shuffle-btn" id="f2-shuffle-btn" type="button" title="Pick a random game">
							${ICONS.shuffle}
							<span>Random</span>
						</button>
						<button class="f2-shuffle-scope" id="f2-shuffle-scope" type="button" title="Toggle whether Random includes uninstalled games">
							Installed
						</button>
					</div>
				</div>
			</header>

			<div class="f2-hero-card" id="f2-hero-card">
				<div class="f2-hero-art" id="f2-hero-art"></div>
				<div class="f2-hero-scrim"></div>
				<div class="f2-hero-content">
					<div class="f2-hero-left">
						<div class="f2-hero-badge">
							<span class="f2-hero-badge-dot"></span>
							<span id="f2-hero-eyebrow">Continue</span>
						</div>
						<img id="f2-hero-logo" alt="" />
						<div id="f2-hero-title"></div>
						<div class="f2-hero-meta" id="f2-hero-meta"></div>
						<div class="f2-hero-actions">
							<button class="f2-btn-primary" id="f2-hero-play" type="button">
								${ICONS.play}
								<span>Play</span>
							</button>
							<button class="f2-btn-glass" id="f2-hero-details" type="button">Details</button>
							<button class="f2-btn-glass" id="f2-hero-store" type="button">Store</button>
							<button class="f2-btn-glass" id="f2-hero-queue" type="button" aria-pressed="false">+ Up Next</button>
						</div>
					</div>
					<div class="f2-hero-switcher" id="f2-hero-switcher" aria-label="Recent Games"></div>
				</div>
			</div>

			<section id="f2-upnext" aria-labelledby="f2-upnext-title">
				<header><h2 id="f2-upnext-title">Up Next</h2><span id="f2-upnext-count"></span></header>
				<p id="f2-upnext-help"></p>
				<ol id="f2-upnext-list"></ol>
				<p id="f2-upnext-feedback" role="status" aria-live="polite"></p>
			</section>
			<div class="f2-pulse-card" id="f2-pulse-card">
				<div class="f2-pulse-top">
					<span class="f2-pulse-title">Last 14 Days</span>
					<span class="f2-pulse-caption" id="f2-pulse-caption"></span>
				</div>
				<div class="f2-pulse-bar" id="f2-pulse-bar"></div>
				<div class="f2-pulse-legend" id="f2-pulse-legend"></div>
			</div>

			<div class="f2-deck-toolbar">
				<div class="f2-tabs" role="tablist">
					<button class="f2-tab-btn is-active" data-tab="continue" type="button">Recent</button>
					<button class="f2-tab-btn" data-tab="installed" type="button">Installed<span class="f2-tab-count" id="f2-cnt-installed"></span></button>
					<button class="f2-tab-btn" data-tab="most" type="button">Most Played</button>
					<button class="f2-tab-btn" data-tab="backlog" type="button">Unplayed<span class="f2-tab-count" id="f2-cnt-backlog"></span></button>
					<button class="f2-tab-btn" data-tab="all" type="button">All<span class="f2-tab-count" id="f2-cnt-all"></span></button>
				</div>
				<div class="f2-deck-controls">
					<input class="f2-inline-search" id="f2-deck-search" type="text" placeholder="Filter library…" autocomplete="off" />
					<select class="f2-sort-select" id="f2-deck-sort" aria-label="Sort games">
						<option value="recent">Sort: Recent</option>
						<option value="playtime">Sort: Playtime</option>
						<option value="alpha">Sort: A – Z</option>
						<option value="size">Sort: Disk Size</option>
					</select>
				</div>
			</div>

			<div id="f2-game-grid" role="list"></div>
		`;

		container.appendChild(host);
		mounted = true;
		host.querySelector('#f2-deck-search').value = searchQuery;
		host.querySelector('#f2-deck-sort').value = activeSort;
		host.querySelectorAll('.f2-tab-btn').forEach(btn =>
			btn.classList.toggle('is-active', btn.dataset.tab === activeTab));
		host.querySelector('#f2-hero-queue').addEventListener('click', () => {
			if (currentSpotlight) host.querySelector('#f2-upnext-feedback').textContent = toggleUpNext(currentSpotlight.appid);
		});
		renderUpNext();


		// Bind interactive controls
		host.querySelector('#f2-shuffle-btn').addEventListener('click', pickRandomSpotlight);
		const scopeBtn = host.querySelector('#f2-shuffle-scope');
		const syncScopeUi = () => {
			if (!scopeBtn) return;
			scopeBtn.textContent = randomIncludeUninstalled ? 'All' : 'Installed';
			scopeBtn.classList.toggle('is-all', randomIncludeUninstalled);
			scopeBtn.title = randomIncludeUninstalled
				? 'Random picks from all games (including uninstalled). Click for installed only.'
				: 'Random picks from installed games only. Click to include uninstalled games.';
		};
		syncScopeUi();
		scopeBtn.addEventListener('click', () => {
			randomIncludeUninstalled = !randomIncludeUninstalled;
			try {
				localStorage.setItem('cinder_random_scope', randomIncludeUninstalled ? 'all' : 'installed');
			} catch (_) {}
			syncScopeUi();
		});

		host.querySelector('#f2-hero-play').addEventListener('click', () => {
			if (!currentSpotlight) return;
			if (isAppRunning(currentSpotlight)) stopGame(currentSpotlight);
			else if (currentSpotlight.installed) launchGame(currentSpotlight);
			else installGame(currentSpotlight);
		});
		host.querySelector('#f2-hero-details').addEventListener('click', () => {
			if (currentSpotlight) openGamePage(currentSpotlight);
		});
		host.querySelector('#f2-hero-store').addEventListener('click', () => {
			if (currentSpotlight) openStorePage(currentSpotlight);
		});

		host.querySelectorAll('.f2-tab-btn').forEach((btn) => {
			btn.addEventListener('click', () => {
				activeTab = btn.dataset.tab;
				host.querySelectorAll('.f2-tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
				renderGrid();
			});
		});

		host.querySelector('#f2-deck-search').addEventListener('input', (e) => {
			searchQuery = e.target.value.trim().toLowerCase();
			renderGrid();
		});

		host.querySelector('#f2-deck-sort').addEventListener('change', (e) => {
			activeSort = e.target.value;
			renderGrid();
		});

		return true;
	}

	function renderHeaderAndKpis() {
		const now = new Date();
		const dateStr = now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
		host.querySelector('#f2-sh-date').textContent = dateStr.toUpperCase();
		host.querySelector('#f2-sh-greeting').textContent = `${getGreeting()}, ${getPersonaName()}`;

		const installed = allApps.filter((a) => a.installed);
		const backlog = allApps.filter((a) => !a.minutes_playtime_forever || a.minutes_playtime_forever < 30);
		const totalMin = allApps.reduce((s, a) => s + (a.minutes_playtime_forever || 0), 0);
		const twoWeekMin = allApps.reduce((s, a) => s + (a.minutes_playtime_last_two_weeks || 0), 0);
		const totalDisk = allApps.reduce((s, a) => s + (Number(a.size_on_disk) || 0), 0);

		host.querySelector('#f2-kpi-installed').textContent = `${installed.length} / ${allApps.length}`;
		host.querySelector('#f2-kpi-hours').textContent = formatHours(totalMin);
		host.querySelector('#f2-kpi-2w').textContent = twoWeekMin ? formatHours(twoWeekMin) : '0h';
		host.querySelector('#f2-kpi-disk').textContent = totalDisk > 0 ? formatBytes(totalDisk, 0) : '—';

		const cntInst = host.querySelector('#f2-cnt-installed');
		const cntBack = host.querySelector('#f2-cnt-backlog');
		const cntAll = host.querySelector('#f2-cnt-all');
		if (cntInst) cntInst.textContent = String(installed.length);
		if (cntBack) cntBack.textContent = String(backlog.length);
		if (cntAll) cntAll.textContent = String(allApps.length);
	}

	function renderSpotlight(app, badgeText = 'Continue Playing') {
		if (!app) return;
		currentSpotlight = app;
		syncHeroQueue();

		const card = host.querySelector('#f2-hero-card');
		const art = host.querySelector('#f2-hero-art');
		const logo = host.querySelector('#f2-hero-logo');
		const title = host.querySelector('#f2-hero-title');
		const meta = host.querySelector('#f2-hero-meta');
		const playBtn = host.querySelector('#f2-hero-play span');
		const eyebrow = host.querySelector('#f2-hero-eyebrow');

		eyebrow.textContent = badgeText;
		title.textContent = app.display_name || '';

		// Hero artwork + live Ambient Tint extraction
		bgChain(art, heroUrls(app), (loadedImg) => {
			const rgb = extractAmbientRgb(loadedImg);
			if (rgb && wantsHome && host?.contains(art) && currentSpotlight?.appid === app.appid) applyAmbientRgb(rgb);
		});

		// Smart alpha-checked game logo
		card.classList.remove('has-logo');
		logo.removeAttribute('src');
		logo.crossOrigin = 'anonymous';
		logo.onload = () => {
			if (looksLikeLogo(logo)) {
				card.classList.add('has-logo');
			} else {
				card.classList.remove('has-logo');
			}
		};
		imgChain(logo, logoUrls(app), () => card.classList.remove('has-logo'));

		// Metadata pills
		const running = isAppRunning(app);
		const pills = [];
		if (running) pills.push('Running Now');
		else if (app.installed) pills.push('Ready to Play');
		else pills.push('Not Installed');
		if (app.rt_last_time_played) pills.push(`Played ${formatAgo(app.rt_last_time_played)}`);
		if (app.minutes_playtime_forever) pills.push(`${formatHours(app.minutes_playtime_forever)} total`);
		if (Number(app.size_on_disk) > 0) pills.push(formatBytes(Number(app.size_on_disk), 1));

		meta.textContent = '';
		for (const p of pills) {
			const span = document.createElement('span');
			span.className = 'f2-hero-meta-pill';
			span.textContent = p;
			meta.appendChild(span);
		}

		updateHeroActionButton(app);

		// Update active switcher dot
		host.querySelectorAll('.f2-hero-dot').forEach((dot) => {
			dot.classList.toggle('is-active', Number(dot.dataset.appid) === app.appid);
		});
	}

	function updateHeroActionButton(app) {
		if (!host || !app) return;
		const btn = host.querySelector('#f2-hero-play');
		if (!btn) return;
		const running = isAppRunning(app);
		btn.classList.toggle('is-running', running);
		if (running) {
			btn.innerHTML = `${ICONS.stop}<span>Stop</span>`;
			btn.title = `Stop ${app.display_name}`;
		} else if (app.installed) {
			btn.innerHTML = `${ICONS.play}<span>Play</span>`;
			btn.title = `Play ${app.display_name}`;
		} else {
			btn.innerHTML = `${ICONS.install}<span>Install</span>`;
			btn.title = `Install ${app.display_name}`;
		}
	}

	function renderSpotlightSwitcher() {
		const sw = host.querySelector('#f2-hero-switcher');
		sw.textContent = '';
		spotlightApps.forEach((app) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'f2-hero-dot';
			btn.dataset.appid = String(app.appid);
			btn.title = app.display_name || '';
			const img = document.createElement('img');
			img.alt = app.display_name || '';
			img.decoding = 'async';
			imgChain(img, iconUrls(app));
			btn.appendChild(img);
			btn.addEventListener('click', () => renderSpotlight(app, 'Recent'));
			sw.appendChild(btn);
		});
	}

	function pickRandomSpotlight() {
		const candidates = randomIncludeUninstalled
			? allApps
			: allApps.filter((a) => a.installed);
		const pool = candidates.filter((a) => !currentSpotlight || a.appid !== currentSpotlight.appid);
		const source = pool.length ? pool : candidates.length ? candidates : allApps;
		if (!source.length) return;
		const chosen = source[Math.floor(Math.random() * source.length)];
		const badge = chosen.installed ? 'Random Pick' : 'Random Pick · Not Installed';
		renderSpotlight(chosen, badge);
	}

	function renderTwoWeekPulse() {
		const card = host.querySelector('#f2-pulse-card');
		const bar = host.querySelector('#f2-pulse-bar');
		const legend = host.querySelector('#f2-pulse-legend');
		const caption = host.querySelector('#f2-pulse-caption');

		const recent = allApps
			.filter((a) => (a.minutes_playtime_last_two_weeks || 0) > 0)
			.sort((a, b) => b.minutes_playtime_last_two_weeks - a.minutes_playtime_last_two_weeks)
			.slice(0, 7);

		if (!recent.length) {
			card.classList.remove('has-data');
			return;
		}

		const total = recent.reduce((s, a) => s + a.minutes_playtime_last_two_weeks, 0);
		caption.textContent = `${formatHours(total)} across ${recent.length} ${recent.length === 1 ? 'title' : 'titles'}`;
		bar.textContent = '';
		legend.textContent = '';

		recent.forEach((app, idx) => {
			const color = PULSE_COLORS[idx % PULSE_COLORS.length];
			const pct = Math.max(4, (app.minutes_playtime_last_two_weeks / total) * 100);

			const seg = document.createElement('div');
			seg.className = 'f2-pulse-seg';
			seg.style.width = `${pct}%`;
			seg.style.background = color;
			seg.title = `${app.display_name} · ${formatHours(app.minutes_playtime_last_two_weeks)}`;
			seg.addEventListener('click', () => openGamePage(app));
			bar.appendChild(seg);

			const item = document.createElement('span');
			item.className = 'f2-pulse-leg-item';
			item.innerHTML = `<span class="f2-pulse-leg-swatch" style="background:${color}"></span>`;
			const label = document.createElement('span');
			label.textContent = `${app.display_name} (${formatHours(app.minutes_playtime_last_two_weeks)})`;
			item.appendChild(label);
			item.addEventListener('click', () => openGamePage(app));
			legend.appendChild(item);
		});

		card.classList.add('has-data');
	}

	function renderGrid() {
		const grid = host.querySelector('#f2-game-grid');
		let list = [...allApps];

		switch (activeTab) {
			case 'continue':
				list = list.filter((a) => a.rt_last_time_played > 0 || a.installed);
				break;
			case 'installed':
				list = list.filter((a) => a.installed);
				break;
			case 'most':
				list = list.filter((a) => (a.minutes_playtime_forever || 0) > 0);
				break;
			case 'backlog':
				list = list.filter((a) => !a.minutes_playtime_forever || a.minutes_playtime_forever < 30);
				break;
		}

		if (searchQuery) {
			list = list.filter((a) => (a.display_name || '').toLowerCase().includes(searchQuery));
		}

		if (activeTab === 'most' && activeSort === 'recent') {
			list.sort((a, b) => (b.minutes_playtime_forever || 0) - (a.minutes_playtime_forever || 0));
		} else {
			switch (activeSort) {
				case 'playtime':
					list.sort((a, b) => (b.minutes_playtime_forever || 0) - (a.minutes_playtime_forever || 0));
					break;
				case 'alpha':
					list.sort((a, b) => (a.display_name || '').localeCompare(b.display_name || ''));
					break;
				case 'size':
					list.sort((a, b) => (Number(b.size_on_disk) || 0) - (Number(a.size_on_disk) || 0));
					break;
				default:
					list.sort(
						(a, b) =>
							(b.rt_last_time_played || 0) - (a.rt_last_time_played || 0) ||
							(b.minutes_playtime_forever || 0) - (a.minutes_playtime_forever || 0),
					);
			}
		}

		const capped = list.slice(0, 120);
		grid.textContent = '';

		if (gridObserver) gridObserver.disconnect();

		if (!capped.length) {
			const empty = document.createElement('div');
			empty.className = 'f2-grid-empty';
			empty.textContent = searchQuery
				? `No games match "${searchQuery}" in this filter.`
				: 'No games in this view yet.';
			grid.appendChild(empty);
			return;
		}

		gridObserver = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					gridObserver.unobserve(entry.target);
					const img = entry.target.querySelector('img');
					if (img && entry.target.__app) {
						imgChain(img, portraitUrls(entry.target.__app));
					}
				}
			},
			{ root: host, rootMargin: '500px 0px' },
		);

		const frag = document.createDocumentFragment();
		for (const app of capped) {
			const card = document.createElement('div');
			card.className = 'f2-game-card';
			card.setAttribute('role', 'listitem');
			card.tabIndex = 0;
			card.__app = app;

			const img = document.createElement('img');
			img.alt = app.display_name || '';
			img.decoding = 'async';

			const overlay = document.createElement('div');
			overlay.className = 'f2-card-overlay';

			const bottomRow = document.createElement('div');
			bottomRow.className = 'f2-card-bottom-row';

			const bottom = document.createElement('div');
			bottom.className = 'f2-card-bottom';
			const nameEl = document.createElement('div');
			nameEl.className = 'f2-card-name';
			nameEl.textContent = app.display_name || '';

			const hrsEl = document.createElement('div');
			hrsEl.className = 'f2-card-hours';
			const running = isAppRunning(app);
			if (running || app.installed) {
				const dot = document.createElement('span');
				dot.className = running ? 'f2-card-ready-dot is-running' : 'f2-card-ready-dot';
				dot.title = running ? 'Running' : 'Installed';
				hrsEl.appendChild(dot);
			}
			const hrsTxt = document.createElement('span');
			hrsTxt.className = 'f2-card-hrs-txt';
			hrsTxt.textContent = running
				? 'Running'
				: app.minutes_playtime_forever
					? `${formatHours(app.minutes_playtime_forever)} · ${formatAgo(app.rt_last_time_played)}`
					: app.installed
						? 'Installed'
						: 'In Library';
			hrsEl.appendChild(hrsTxt);

			bottom.appendChild(nameEl);
			bottom.appendChild(hrsEl);

			const playBtn = document.createElement('button');
			playBtn.type = 'button';
			playBtn.className = running
				? 'f2-card-play is-running'
				: app.installed
					? 'f2-card-play'
					: 'f2-card-play is-install';
			playBtn.title = running
				? `Stop ${app.display_name}`
				: app.installed
					? `Play ${app.display_name}`
					: `Install ${app.display_name}`;
			playBtn.innerHTML = running ? ICONS.stop : app.installed ? ICONS.play : ICONS.install;
			playBtn.addEventListener('click', (e) => {
				e.stopPropagation();
				if (isAppRunning(app)) stopGame(app);
				else if (app.installed) launchGame(app);
				else installGame(app);
			});
			card.classList.toggle('is-running', running);
			card.dataset.appid = String(app.appid);

			bottomRow.appendChild(bottom);
			bottomRow.appendChild(playBtn);
			overlay.appendChild(bottomRow);
			const media = document.createElement('div');
			media.className = 'f2-card-media';
			media.appendChild(img);
			media.appendChild(overlay);
			card.appendChild(media);

			card.addEventListener('click', () => openGamePage(app));
			card.addEventListener('keydown', (e) => {
				if (e.key === 'Enter') openGamePage(app);
			});

			gridObserver.observe(card);
			frag.appendChild(card);
		}
		grid.appendChild(frag);
	}

	function syncHeroQueue() {
		const button = host?.querySelector('#f2-hero-queue');
		if (!button) return;
		const queued = !!currentSpotlight && upNextIds().includes(Number(currentSpotlight.appid));
		button.disabled = !currentSpotlight;
		button.textContent = queued ? '✓ Up Next' : '+ Up Next';
		button.setAttribute('aria-pressed', String(queued));
	}

	function renderUpNext() {
		if (!host || !document.body.contains(host)) return;
		const ids = upNextIds();
		const apps = new Map(getAllPlayableApps().map(app => [Number(app.appid), app]));
		const list = host.querySelector('#f2-upnext-list');
		host.querySelector('#f2-upnext-count').textContent = ids.length + ' / ' + QUEUE_LIMIT;
		host.querySelector('#f2-upnext-help').textContent = ids.length
			? 'Open a game from your shortlist, or remove it when you’re done.'
			: 'Queue games for later with Alt+Enter in Ctrl+K. Separate from dock pins.';
		list.replaceChildren();
		for (const id of ids) {
			const app = apps.get(id);
			const row = document.createElement('li');
			row.dataset.queueId = id;
			const open = document.createElement('button');
			open.type = 'button';
			open.className = 'f2-upnext-open';
			open.textContent = app?.display_name || 'Game #' + id;
			open.title = open.textContent;
			open.disabled = !app;
			open.addEventListener('click', () => { if (app) openGamePage(app); });
			const remove = document.createElement('button');
			remove.type = 'button';
			remove.className = 'f2-upnext-remove';
			remove.dataset.queueRemove = id;
			remove.setAttribute('aria-label', 'Remove ' + open.textContent + ' from Up Next');
			remove.textContent = '×';
			remove.addEventListener('click', () => {
				const index = upNextIds().indexOf(id);
				host.querySelector('#f2-upnext-feedback').textContent = toggleUpNext(id);
				const rest = list.querySelectorAll('[data-queue-remove]');
				(rest[Math.min(index, rest.length - 1)] || host.querySelector('#f2-hero-queue'))?.focus();
			});
			row.append(open, remove);
			list.append(row);
		}
		syncHeroQueue();
	}
	window.addEventListener(QUEUE_EVENT, renderUpNext);

	function refreshData() {
		const apps = getAllPlayableApps();
		if (!apps.length) return false;

		const sig = `${apps.length}:${apps[0]?.appid}:${apps.filter((a) => a.installed).length}`;
		allApps = apps;

		if (sig !== lastAppsSignature) {
			spotlightApps = [...apps]
				.sort((a, b) => (b.rt_last_time_played || 0) - (a.rt_last_time_played || 0))
				.slice(0, 5);

			renderHeaderAndKpis();
			renderSpotlightSwitcher();
			const spotlight = apps.find(app => app.appid === currentSpotlight?.appid) ?? spotlightApps[0];
			renderSpotlight(spotlight, 'Continue');
			renderTwoWeekPulse();
			renderGrid();
			renderUpNext();
			lastAppsSignature = sig;
		}
		return true;
	}

	let wantsHome = false;

	function preferNativeHome() {
		const root = document.documentElement;
		let choice;
		try { choice = localStorage.getItem('cinder_home_classic'); } catch (_) {}
		const classic = choice === '1' || (choice !== '0' &&
			getComputedStyle(root).getPropertyValue('--cinder-home-default').trim() === 'steam');
		root.classList.toggle('f2-home-classic', classic);
		return classic;
	}

	function syncStudioVisibility() {
		if (!wantsHome || !document.documentElement.classList.contains('cinder-shell-ready') || preferNativeHome()) {
			document.documentElement.classList.remove('f2-studio-active');
			return;
		}
		// Never mask Steam's Home with an unpopulated Cinder screen.
		const ready = ensureMounted() && refreshData();
		document.documentElement.classList.toggle('f2-studio-active', ready);
	}

	function onRoute(route) {
		wantsHome = route?.nav === 'home';
		syncStudioVisibility();
	}

	function syncRunningState() {
		if (!host || !mounted) return;
		const runningIds = getRunningAppIds();
		const runSig = [...runningIds].sort((a, b) => a - b).join(',');
		if (runSig === lastRunningSignature) return;
		lastRunningSignature = runSig;

		// If a game just started and current spotlight is still default, reflect live status
		if (currentSpotlight) {
			updateHeroActionButton(currentSpotlight);
			const metaPills = host.querySelectorAll('#f2-hero-meta .f2-hero-meta-pill');
			if (metaPills.length > 0) {
				const running = isAppRunning(currentSpotlight);
				metaPills[0].textContent = running
					? 'Running Now'
					: currentSpotlight.installed
						? 'Ready to Play'
						: 'Not Installed';
			}
		}

		// Sync grid cards without re-rendering images
		host.querySelectorAll('.f2-game-card').forEach((card) => {
			const app = card.__app;
			if (!app) return;
			const running = runningIds.has(Number(app.appid)) || isAppRunning(app);
			card.classList.toggle('is-running', running);
			const btn = card.querySelector('.f2-card-play');
			if (btn) {
				btn.classList.toggle('is-running', running);
				btn.classList.toggle('is-install', !running && !app.installed);
				btn.innerHTML = running ? ICONS.stop : app.installed ? ICONS.play : ICONS.install;
				btn.title = running
					? `Stop ${app.display_name}`
					: app.installed
						? `Play ${app.display_name}`
						: `Install ${app.display_name}`;
			}
			const dot = card.querySelector('.f2-card-ready-dot');
			if (dot) {
				dot.classList.toggle('is-running', running);
				dot.title = running ? 'Running' : 'Installed';
			}
			const txt = card.querySelector('.f2-card-hrs-txt');
			if (txt) {
				txt.textContent = running
					? 'Running'
					: app.minutes_playtime_forever
						? `${formatHours(app.minutes_playtime_forever)} · ${formatAgo(app.rt_last_time_played)}`
						: app.installed
							? 'Installed'
							: 'In Library';
			}
		});
	}

	// Self-healing monitor: handles cold-start async appStore loading, React re-mounts & live running state
	setInterval(() => {
		if (document.hidden || !wantsHome) return;
		if (preferNativeHome() || !document.documentElement.classList.contains('f2-studio-active') ||
			!mounted || !host || host.parentElement !== document.querySelector(DOM.homePage) || !lastAppsSignature) {
			syncStudioVisibility();
		} else {
			syncRunningState();
		}
	}, 700);

	function forceRefresh() {
		lastAppsSignature = '';
		lastRunningSignature = '';
		if (wantsHome && !preferNativeHome() && ensureMounted()) {
			refreshData();
			syncRunningState();
		}
	}

	return { onRoute, forceRefresh };
}
