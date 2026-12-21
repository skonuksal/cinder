/* Regression check: in-game Steam Overlay composited popups (fullscreen OverlayTimeline
   and pinned transparent panels) must keep a transparent backdrop, while unpinned overlay
   panels and desktop ModalDialogPopup dialogs receive Cinder obsidian surfaces. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..'), skin = require('../skin.json');

const stock =
	'.a924d-UhvAk-{background:radial-gradient(155.42% 100% at 0 0,#23262e 0 0%,#0e141b 100%)}' +
	'.a924d-UhvAk-.OverlayTimeline,.a924d-UhvAk-.rfZwTCnSRyg-.GameNotes{background:0 0}';

const paths = (title, cls) =>
	skin.Patches.filter((p) => [title, cls].some((s) => s && new RegExp(p.MatchRegexString).test(s)))
		.map((p) => p.TargetCss)
		.filter(Boolean);

const modalCss = [...new Set(paths('', '.ModalDialogPopup'))];
assert(modalCss.includes('src/styles/cinder/client-base.css'));
assert(modalCss.includes('src/styles/cinder/modals.css'));

const pages = {
	timeline: {
		htmlClass: 'fullheight ModalDialogPopup',
		bodyClass: 'fullheight ModalDialogBody _68Ebf3RFJvI-',
		body: '<div class="a924d-UhvAk- OverlayTimeline"><div class="DialogContent">Timeline</div></div>',
		css: modalCss,
	},
	pinned: {
		htmlClass: 'fullheight ModalDialogPopup',
		bodyClass: 'fullheight ModalDialogBody _68Ebf3RFJvI-',
		body: '<div class="a924d-UhvAk- rfZwTCnSRyg- GameNotes"><div class="DialogContent">Notes</div></div>',
		css: modalCss,
	},
	overview: {
		htmlClass: 'fullheight ModalDialogPopup',
		bodyClass: 'fullheight ModalDialogBody _68Ebf3RFJvI-',
		body: '<div class="a924d-UhvAk- GameOverview"><div class="DialogContent">Overview</div></div>',
		css: modalCss,
	},
	desktop: {
		htmlClass: 'fullheight ModalDialogPopup',
		bodyClass: 'fullheight ModalDialogBody',
		body: '<div class="DialogContent">Properties</div>',
		css: modalCss,
	},
};

const server = http.createServer((req, res) => {
	const u = new URL(req.url, 'http://localhost');
	if (u.pathname === '/') {
		const spec = pages[u.searchParams.get('mode') || 'timeline'];
		res.setHeader('Content-Type', 'text/html');
		return res.end(
			'<!doctype html><html class="' + spec.htmlClass + '"><head><meta charset="utf-8"><style>' +
			stock + '</style>' +
			spec.css.map((p) => '<link rel="stylesheet" href="/' + p + '">').join('') +
			'</head><body class="' + spec.bodyClass + '">' + spec.body + '</body></html>',
		);
	}
	const f = path.resolve(root, '.' + u.pathname);
	if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
	res.setHeader('Content-Type', 'text/css');
	res.end(fs.readFileSync(f));
});

(async () => {
	await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
	const home = 'http://127.0.0.1:' + server.address().port;
	const browser = await chromium.launch({
		executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium',
		args: ['--no-sandbox', '--disable-dev-shm-usage'],
	});
	try {
		const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
		await page.route('**/*', (r) => (r.request().url().startsWith(home) ? r.continue() : r.abort()));
		const bg = (sel) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);

		await page.goto(home + '/?mode=timeline');
		assert.equal(await bg('html'), 'rgba(0, 0, 0, 0)');
		assert.equal(await bg('body'), 'rgba(0, 0, 0, 0)');
		assert.equal(await bg('.OverlayTimeline'), 'rgba(0, 0, 0, 0)');
		assert.equal(await bg('.DialogContent'), 'rgba(0, 0, 0, 0)');

		await page.goto(home + '/?mode=pinned');
		assert.equal(await bg('body'), 'rgba(0, 0, 0, 0)');
		assert.equal(await bg('.GameNotes'), 'rgba(0, 0, 0, 0)');
		assert.equal(await bg('.DialogContent'), 'rgba(0, 0, 0, 0)');

		await page.goto(home + '/?mode=overview');
		assert.equal(await bg('body'), 'rgba(0, 0, 0, 0)');
		assert.equal(await bg('.GameOverview'), 'rgb(17, 17, 18)');

		await page.goto(home + '/?mode=desktop');
		assert.equal(await bg('body'), 'rgb(17, 17, 18)');
		assert.equal(await bg('.DialogContent'), 'rgb(17, 17, 18)');

		await page.close();
		console.log('PASS: OverlayTimeline and pinned overlay popups stay transparent; unpinned overlay and desktop modals stay obsidian.');
	} finally {
		await browser.close();
	}
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => server.close());
