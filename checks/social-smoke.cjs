/* Social regressions through skin.json patch routing; fixture uses current Valve DOM hooks, not Valve's code.
   Optional: STEAM_UI_ZIP=/path/to/client-ui.zip adds stock compiled CSS to the fixture using local unzip. */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'skin.json'), 'utf8'));
const stockFiles = ['chunk~5ad53110ba.css', 'chunk~3a19a61cd4.css'];
const stock = process.env.STEAM_UI_ZIP ? stockFiles.map(file => execFileSync('unzip', [
	'-p', process.env.STEAM_UI_ZIP, 'steamui/css/' + file,
], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })).join('\n') : '';
const base = `
	body { margin: 0; font: 14px system-ui; }
	.utQL2z8t8js- { width: 300px; color: white; background: #25282e; }
	.xplDJzQRG2A- { background: #3d4450; border-radius: 2px; outline: none; }
	.rnSSdvjnnIY- { background: #23262e; }
	.rnSSdvjnnIY-._78CF9aUvUeY- { background: #323640; }
	.pgLfQtIqMKk-:hover { background: #3d4450; }
	.CKeTo7GUttw-.vkipGY2XbEk- { background: #3a3e46; }
	.pvP8JT4e7EA- { display: flex; background: #1b1c20; }
	.kzKCSSWaRZ4- { background: #2c3036; border-radius: 0; }
	.FriendChatTimeStamp { color: #555; }
	.chatWindow { min-height: 160px; }
	.popup_chat_frame { min-height: 300px; }
`;
const notification = `<body class="-HhHG-lwjG4- DesktopUI"><div class="eb4wYo7KjI4-">
	<section class="utQL2z8t8js-" aria-label="Notifications">
	<div class="JX7h-dItcEs-"><div class="-fXlVm2q6Sk-">Bildirimler</div>
	<button class="xplDJzQRG2A-" onclick="window.opened='all'">Tümünü gör</button></div>
	<div class="pAjxqLDkSFs- bNKlvzuXRfc-"><div role="button" tabindex="0" class="nvOZwARKtWQ-" id="summary">2 davet</div>
	<div class="NxN9YQCsfLA-">
	<div class="pgLfQtIqMKk-" id="wrapper"><div class="TGHZjszXouA-" tabindex="0" role="button" id="unread" onclick="window.opened='invite'" onkeydown="if(event.key==='Enter')this.click()"><div class="rnSSdvjnnIY- _78CF9aUvUeY-"><div class="_5TOP1rhjK9g-"><span class="uxNRiRH0W-8-">Oyun daveti</span><span class="ts49d7c2wyQ-">10 dakika önce</span></div></div></div></div>
	<div class="pgLfQtIqMKk-"><a class="TGHZjszXouA-" href="#read-receipt" id="read"><div class="rnSSdvjnnIY-"><span class="uxNRiRH0W-8-">Okunan bildirim</span></div></a></div>
	</div></div></section>
	<div id="outside" class="nvOZwARKtWQ-" style="background:#3d4450">Unrelated</div>
	</div></body>`;
const chat = `<body class="fullheight"><div class="popup_chat_frame fullheight focused">
	<div class="titleBarContainer ChatTabs"><div class="chatTabSetContainer inclient"><div class="chatTabList"><div class="_3FQwjlIgi7w-">
	<div class="CKeTo7GUttw- no-drag vkipGY2XbEk-" tabindex="0" role="tab" aria-selected="true" id="active-tab"><div class="IIEeOQ9-j-A-"><span>Chat</span><button id="chat-close" class="f4-Y24cYh0c-" onclick="window.closedChat=true">×</button></div></div>
	<div class="CKeTo7GUttw- no-drag" tabindex="0" role="tab" id="other-tab">Another chat</div>
	</div></div></div></div>
	<div class="chatDialogs"><div class="chatWindow SingleUserChat">
	<div class="chatHeader">Chat header</div>
	<div class="chatHistoryScroll"><div class="ChatMessageBlock SingletonMsg LastMessageBlock"><div class="ChatSpeaker"><time class="FriendChatTimeStamp online">21:00</time></div><p>Message</p></div></div>
	<div class="chatEntry"><form class="pvP8JT4e7EA-" onsubmit="event.preventDefault();window.sent=this.querySelector('textarea').value">
	<textarea class="FcUxYTJ41iw-" aria-label="Message" oninput="const b=document.getElementById('send');b.disabled=!this.value;b.classList.toggle('_4X5-n9MaD8g-',!this.value)"></textarea>
	<button id="send" class="kzKCSSWaRZ4- _4X5-n9MaD8g-" type="submit" disabled>Send</button>
	</form><div class="-OdMBhmRPrM- compactableHeight"><div class="CVH0kQ-5qJ4-">
	<button id="emoticon" class="kzKCSSWaRZ4- _1zsmA-mI3cU-" onclick="window.attachment='emoticon'">Emoticon</button>
	<button id="embed" class="kzKCSSWaRZ4- KRQYA30hbUE-" onclick="window.attachment='embed'">Embed</button>
	</div></div></div>
	</div></div></div></body>`;
