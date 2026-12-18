/* ==========================================================================
   CINDER — CLIENT BOOTSTRAP
   ========================================================================== */

import { isMainSteamWindow } from './src/scripts/cinder/steamApi.js';
import { initSpatialShell } from './src/scripts/cinder/spatialShell.js';
import { initCommandPalette } from './src/scripts/cinder/commandPalette.js';
import { initStudioHome } from './src/scripts/cinder/studioHome.js';

function bootCinder() {
	if (window.__cinderBooted) return;
	if (!isMainSteamWindow()) return;
	window.__cinderBooted = true;

	console.log('[Cinder] Initializing interface...');

	const home = initStudioHome();
	let shellApi = null;

	const palette = initCommandPalette({
		onOpenPinManager: () => shellApi?.openPinManager?.(),
	});

	shellApi = initSpatialShell({
		onOpenCommandPalette: () => palette.toggle(),
		onRouteChange: (route) => home.onRoute(route),
		onRefreshHome: () => home.forceRefresh(),
	});
}

if (document.body) {
	bootCinder();
} else {
	document.addEventListener('DOMContentLoaded', bootCinder, { once: true });
}

setTimeout(bootCinder, 600);
setTimeout(bootCinder, 1800);
