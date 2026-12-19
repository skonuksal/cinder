import { DOM } from './steamDom.js';
/* ==========================================================================
   CINDER — STEAM INTERNAL API BRIDGE & MEDIA HELPERS
   ========================================================================== */

const CDN_BASE = 'https://shared.steamstatic.com/store_item_assets/steam/apps';
const SHORTCUT_APP_TYPE = 1073741824;

export function getShared() {
	try {
		if (window.opener && window.opener.appStore) return window.opener;
	} catch (_) {}
	try {
		if (window.appStore && window.SteamUIStore) return window;
	} catch (_) {}
	return window.opener || null;
}

export function isMainSteamWindow() {
	return !!(document.body && document.querySelector(DOM.root) &&
		document.querySelector(DOM.titlebar + ' ' + DOM.menuTrigger));
}

const uniq = (arr) => [...new Set(arr.filter(Boolean))];

function listFrom(o, fn, app) {
	try {
		const v = o.appStore?.[fn]?.(app);
		return Array.isArray(v) ? v : v ? [v] : [];
	} catch (_) {
		return [];
	}
}

function detailsArt(o, fn, key, app) {
	try {
		const list = o.appDetailsStore?.[fn]?.(app)?.[key];
		return Array.isArray(list) ? list.filter(Boolean) : [];
	} catch (_) {
		return [];
	}
}

export function heroUrls(app) {
	const o = getShared();
	if (!o || !app) return [];
	return uniq([
		...(app.rt_custom_image_mtime ? listFrom(o, 'GetCustomHeroImageURLs', app) : []),
		...detailsArt(o, 'GetHeroImages', 'rgHeroImages', app),
		`/assets/${app.appid}/library_hero.jpg`,
		`${CDN_BASE}/${app.appid}/library_hero.jpg`,
		`${CDN_BASE}/${app.appid}/header.jpg`,
	]);
}

export function logoUrls(app) {
	const o = getShared();
	if (!o || !app) return [];
	return uniq([
		...(app.rt_custom_image_mtime ? listFrom(o, 'GetCustomLogoImageURLs', app) : []),
		...detailsArt(o, 'GetLogoImages', 'rgLogoImages', app),
		`/assets/${app.appid}/logo.png`,
		`${CDN_BASE}/${app.appid}/logo.png`,
	]);
}

export function portraitUrls(app) {
	const o = getShared();
	if (!o || !app) return [];
	return uniq([
		...(app.rt_custom_image_mtime ? listFrom(o, 'GetCustomVerticalCapsuleURLs', app) : []),
		...listFrom(o, 'GetCachedVerticalCapsuleURL', app),
		...listFrom(o, 'GetVerticalCapsuleURLForApp', app),
		`${CDN_BASE}/${app.appid}/library_600x900.jpg`,
		`${CDN_BASE}/${app.appid}/header.jpg`,
	]);
}

export function iconUrls(app) {
	const o = getShared();
	if (!o || !app) return [];
	return uniq([
		...listFrom(o, 'GetIconURLForApp', app),
		...portraitUrls(app),
	]);
}

export function bgChain(el, urls, onDone) {
	if (!el || !urls.length) return;
	let i = 0;
	const probe = new Image();
	probe.crossOrigin = 'anonymous';
	probe.onload = () => {
		el.style.backgroundImage = `url("${probe.src}")`;
		if (onDone) onDone(probe);
	};
	probe.onerror = () => {
		if (i < urls.length) {
			probe.src = urls[i++];
		}
	};
	probe.onerror();
}

export function imgChain(img, urls, onFail) {
	if (!img) return;
	let i = 0;
	const next = () => {
		if (i >= urls.length) {
			img.onerror = null;
			if (onFail) onFail();
			return;
		}
		img.src = urls[i++];
	};
	img.onerror = next;
	next();
}

