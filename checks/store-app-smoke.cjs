/* Store app page & Augmented Steam WebKit regression checks. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');

const baseCss = `
	:root { --as-accent: #67c1f5; }
	body { margin: 0; font: 14px system-ui; }
	.btnv6_blue_hoverfade { padding: 1px; background: rgba(103, 193, 245, 0.2); color: #67c1f5; display: inline-block; }
	.btnv6_blue_hoverfade > span { display: block; padding: 0 15px; line-height: 30px; }
	.btn_green_steamui { padding: 1px; display: inline-block; }
	.btn_green_steamui > span { display: block; padding: 0 15px; line-height: 30px; background: linear-gradient(to right, #75b022, #588a1b); }
	#ignoreBtn { display: inline-flex; flex-direction: row; gap: 1px; }
	.queue_btn_menu { display: flex; }
	.queue_btn_menu > .queue_menu_arrow { display: flex; align-items: center; background: rgba(103, 193, 245, 0.2); color: #67c1f5; border-radius: 0 2px 2px 0; }
	.game_area_purchase_game_wrapper { position: relative; margin-bottom: 28px; }
	.game_area_purchase_game { position: relative; padding: 16px 16px 26px; background: linear-gradient(-60deg, rgba(226,244,255,0.3), rgba(84,107,115,0.3)); }
	.package_in_library_flag.in_family_library { position: absolute; top: -8px; left: 0; background: linear-gradient(to right, #47bfff, #1a44c2); color: #eee; font-size: 10px; }
	.game_purchase_discount_countdown { color: #7cb8e4; }
	.game_purchase_action { position: absolute; right: 16px; bottom: -17px; }
	.game_purchase_action_bg { display: inline-block; background: #000; padding: 2px; height: 32px; }
	.game_purchase_discount { display: inline-flex; position: relative; }
	.game_purchase_discount .discount_pct { height: 32px; line-height: 32px; padding: 0 6px; background: #4c6b22; color: #beee11; }
	.game_purchase_discount .discount_prices { display: inline-block; position: relative; height: 32px; background: #000; }
	.game_purchase_discount .discount_original_price { position: absolute; left: 76px; top: 2px; font-size: 11px; }
	.game_purchase_discount .discount_final_price { padding: 13px 6px 0 8px; font-size: 14px; color: #fff; }
	.regional.as-scoped { background: linear-gradient(120deg, #2c3c4a, #42515f); padding: 7px 8px; }
	.itad-pricing { background-color: rgba(0,0,0,0.2); padding: 5px 5px 5px 42px; }
	.itad-pricing .cut { color: #a4d007; }
	.itad-pricing .price { color: #acdbf5; }
	.rightcol.game_meta_data .block { background: rgba(0,0,0,0.5); padding: 16px; margin-bottom: 8px; }
	.rightcol.game_meta_data .block.heading { margin-bottom: 0; padding: 10px 18px; }
	.as-players li { color: var(--as-accent); }
	.as-extralink { display: flex; background: rgba(103, 193, 245, 0.2); color: #67c1f5; padding: 1px 16px; line-height: 30px; }
	.block a.linkbar { display: block; background: rgba(103, 193, 245, 0.1); color: #67c1f5; padding: 4px 8px; }
`;

const bodyHtml = `
<body class="v6 game_bg responsive_page">
	<div id="queueActionsCtn" class="queue_actions_ctn">
		<a id="wishlist-btn" class="btnv6_blue_hoverfade btn_medium" href="#wishlist"><span>Add to your wishlist</span></a>
		<div id="ignoreBtn" class="queue_control_button queue_btn_ignore">
			<div id="ignore-main" class="btnv6_blue_hoverfade btn_medium queue_btn_inactive"><span>Ignore</span></div>
			<div class="queue_btn_menu">
				<div id="ignore-arrow" class="queue_menu_arrow"><span>▾</span></div>
			</div>
		</div>
	</div>
	<div class="itad-pricing">
		<a href="#itad">Current best:</a>
		<span class="price">$10.08</span>
		<a href="#deal"><span class="cut">-30%</span> at Steam</a>
	</div>
	<div id="purchase-wrap" class="game_area_purchase_game_wrapper">
		<div id="family-flag" class="package_in_library_flag in_family_library">IN STEAM FAMILY LIBRARY</div>
		<div id="purchase-card" class="game_area_purchase_game as_regional_prices as_regional_always">
			<h2 class="title">Buy Sample Game</h2>
			<p id="promo-countdown" class="game_purchase_discount_countdown">SPECIAL PROMOTION! Offer ends 4 January</p>
			<div id="regional-box" class="regional always as-scoped">
				<div class="regprice">$24.49 <span class="converted">$24.49</span> <span class="perc higher">142.96%</span></div>
			</div>
			<div class="game_purchase_action">
				<div id="action-bg" class="game_purchase_action_bg">
					<div class="discount_block game_purchase_discount">
						<div id="disc-pct" class="discount_pct">-30%</div>
						<div class="discount_prices">
							<div id="disc-orig" class="discount_original_price">$14.40</div>
							<div id="disc-final" class="discount_final_price">$10.08 USD</div>
						</div>
					</div>
					<div class="btn_addtocart">
						<a id="add-cart" class="btn_green_steamui btn_medium" href="#cart"><span>Add to Cart</span></a>
					</div>
				</div>
			</div>
		</div>
	</div>
	<div class="rightcol game_meta_data">
		<div id="players-heading" class="block responsive_apppage_details_right heading">Current Players</div>
		<div id="players-body" class="block underlined_links as-players">
			<div id="players-content" class="block_content"><div class="block_content_inner"><ul><li id="players-count">13</li></ul></div></div>
		</div>
		<div class="block underlined_links">
			<div class="block_content"><div class="block_content_inner">
				<a id="as-steamdb" class="as-extralink steamdb_ico" href="#steamdb"><i></i>View on SteamDB</a>
			</div></div>
		</div>
		<div class="block responsive_apppage_details_left game_details underlined_links">
			<div class="block_content"><div class="block_content_inner">
				<div class="details_block"><a id="dev-link" href="#dev">Developer</a></div>
				<a id="native-linkbar" class="linkbar" href="#site">Visit the website</a>
			</div></div>
		</div>
	</div>
</body>`;

const server = http.createServer((req, res) => {
	const url = new URL(req.url, 'http://localhost');
	if (url.pathname === '/') {
		const themed = url.searchParams.get('mode') !== 'stock';
		return res.writeHead(200, { 'Content-Type': 'text/html' }).end(
			'<!doctype html><html><head><meta charset="utf-8"><title>Store App</title><style>' +
			baseCss + '</style>' + (themed ? '<link rel="stylesheet" href="/src/styles/cinder/webkit.css">' : '') +
			'</head>' + bodyHtml + '</html>'
		);
	}
	const file = path.resolve(root, '.' + url.pathname);
	if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
	res.writeHead(200, { 'Content-Type': file.endsWith('.css') ? 'text/css' : 'application/octet-stream' });
	fs.createReadStream(file).pipe(res);
});

async function main() {
	await new Promise(ok => server.listen(0, '127.0.0.1', ok));
	const base = 'http://127.0.0.1:' + server.address().port;
	const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
	try {
		const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
		const prop = (sel, p) => page.locator(sel).evaluate((e, k) => getComputedStyle(e)[k], p);

		await page.goto(base + '/?mode=stock');
		assert.equal(await prop('#ignore-arrow', 'backgroundColor'), 'rgba(103, 193, 245, 0.2)');
		assert.equal(await prop('#as-steamdb', 'backgroundColor'), 'rgba(103, 193, 245, 0.2)');

		await page.goto(base + '/');
		// Single-border pill buttons (no inner span border)
		assert.equal(await prop('#wishlist-btn', 'borderTopWidth'), '1px');
		assert.equal(await prop('#wishlist-btn > span', 'borderTopWidth'), '0px');
		assert.equal(await prop('#wishlist-btn > span', 'backgroundColor'), 'rgba(0, 0, 0, 0)');

		// Split Ignore dropdown arrow uses Cinder obsidian, never Steam blue
		assert.equal(await prop('#ignore-main', 'borderTopRightRadius'), '0px');
		assert.equal(await prop('#ignore-arrow', 'backgroundColor'), 'rgb(30, 30, 33)');
		assert.equal(await prop('#ignore-arrow', 'borderTopLeftRadius'), '0px');

		// Purchase wrapper has no duplicate border; inner purchase card is surface
		assert.equal(await prop('#purchase-wrap', 'borderTopWidth'), '0px');
		assert.equal(await prop('#purchase-wrap', 'backgroundColor'), 'rgba(0, 0, 0, 0)');
		assert.equal(await prop('#purchase-card', 'backgroundColor'), 'rgb(23, 23, 25)');

		// Family library flag & promo countdown use Cinder palette
		assert.equal(await prop('#family-flag', 'backgroundColor'), 'rgb(30, 30, 33)');
		assert.equal(await prop('#promo-countdown', 'color'), 'rgb(232, 93, 93)');

		// Discount original price never overlaps -30% badge or final price
		const [pctBox, origBox, finalBox] = await Promise.all(['#disc-pct', '#disc-orig', '#disc-final'].map(s => page.locator(s).boundingBox()));
		assert(origBox.x >= pctBox.x + pctBox.width - 1, 'original price overlaps discount pct');
		assert(origBox.y + origBox.height <= finalBox.y + 1, 'original price overlaps final price');

		// Sidebar block_content has no nested border; heading fuses cleanly with body
		assert.equal(await prop('#players-content', 'borderTopWidth'), '0px');
		assert.equal(await prop('#players-heading', 'borderBottomLeftRadius'), '0px');
		assert.equal(await prop('#players-body', 'borderTopLeftRadius'), '0px');

		// Augmented Steam integration: players accent, regional box, ITAD bar, external links, native linkbar
		assert.equal(await prop('#players-count', 'color'), 'rgb(232, 93, 93)');
		assert.equal(await prop('#regional-box', 'backgroundColor'), 'rgb(30, 30, 33)');
		assert.equal(await prop('.itad-pricing', 'backgroundColor'), 'rgb(23, 23, 25)');
		assert.equal(await prop('.itad-pricing .cut', 'color'), 'rgb(232, 93, 93)');
		assert.equal(await prop('#as-steamdb', 'backgroundColor'), 'rgb(30, 30, 33)');
		assert.equal(await prop('#native-linkbar', 'backgroundColor'), 'rgb(30, 30, 33)');
		// Developer inline link inside .game_details must NOT be styled as an external button
		assert.equal(await prop('#dev-link', 'backgroundColor'), 'rgba(0, 0, 0, 0)');

		console.log('PASS: store app page buttons, ignore split menu, purchase capsule, discount layout, sidebar cards, and Augmented Steam integration.');
	} finally { await browser.close(); server.close(); }
}
main().catch(err => { console.error(err); server.close(); process.exitCode = 1; });
