/* The friend menu uses Valve's desktop ContextMenu classes, not BasicContextMenu.
   No Valve files are included. Optionally exercise downloaded CSS via STEAM_UI_ZIP. */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const { Patches } = JSON.parse(fs.readFileSync(path.join(root, 'skin.json')));
const routes = Patches.filter(p => p.TargetCss && new RegExp(p.MatchRegexString).test('Menu')).map(p => p.TargetCss);
assert(routes.includes('src/styles/cinder/friend-menu.css'), 'the real Valve popup title Menu must load the CSS');
const stock = process.env.STEAM_UI_ZIP ? ['chunk~258181182a2.css', 'chunk~5ad53110ba.css'].map(f =>
	execFileSync('unzip', ['-p', process.env.STEAM_UI_ZIP, 'steamui/css/' + f], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })).join('\n') : '';
const base = `
	body {margin:0;font:14px system-ui}
	html.client_chat_frame body.ContextMenuPopupBody:has(.ready) {background:white}
	.JFSzUCtMXFw- {display:inline-block; background:#3d4450}
	.n2n5yuvfD-s- {display:flex; flex-direction:column}
	._76JQCA2LSJ0- {display:flex;align-items:center;color:#9ca4a7;padding:4px 6px;border-top:1px solid #50575e}
	._76JQCA2LSJ0-._14S4-KzfcFY- .zYoYvSs-1ps- {flex:1 0 auto}
	.NAZVjigYLJU- {flex:none}
	.contextMenuSectionContent {display:flex;flex-direction:column}
`;
const row = (text, id='', more='') => '<div class="_76JQCA2LSJ0- contextMenuItem ' + more +
	'" id="' + id + '" tabindex="0" onclick="window.lastAction=this.id" onkeydown="if(event.key===\'Enter\')this.click()">' + text + '</div>';
const sub = (label) => '<div tabindex="0" class="_76JQCA2LSJ0- contextMenuItem _14S4-KzfcFY-" aria-expanded="false" id="' + label.toLowerCase() +
	'" onmouseenter="this.classList.add(\'_1Zkw8Hwe0PE-\');this.setAttribute(\'aria-expanded\',\'true\');window.opened=this.id" ' +
	'onmouseleave="this.classList.remove(\'_1Zkw8Hwe0PE-\');this.setAttribute(\'aria-expanded\',\'false\')">' +
	'<div class="zYoYvSs-1ps-">'+label+'</div><div class="NAZVjigYLJU-"><svg class="SVGIcon_DownArrowContextMenu" width="14" height="14"><path d="M1 1h12L7 10z"/></svg></div></div>';
const markup = (translated) => '<div id="native" class="JFSzUCtMXFw- vBujnFG7jC4- visible ready"><div class="n2n5yuvfD-s- friendsContextMenu">' +
	row('Send Message','send') + row('Start Voice Chat','voice') + '<div class="_1PjdoSdI-Ds-" role="separator" id="separator"></div>' +
	row('View Profile','profile') + row(translated ? 'Gemeinsame Spiele suchen, die du mit diesem Freund zusammen spielen kannst' : 'Find Games to Play Together','find') +
	sub('Trading') + sub('Manage') + '<div class="_76JQCA2LSJ0- contextMenuItem contextMenuGameTitle contextMenuUnselectable disabled" id="game-title"><div class="contextMenuGameTitleBlurCropContainer"><div class="contextMenuGameItem"><div class="contextMenuGameName">Path of Exile 2</div></div></div></div>' +
	'<div class="contextMenuSectionContent">' + row('Launch Game','launch','contextMenuGameOptions contextMenuPlayButton') +
	row('Watch Game','watch','contextMenuGameOptions') + row('View Game Store Page','store','contextMenuGameOptions') +
	row('View Community Hub','hub','contextMenuGameOptions') + '</div></div></div>' +
	'<div id="unrelated" style="left:360px;top:0" class="JFSzUCtMXFw- vBujnFG7jC4- visible ready"><div class="n2n5yuvfD-s-">' + row('Unrelated', 'unrelated-action') + '</div></div>';