/** Alpha-check so opaque placeholder stubs don't render as boxy rectangles */
export function looksLikeLogo(img) {
	try {
		const c = document.createElement('canvas');
		c.width = 28;
		c.height = 18;
		const ctx = c.getContext('2d', { willReadFrequently: true });
		ctx.drawImage(img, 0, 0, 28, 18);
		const d = ctx.getImageData(0, 0, 28, 18).data;
		let clear = 0;
		const total = 28 * 18;
		for (let i = 3; i < d.length; i += 4) {
			if (d[i] < 40) clear++;
		}
		return clear / total > 0.12;
	} catch (_) {
		return true;
	}
}

/** Extract a tasteful muted ambient RGB from a loaded Image element */
export function extractAmbientRgb(img) {
	try {
		const c = document.createElement('canvas');
		c.width = 24;
		c.height = 14;
		const ctx = c.getContext('2d', { willReadFrequently: true });
		ctx.drawImage(img, 0, 0, 24, 14);
		const data = ctx.getImageData(0, 0, 24, 14).data;
		let r = 0, g = 0, b = 0, weight = 0;
		for (let i = 0; i < data.length; i += 4) {
			const pr = data[i], pg = data[i + 1], pb = data[i + 2];
			const max = Math.max(pr, pg, pb);
			const min = Math.min(pr, pg, pb);
			const sat = max === 0 ? 0 : (max - min) / max;
			const lum = (pr + pg + pb) / 3;
			if (lum < 28 || lum > 235) continue;
			const w = 0.25 + sat * 2.2;
			r += pr * w;
			g += pg * w;
			b += pb * w;
			weight += w;
		}
		if (weight < 1) return null;
		return `${Math.round(r / weight)}, ${Math.round(g / weight)}, ${Math.round(b / weight)}`;
	} catch (_) {
		return null;
	}
}

export function applyAmbientRgb(rgb) {
	if (rgb) {
		document.documentElement.style.setProperty('--f2-ambient-rgb', rgb);
	} else {
		document.documentElement.style.removeProperty('--f2-ambient-rgb');
	}
}

export function isPlayable(app) {
	return app && (app.app_type === 1 || app.app_type === SHORTCUT_APP_TYPE);
}

export function getAllPlayableApps() {
	const o = getShared();
	if (!o?.appStore?.allApps) return [];
	let isHidden = () => false;
	try {
		const fn = (id) => o.collectionStore.BIsHidden(id);
		fn(0);
		isHidden = fn;
	} catch (_) {}

	return o.appStore.allApps.filter(
		(a) => isPlayable(a) && a.visible_in_game_list !== false && !isHidden(a.appid),
	);
}

export function getAppById(appid) {
	const o = getShared();
	const id = Number(appid);
	if (!o?.appStore || !id) return null;
	try {
		return o.appStore.GetAppOverviewByAppID(id) || o.appStore.allApps.find((a) => a.appid === id) || null;
	} catch (_) {
		return null;
	}
}

export function getPersonaName() {
	const o = getShared();
	try {
		return o?.loginStore?.currentUser?.personaName || 'Player';
	} catch (_) {
		return 'Player';
	}
}

export function getGameId(app) {
	return String(app?.gameid || app?.m_gameid || app?.appid || '');
}

export function getRunningAppIds() {
	const o = getShared();
	const ids = new Set();
	if (!o) return ids;
	try {
		const mainId = Number(o.SteamUIStore?.MainRunningAppID || 0);
		if (mainId > 0) ids.add(mainId);
		const running = o.SteamUIStore?.RunningApps;
		if (Array.isArray(running)) {
			for (const r of running) {
				const id = Number(r?.appid || r || 0);
				if (id > 0) ids.add(id);
			}
		}
		const all = o.appStore?.allApps;
		if (Array.isArray(all)) {
			for (const a of all) {
				// EAppDisplayStatus: 4 = Running, 26 = Launching
				if (a && (a.display_status === 4 || a.display_status === 26)) {
					ids.add(Number(a.appid));
				}
			}
		}
	} catch (_) {}
	return ids;
}

export function isAppRunning(app) {
	if (!app) return false;
	const id = Number(app.appid);
	if (!id) return false;
	try {
		if (app.display_status === 4 || app.display_status === 26) return true;
		const o = getShared();
		if (Number(o?.SteamUIStore?.MainRunningAppID || 0) === id) return true;
		const running = o?.SteamUIStore?.RunningApps;
		if (Array.isArray(running) && running.some((r) => Number(r?.appid || r || 0) === id)) return true;
	} catch (_) {}
	return false;
}

