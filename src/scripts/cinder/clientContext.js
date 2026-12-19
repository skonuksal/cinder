/* Suppress the CEF fallback ("Forward", "Print") only on desktop app chrome.
   Keep app menus, selectable text, edit menus and actual browser pages native. */
const CHROME = '#f2-topbar, #f2-dock, #f2-studio-home, .vkanknXlxnc-, .oLRWSnXHl10-';
const EXEMPT = 'a[href], input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="menu"], .tWKaLgB0owM-, .DialogContent, .ModalDialogPopup, .AG1LMhd36Ls-';

export function installClientContextPolicy() {
	window.addEventListener('contextmenu', event => {
		const el = event.target instanceof Element ? event.target : null;
		if (!document.documentElement.classList.contains('cinder-shell-ready') ||
			event.defaultPrevented || event.shiftKey || !el?.closest(CHROME) || el.closest(EXEMPT) ||
			window.getSelection()?.toString().trim()) return;
		// Window bubble: React / Cinder context decorators have already run.
		// Do not stop propagation or replace native app actions.
		event.preventDefault();
	});
}
