import { installClientContextPolicy } from './src/scripts/cinder/clientContext.js';
import { DOM } from './src/scripts/cinder/steamDom.js';
/* Cinder client entry. Keep Steam's native navigation until the custom shell exists. */
import { getCurrentRoute, isMainSteamWindow } from './src/scripts/cinder/steamApi.js';
import { initSpatialShell } from './src/scripts/cinder/spatialShell.js';
import { initCommandPalette } from './src/scripts/cinder/commandPalette.js';
import { initStudioHome } from './src/scripts/cinder/studioHome.js';

const root = document.documentElement;

// Copy recognized settings once. Leave legacy keys intact for rollback.
function migratePreferences() {
	try {
		if (localStorage.getItem('cinder_preferences_v1')) return;
		const valid = {
			dock_mode: ['left', 'bottom'],
			drawer_collapsed: ['0', '1'],
			zen_mode: ['0', '1'],
			home_classic: ['0', '1'],
			startup_page: ['home', 'store', 'lastgame', 'collections', 'downloads', 'community'],
		};
		for (const [key, values] of Object.entries(valid)) {
			const old = localStorage.getItem('f2_' + key);
			if (values.includes(old) && localStorage.getItem('cinder_' + key) === null) {
				localStorage.setItem('cinder_' + key, old);
			}
		}
		localStorage.setItem('cinder_preferences_v1', '1');
	} catch (_) { /* Storage may be unavailable in this window. */ }
}

function bootCinder() {
	if (window.__cinderBooted) return true;
	if (!document.body || !isMainSteamWindow() || !document.querySelector(DOM.root) ||
		!document.querySelector(DOM.menuTrigger)) return false;
	window.__cinderBooted = true;
	try {
		migratePreferences();
		const home = initStudioHome();
		let shell;
		const palette = initCommandPalette({
			onOpenPinManager: () => shell?.openPinManager?.(),
		});
		shell = initSpatialShell({
			onOpenCommandPalette: () => palette.toggle(),
			onRouteChange: route => home.onRoute(route),
			onRefreshHome: () => home.forceRefresh(),
		});
		if (document.getElementById('f2-topbar') && document.getElementById('f2-dock')) {
			installClientContextPolicy();
			root.classList.add('cinder-shell-ready');
			home.onRoute(getCurrentRoute());
			// Emergency keyboard-only recovery. No settings or Steam state are changed.
			document.addEventListener('keydown', event => {
				if (!event.ctrlKey || !event.altKey || !event.shiftKey || event.code !== 'KeyC' || event.repeat) return;
				event.preventDefault();
				event.stopPropagation();
				palette.close();
				shell.closePinManager();
				shell.closeDockEditor();
				const active = root.classList.toggle('cinder-shell-ready');
				root.classList.toggle('cinder-native-mode', !active);
				home.onRoute(getCurrentRoute());
			}, true);
		}
	} catch (error) {
		root.classList.remove('cinder-shell-ready', 'f2-studio-active', 'f2-zen', 'f2-drawer-collapsed', 'f2-dock-bottom');
		console.error('[Cinder] Shell unavailable; native Steam navigation retained.', error);
	}
	return true;
}

if (!bootCinder()) {
	const watcher = new MutationObserver(() => {
		if (bootCinder()) watcher.disconnect();
	});
	watcher.observe(root, { childList: true, subtree: true });
	setTimeout(() => watcher.disconnect(), 30000);
}