export function launchGame(app) {
	const o = getShared();
	if (!o || !app) return;
	if (!app.installed) {
		installGame(app);
		return;
	}
	try {
		o.SteamClient.Apps.RunGame(getGameId(app), '', -1, 100);
	} catch (_) {
		try {
			o.SteamClient.URL.ExecuteSteamURL(`steam://rungameid/${app.appid}`);
		} catch (__) {}
	}
}

export function installGame(app) {
	const o = getShared();
	if (!o || !app) return;
	try {
		o.SteamClient.URL.ExecuteSteamURL(`steam://install/${app.appid}`);
	} catch (_) {
		openGamePage(app);
	}
}

export function stopGame(app) {
	const o = getShared();
	if (!o || !app) return;
	try {
		o.SteamClient.Apps.TerminateApp(getGameId(app), false);
	} catch (_) {
		openGamePage(app);
	}
}

export function openGamePage(app) {
	const o = getShared();
	if (!o || !app) return;
	try {
		o.SteamUIStore.Navigate(`/library/app/${app.appid}`);
	} catch (_) {
		try {
			o.SteamClient.URL.ExecuteSteamURL(`steam://nav/games/details/${app.appid}`);
		} catch (__) {}
	}
}

export function openStorePage(app) {
	const o = getShared();
	if (!o || !app) return;
	try {
		o.MainWindowBrowserManager.ShowURL(`https://store.steampowered.com/app/${app.appid}/`);
	} catch (_) {
		try {
			o.SteamClient.URL.ExecuteSteamURL(`steam://store/${app.appid}`);
		} catch (__) {}
	}
}

export function navigateLibrary(path) {
	const o = getShared();
	if (!o) return;
	try {
		o.SteamUIStore.Navigate(path);
	} catch (_) {}
}

export function navigateBrowser(url) {
	const o = getShared();
	if (!o || !url) return;
	try {
		o.MainWindowBrowserManager.ShowURL(url);
	} catch (_) {}
}