const href = f => '<link rel="stylesheet" href="/' + f + '">';
const select = (title, selectors) => manifest.Patches.filter(p => p.TargetCss && (
	p.MatchRegexString === '.*' ||
	selectors.has(p.MatchRegexString) ||
	(!/^[.#\[]/.test(p.MatchRegexString) && new RegExp(p.MatchRegexString).test(title))
)).map(p => p.TargetCss);
const server = http.createServer((req, res) => {
	const url = new URL(req.url, 'http://localhost');
	if (url.pathname === '/fixture') {
		const isChat = url.searchParams.get('surface') === 'chat';
		const title = isChat ? 'Cinder test contact' : 'Notifications Menu';
		const mode = url.searchParams.get('mode');
		const routes = mode === 'entry' ? ['libraryroot.custom.css'] : mode === 'stock' ? [] : select(title, isChat ? new Set(['.friendsui-container']) : new Set());
		const html = isChat ? (mode === 'controller' ? ' class="friendsui-container client_chat_frame GamepadMode"' : ' class="friendsui-container client_chat_frame ChatPopup"') : ' class="sLdtmSh8EWA-"';
		return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!DOCTYPE html><html' + html + '><head><meta charset="utf-8"><title>' + title + '</title><link rel="icon" href="data:,"><style>' + base + '</style><style>' + stock + '</style>' + routes.map(href).join('') + '</head>' + (isChat ? chat : notification) + '</html>');
	}
	const file = path.resolve(root, '.' + url.pathname);
	if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
	res.writeHead(200, { 'Content-Type': file.endsWith('.css') ? 'text/css' : 'application/octet-stream' });
	fs.createReadStream(file).pipe(res);
});
async function main() {
	assert(select('Notifications Menu', new Set()).includes('src/styles/cinder/notifications.css'), 'native notifications title routes stylesheet');
	assert(select('Cinder test contact', new Set(['.friendsui-container'])).includes('src/styles/cinder/friends.css'), 'native chat class routes stylesheet');
	await new Promise(ok => server.listen(0, '127.0.0.1', ok));
	const baseUrl = 'http://127.0.0.1:' + server.address().port;
	const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
	try {
		const page = await browser.newPage({ viewport: { width: 440, height: 430 } });
		const visit = async (surface, mode = 'patched') => {
			await page.mouse.move(439, 429);
			await page.goto(baseUrl + '/fixture?surface=' + surface + '&mode=' + mode);
		};
		const prop = (selector, property) => page.locator(selector).evaluate((e, name) => getComputedStyle(e)[name], property);
		const bg = (selector) => prop(selector, 'backgroundColor');
		const eventuallyBg = (selector, background) => page.waitForFunction(
			([query, expected]) => getComputedStyle(document.querySelector(query)).backgroundColor === expected,
			[selector, background], { timeout: 1500 });
		const pixel = async (selector, [x, y]) => {
			// Isolate the card background from platform-specific text rasterization.
			const png = await page.locator(selector).screenshot({
				animations: 'disabled', style: '#unread span { visibility: hidden !important; }'
			});
			return page.evaluate(async ({ data, x, y }) => {
				const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
				const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
				const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
				return Array.from(ctx.getImageData(x, y, 1, 1).data).slice(0, 3);
			}, { data: png.toString('base64'), x, y });
		};
		await visit('notifications', 'stock');
		assert.notEqual(await bg('.xplDJzQRG2A-'), 'rgb(30, 30, 33)');
		assert.equal(await bg('#unread .rnSSdvjnnIY-'), 'rgb(50, 54, 64)');
		for (const mode of ['patched', 'entry']) {
			await visit('notifications', mode);
			assert.equal(await bg('.utQL2z8t8js-'), 'rgb(23, 23, 25)');
			assert.equal(await bg('.xplDJzQRG2A-'), 'rgb(30, 30, 33)');
			assert.equal(await bg('#read .rnSSdvjnnIY-'), 'rgb(30, 30, 33)');
			assert.equal(await bg('#unread .rnSSdvjnnIY-'), 'rgb(38, 38, 42)');
			assert.match(await prop('#unread .rnSSdvjnnIY-', 'boxShadow'), /rgb\(232, 93, 93\)/);
			assert.equal(await bg('#outside'), 'rgb(61, 68, 80)');
			await page.keyboard.press('Tab');
			assert.equal(await prop('.xplDJzQRG2A-', 'outlineStyle'), 'solid');
			await page.keyboard.press('Enter');
			assert.equal(await page.evaluate(() => window.opened), 'all');
			await page.locator('#unread').hover();
			assert.equal(await bg('#wrapper'), 'rgba(0, 0, 0, 0)');
			assert.equal(await bg('#unread .rnSSdvjnnIY-'), 'rgb(46, 46, 51)');
			assert.deepEqual(await pixel('#unread .rnSSdvjnnIY-', [10, 8]), [46, 46, 51]);
			await page.locator('#read').click();
			assert(page.url().endsWith('#read-receipt'));
			await page.locator('#unread').click();
			assert.equal(await page.evaluate(() => window.opened), 'invite');
		}
		await visit('chat', 'stock');
		assert.equal(await bg('#active-tab'), 'rgb(58, 62, 70)');
		await visit('chat');
		assert.equal(await bg('#active-tab'), 'rgb(30, 30, 33)');
		assert.equal(await prop('#active-tab', 'borderTopLeftRadius'), '10px');
		assert.equal(await bg('#other-tab'), 'rgb(23, 23, 25)');
		assert.match(await prop('#active-tab', 'boxShadow'), /rgb\(232, 93, 93\)/);
		assert.equal(await prop('.FriendChatTimeStamp', 'color'), 'rgb(161, 161, 170)');
		assert.equal(await bg('#send'), 'rgb(23, 23, 25)');
		assert.equal(await bg('#embed'), 'rgb(30, 30, 33)');
		assert.equal(await prop('#embed', 'borderTopLeftRadius'), '6px');
		assert.equal(await page.locator('#send').isDisabled(), true);
		await page.keyboard.press('Tab');
		assert.equal(await prop('#active-tab', 'outlineStyle'), 'solid');
		await page.getByRole('textbox', { name: 'Message' }).fill('Test message');
		assert.match(await prop('.pvP8JT4e7EA-', 'boxShadow'), /rgba\(232, 93, 93, 0.36\)/);
		assert.equal(await page.locator('#send').isDisabled(), false);
		await eventuallyBg('#send', 'rgb(140, 52, 52)');
		await page.locator('#send').click();
		assert.equal(await page.evaluate(() => window.sent), 'Test message');
		await page.locator('#embed').click();
		assert.equal(await page.evaluate(() => window.attachment), 'embed');
		await page.locator('#chat-close').click();
		assert.equal(await page.evaluate(() => window.closedChat), true);
		await visit('chat', 'controller');
		assert.notEqual(await bg('#active-tab'), 'rgb(30, 30, 33)');
		console.log('PASS: native notification title/main entry, stock contrast/hover pixels, focused actions, notification link, native chat patch, sends/actions, timestamps, controller isolation.');
	} finally { await browser.close(); server.close(); }
}
main().catch(error => { console.error(error); server.close(); process.exitCode = 1; });