const server = http.createServer((req, res) => {
	const url = new URL(req.url, 'http://127.0.0.1');
	if (url.pathname === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(
		'<!doctype html><html class="_75X6HzwBhoc- client_chat_frame"><head><meta charset="utf-8"><title>Menu</title><link rel="icon" href="data:,"><style>' + base + '</style><style>' + stock + '</style>' +
		routes.filter(css => css !== 'src/styles/cinder/friend-menu.css' || !url.searchParams.has('stock')).map(css => '<link rel="stylesheet" href="/' + css + '">').join('') +
		'</head><body class="ContextMenuPopupBody">' + markup(url.searchParams.has('translated')) + '</body></html>');
	const file = path.resolve(root, '.' + url.pathname);
	if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
	res.writeHead(200, { 'Content-Type': 'text/css' });
	fs.createReadStream(file).pipe(res);
});
async function main() {
	await new Promise(ok => server.listen(0, '127.0.0.1', ok));
	const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
	try {
		const page = await browser.newPage({ viewport: { width: 545, height: 560 } });
		const baseUrl = 'http://127.0.0.1:' + server.address().port;
		const prop = (id, name) => page.locator('#' + id).evaluate((e, k) => getComputedStyle(e)[k], name);
		await page.goto(baseUrl + '/?stock');
		assert.notEqual(await prop('native', 'backgroundColor'), 'rgb(23, 23, 25)');
		const unrelatedPadding = await prop('unrelated-action', 'paddingInlineStart');
		for (const mode of ['', '?translated']) {
			await page.mouse.move(520, 530);
			await page.goto(baseUrl + '/' + mode);
			assert.equal(await prop('native', 'backgroundColor'), 'rgb(23, 23, 25)');
			assert.equal(await prop('send', 'paddingInlineStart'), '10px');
			assert.equal(await prop('send', 'borderTopWidth'), '0px');
			assert.equal(await prop('profile', 'borderTopWidth'), '0px');
			assert.equal(await prop('separator', 'height'), '1px');
			assert.equal(await prop('unrelated-action', 'paddingInlineStart'), unrelatedPadding, 'not a generic menu restyler');
			const bounds = (id) => page.locator('#' + id).boundingBox();
			const outer = await bounds('native');
			const find = await bounds('find');
			const send = await bounds('send');
			assert(find.x >= outer.x + 5 && find.x + find.width <= outer.x + outer.width - 4 && find.height >= 30);
			assert(find.height >= send.height && find.y >= send.y + send.height);
			assert(await page.locator('#find').evaluate(e => e.scrollWidth <= e.clientWidth));
			const caret = await page.locator('#trading .NAZVjigYLJU-').boundingBox();
			const trading = await bounds('trading');
			assert(caret.x > trading.x + trading.width / 2 && caret.x + caret.width <= trading.x + trading.width - 8);
			await page.locator('#trading').hover();
			assert.equal(await page.evaluate(() => window.opened), 'trading');
			assert.equal(await prop('trading', 'backgroundColor'), 'rgba(232, 93, 93, 0.14)');
			await page.mouse.move(520, 530);
			await page.locator('#trading').evaluate(e => e.focus());
			await page.keyboard.press('Tab');
			assert.equal(await prop('manage', 'outlineStyle'), 'solid');
			assert.equal(await prop('game-title', 'backgroundColor'), 'rgb(30, 30, 33)');
			await page.locator('#game-title').hover();
			assert.equal(await prop('game-title', 'backgroundColor'), 'rgb(30, 30, 33)');
			await page.locator('#watch').click();
			assert.equal(await page.evaluate(() => window.lastAction), 'watch');
			await page.locator('#launch').focus();
			await page.keyboard.press('Enter');
			assert.equal(await page.evaluate(() => window.lastAction), 'launch');
		}
		console.log('PASS: friends popup title, row geometry, long translated label, divider/game section, active submenu/caret, keyboard focus and activation, pointer click, unrelated menu isolation.');
	} finally { await browser.close(); server.close(); }
}
main().catch(e => { console.error(e); server.close(); process.exitCode = 1; });