// This is the authenticated Steam Community feed, not the Friends & Chat window.
export const FRIEND_ACTIVITY_URL = 'https:\/\/steamcommunity.com/my/home';
export function openFriendActivity() { navigateBrowser(FRIEND_ACTIVITY_URL); }
const isFriendActivity = url => /^https:\/\/steamcommunity\.com\/(?:my|id\/[^/]+|profiles\/\d+)\/home(?:[/?#]|$)/i.test(url || '');

export function getSteamUrl(key, fallback) {
	const o = getShared();
	return o?.urlStore?.m_steamUrls?.[key]?.url || fallback;
}

export function getClientHistory() {
	const o = getShared();
	return o?.SteamUIStore?.WindowStore?.MainWindowInstance?.m_history || o?.tempNavStore?.m_history || null;
}

function getBrowserHistory() {
	const o = getShared();
	return o?.MainWindowBrowserManager?.m_history || null;
}

function isBrowserViewActive() {
	try {
		const route = getCurrentRoute();
		if (['store', 'community', 'market', 'news'].includes(route.nav)) return true;
		const host = document.querySelector(DOM.browser);
		if (host && window.getComputedStyle(host).display !== 'none') return true;
	} catch (_) {}
	return false;
}

export function getNavHistoryState() {
	try {
		const cHist = getClientHistory();
		const bHist = getBrowserHistory();
		const browser = getShared()?.MainWindowBrowserManager?.m_browser;
		const onBrowser = isBrowserViewActive();

		const clientCanBack = cHist ? (typeof cHist.canGo === 'function' ? cHist.canGo(-1) : (cHist.index || 0) > 0) : false;
		const clientCanFwd = cHist
			? typeof cHist.canGo === 'function'
				? cHist.canGo(1)
				: (cHist.index || 0) < ((cHist.length || 1) - 1)
			: false;

		const browserCanBack = !!(
			browser?.m_bCanGoBack ||
			(bHist && (typeof bHist.canGo === 'function' ? bHist.canGo(-1) : (bHist.index || 0) > 0))
		);
		const browserCanFwd = !!(
			browser?.m_bCanGoForward ||
			(bHist && (typeof bHist.canGo === 'function' ? bHist.canGo(1) : (bHist.index || 0) < ((bHist.length || 1) - 1)))
		);

		return {
			canBack: onBrowser ? (browserCanBack || clientCanBack) : clientCanBack,
			canForward: onBrowser ? (browserCanFwd || clientCanFwd) : clientCanFwd,
		};
	} catch (_) {
		return { canBack: true, canForward: true };
	}
}

export function goBack() {
	try {
		const cHist = getClientHistory();
		const bHist = getBrowserHistory();
		const browser = getShared()?.MainWindowBrowserManager?.m_browser;

		if (isBrowserViewActive()) {
			const bCanBack = !!(
				browser?.m_bCanGoBack ||
				(bHist && (typeof bHist.canGo === 'function' ? bHist.canGo(-1) : (bHist.index || 0) > 0))
			);
			if (bCanBack) {
				if (typeof browser?.GoBack === 'function') {
					browser.GoBack();
					return;
				}
				if (typeof bHist?.goBack === 'function') {
					bHist.goBack();
					return;
				}
			}
		}

		if (typeof cHist?.goBack === 'function') {
			cHist.goBack();
			return;
		}
		if (typeof bHist?.goBack === 'function') {
			bHist.goBack();
			return;
		}
		window.history.back();
	} catch (_) {}
}

export function goForward() {
	try {
		const cHist = getClientHistory();
		const bHist = getBrowserHistory();
		const browser = getShared()?.MainWindowBrowserManager?.m_browser;

		if (isBrowserViewActive()) {
			const bCanFwd = !!(
				browser?.m_bCanGoForward ||
				(bHist && (typeof bHist.canGo === 'function' ? bHist.canGo(1) : (bHist.index || 0) < ((bHist.length || 1) - 1)))
			);
			if (bCanFwd) {
				if (typeof browser?.GoForward === 'function') {
					browser.GoForward();
					return;
				}
				if (typeof bHist?.goForward === 'function') {
					bHist.goForward();
					return;
				}
			}
		}

		if (typeof cHist?.goForward === 'function') {
			cHist.goForward();
			return;
		}
		if (typeof bHist?.goForward === 'function') {
			bHist.goForward();
			return;
		}
		window.history.forward();
	} catch (_) {}
}

export function reloadCurrentView(onRefreshHome) {
	try {
		const route = getCurrentRoute();
		if (route.nav === 'home') {
			onRefreshHome?.();
			return;
		}
		if (isBrowserViewActive()) {
			getShared()?.MainWindowBrowserManager?.m_browser?.Reload?.();
			return;
		}
		// On Library sub-views, refresh Home cache & gently nudge current view
		onRefreshHome?.();
		const cHist = getClientHistory();
		const path = cHist?.location?.pathname;
		if (path && typeof getShared()?.SteamUIStore?.Navigate === 'function') {
			getShared().SteamUIStore.Navigate(path);
		}
	} catch (_) {}
}

export function openSteamProtocol(url) {
	const o = getShared();
	try {
		o?.SteamClient?.URL?.ExecuteSteamURL?.(url);
	} catch (_) {
		try {
			o?.open?.(url);
		} catch (__) {}
	}
}

/** Delegate to the native menu so Steam and Millennium actions stay intact. */
export function openNativeSteamMenu() {
	const trigger = document.querySelector(DOM.titlebar + ' ' + DOM.menuTrigger);
	if (!trigger) {
		document.documentElement.classList.remove('cinder-shell-ready');
		return;
	}
	trigger.click();
}

function isElementActuallyVisible(el) {
	if (!el) return false;
	const style = window.getComputedStyle(el);
	if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
	const rect = el.getBoundingClientRect();
	return rect.width > 10 && rect.height > 10;
}

export function getCurrentRoute() {
	const o = getShared();
	try {
		const loc = getClientHistory()?.location || o?.MainWindowBrowserManager?.m_history?.location;
		const fallback = window.location.pathname;
		const pathname = loc?.pathname || (/^\/(?:library|downloads|browser)(?:\/|$)/i.test(fallback) ? fallback : '');
		const strURL = loc?.state?.strURL || o?.MainWindowBrowserManager?.m_strURL || '';

		if (/^\/millennium/i.test(pathname)) {
			return { nav: 'millennium', label: 'Millennium', appid: null };
		}
		if (/^\/console/i.test(pathname)) {
			return { nav: 'console', label: 'Console', appid: null };
		}
		if (/^\/library\/home\/?$/i.test(pathname) || /^\/library\/?$/i.test(pathname)) {
			return { nav: 'home', label: 'Home', appid: null };
		}
		const appMatch = pathname.match(/^\/library\/app\/(\d+)/i);
		if (appMatch) {
			const appid = Number(appMatch[1]);
			const app = getAppById(appid);
			return { nav: 'library', label: app?.display_name || `Game #${appid}`, appid };
		}
		if (/^\/library\/collections/i.test(pathname)) {
			return { nav: 'collections', label: 'Collections', appid: null };
		}
		if (/^\/(?:library\/)?downloads/i.test(pathname)) {
			return { nav: 'downloads', label: 'Downloads', appid: null };
		}
		if (pathname.startsWith('/library')) {
			return { nav: 'library', label: 'Library', appid: null };
		}
		if (pathname.startsWith('/browser')) {
			if (/store\.steampowered\.com\/news/i.test(strURL)) return { nav: 'news', label: 'News', appid: null };
			if (/store\.steampowered\.com/i.test(strURL)) return { nav: 'store', label: 'Store', appid: null };
            if (isFriendActivity(strURL) || isFriendActivity(o?.MainWindowBrowserManager?.m_strURL)) {
                return { nav: 'activity', label: 'Friend Activity', appid: null };
            }
			if (/steamcommunity\.com\/market/i.test(strURL)) return { nav: 'market', label: 'Market', appid: null };
			if (/steamcommunity\.com/i.test(strURL)) return { nav: 'community', label: 'Community', appid: null };
			return { nav: 'store', label: 'Store', appid: null };
		}
		if (pathname && !/^(?:\/)?(?:index\.html)?$/.test(pathname)) {
			return { nav: 'other', label: 'CINDER', appid: null };
		}
	} catch (_) {}

	// DOM fallbacks only if router history is not ready yet
	if (isElementActuallyVisible(document.querySelector('.MillenniumDesktopSidebar'))) {
		return { nav: 'millennium', label: 'Millennium', appid: null };
	}
	if (isElementActuallyVisible(document.querySelector(DOM.gamePage))) {
		return { nav: 'library', label: 'Library', appid: null };
	}
	if (isElementActuallyVisible(document.querySelector(DOM.homePage))) {
		return { nav: 'home', label: 'Home', appid: null };
	}
	return { nav: 'other', label: 'CINDER', appid: null };
}

export function formatHours(minutes) {
	if (!minutes || minutes <= 0) return 'Unplayed';
	if (minutes < 60) return `${minutes}m`;
	const h = minutes / 60;
	return h >= 100 ? `${Math.round(h).toLocaleString()}h` : `${h.toFixed(1)}h`;
}

export function formatAgo(ts) {
	if (!ts) return 'Never played';
	const mins = Math.max(0, Math.round((Date.now() / 1000 - ts) / 60));
	if (mins < 2) return 'Just now';
	if (mins < 60) return `${mins}m ago`;
	if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
	const days = Math.round(mins / 1440);
	if (days === 1) return 'Yesterday';
	if (days < 45) return `${days}d ago`;
	if (days < 365) return `${Math.round(days / 30.44)}mo ago`;
	return `${Math.floor(days / 365.25)}y ago`;
}

export function formatBytes(bytes, decimals = 1) {
	if (!bytes || bytes <= 0) return '0 B';
	const k = 1024;
	const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
	const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
	return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

