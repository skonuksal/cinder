/* Browser regression checks. Fixtures model documented/current Valve DOM; no Valve bundle is included. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');

const baseCss = `body{margin:0;background:#111112;color:#eee;font:14px system-ui}
.sVA9AvgOey4-{height:100vh;display:flex;flex-direction:column}
.oLRWSnXHl10-{display:flex;position:relative;height:32px}
.vhl-71y9Fbg-{margin-left:auto;margin-right:100px;min-width:138px}
._4YWFTMJvaL0-{width:100px;flex-shrink:0}
.AvYYV-KXj-0-{height:32px}.XE0-5ReyAJc-{display:flex;flex:1;min-height:0;flex-direction:column}
.HlxcAb-IEBU-{display:flex;flex:1;min-height:0}.vkanknXlxnc-{display:flex;flex:1;min-width:0}
.uht8-6ZJUF0-{width:150px}.O6-bj2KvXcU-{width:4px}
.vkanknXlxnc- > ._4jbG0oe2QO4-{flex:1;background:#314154;align-self:stretch}
.DzHIT5Uwdts-{height:35px}.AG1LMhd36Ls-{height:130px}
.YdiQsZuXg2E-{width:min(350px,95vw);margin:12px;background:#3d4450;display:flex;flex-direction:column;padding:0!important}
._7kRaAK4EOMc-.odv3qL0jKrQ-{padding:12px 16px;min-height:35px;text-align:start}
._7kRaAK4EOMc-.odv3qL0jKrQ-:hover{background:#dcdedf;color:#191a1c}
.W3k-lO8dAVk-.odv3qL0jKrQ-{background:#67707b;height:1px;margin:4px 8px}
.e7kJUePEtDg-{margin:14px;max-width:100%;padding:9px;background:#111112}
.uSPWpZWGB-M-{background:#434953;padding:0 10px 0 8px}
.kz0P-9LLVOU-{background:#434953;display:flex;justify-content:space-between}
.MSV4QYG7EVg-{display:flex;align-items:center;gap:6px}
.MSV4QYG7EVg- button{padding:8px 13px;min-height:36px}
`;
const head = (title, entries='') => '<!doctype html><html><head><meta charset="utf-8"><title>'+title+'</title><link rel="icon" href="data:,"><style>'+baseCss+'</style>'+entries+'</head>';
const desktop = '<div class="sVA9AvgOey4-"><div class="d6lC1DgobB8-"><div class="oLRWSnXHl10-"><div class="VDQJuFEEWG0- wea-05Lcymo-"><div class="S6nGVtyaaOo- ytSNyYnMij4-" onclick="window.menuClicks++"><span class="Z66xkr0wN6Q-">Steam</span></div><div class="S6nGVtyaaOo- ytSNyYnMij4-">View</div></div><button class="vhl-71y9Fbg-" onclick="window.nativeClicks++">Notifications</button><button class="_4YWFTMJvaL0-">Window controls</button></div><nav class="AvYYV-KXj-0-">Native nav</nav></div><div class="XE0-5ReyAJc-"><div class="HlxcAb-IEBU- Bxv-rzq11qA-"><div class="vkanknXlxnc-"><div class="uht8-6ZJUF0-">Game list</div><div class="O6-bj2KvXcU- _5MjQ6JiK-t4-"></div><div class="_4jbG0oe2QO4-"><div class="td8i5i5b0Hw-">Native Steam shelves</div></div></div></div><div class="AG1LMhd36Ls-" style="display:none"><div class="_2qaCGzBcyVI-">Store address</div></div></div><div class="DzHIT5Uwdts-">Native footer bar</div></div>';
// App view fixture follows Valve's desktop/lib titlebar wrapper order.
const appChrome = desktop
	.replace('<button class="vhl-71y9Fbg-" onclick="window.nativeClicks++">Notifications</button><button class="_4YWFTMJvaL0-">Window controls</button>', '<div class="ssydBOE1yxE-"></div><div class="vhl-71y9Fbg- lTKivHuJlDM-"><button class="_3pKfin8hHyw- iXPABsq5Qww-" id="support-alert">Support alert</button><button class="_3pKfin8hHyw- g6Q-3IUe2mE- NDV3d-VNTxA-" id="steam-news">Announcements</button><div class="_56LqNWkTRfo-"><button class="_3pKfin8hHyw- NrXJnE7n0oc- EsVz4cR6b1w-" id="notify" onclick="window.nativeClicks++">Bell</button></div><button id="account" class="VqBHOVNze5M- online" onclick="window.accountClicks=(window.accountClicks||0)+1">Sample Account<span class="_36OzmTZ5Kwo-">Balance</span></button><button class="_-7-qiduVay0-" id="big-picture">Big Picture</button></div><div class="_4YWFTMJvaL0-"><button class="title-area-icon" id="minimize" onclick="window.minimizeClicks=(window.minimizeClicks||0)+1">—</button></div>')
	.replace('<div class="vkanknXlxnc-">','<div class="_1vRnipgcEJM-"></div><div class="vkanknXlxnc-">')
	.replace('<div class="uht8-6ZJUF0-">Game list</div>','<div class="uht8-6ZJUF0-"><div class="jsz9DAW75D8-"><div class="OMX-rn-oGME-"><button class="B9s47JCLQwQ-">Home</button></div><button class="_7U251swWt7s- RQcpt2-HN6o-" id="ready-filter" onclick="this.classList.toggle(\'RQcpt2-HN6o-\')">Ready to play</button><div class="jMO7czlJARs-"><div class="S-tynbigxQA-"><input aria-label="Game search" class="DialogTextInputBase"></div></div></div></div>')
	.replace('<div class="_4jbG0oe2QO4-"><div class="td8i5i5b0Hw-">Native Steam shelves</div></div>', '<div class="OnJ8dHEJeWk-"><div class="Ts7QPz3pNsA-"><div class="e7kJUePEtDg-"><div id="fixture-hero">Game artwork</div></div></div></div>');
const appCss = `
.lTKivHuJlDM-{display:flex;align-items:center;gap:8px;margin-right:4px}
.oLRWSnXHl10- .ssydBOE1yxE-{flex:1 0 auto}
.oLRWSnXHl10- .vhl-71y9Fbg-{flex:none;margin-left:0;margin-right:4px}
.HlxcAb-IEBU-:has(>._1vRnipgcEJM-){flex-direction:column}
.HlxcAb-IEBU- > ._1vRnipgcEJM-{height:12px;background:#171d25}
.oLRWSnXHl10- button{font:inherit;border:0;color:#aaa;background:#26262a}
.g6Q-3IUe2mE-.NDV3d-VNTxA-{background:#1999ff}
.NrXJnE7n0oc-.EsVz4cR6b1w-{background:#5c7e10}
.VqBHOVNze5M-.online{color:#4cb4ff;background:#2d333c}
.OnJ8dHEJeWk-{display:flex;flex:1;min-width:0}
.OnJ8dHEJeWk- .Ts7QPz3pNsA-{flex:1;min-width:0}
.OnJ8dHEJeWk- .e7kJUePEtDg-{margin:0;padding:0}
#fixture-hero{height:180px;background:linear-gradient(105deg,#161616,#b7c9d4);padding:25px}
.uht8-6ZJUF0-{min-width:256px;display:flex}
.jsz9DAW75D8-{width:100%}.jMO7czlJARs- .S-tynbigxQA- .DialogTextInputBase{background:#1d2026;box-shadow:inset 1px 2px 4px #101018;border:1px solid #32353a}
`;
const pane = '<section class="e7kJUePEtDg-"><div class="uSPWpZWGB-M-"><div class="m0C0ZqW2lAg-"><div class="kz0P-9LLVOU- nuwEvaeHuNM-"><div class="PrqLE6C-l2Y-"><strong class="PdQnvZuz-so-">266 saat oynadınız</strong><div class="kbUgrLXElZY-">Bu oyunu diğer oyunculara tavsiye eder misiniz?</div></div><div class="MSV4QYG7EVg-"><button class="EyKhYMC02pU-" onclick="window.reviewAction=1">Evet</button><button class="EyKhYMC02pU-">Hayır</button><button class="O64vJx8zoz0-">Belki Daha Sonra</button></div></div></div></div><div id="unrelated" style="background:#434953">Unrelated Steam section</div></section>';
const menu = '<div class="eb4wYo7KjI4-"><div class="S6nGVtyaaOo-"><div class="YdiQsZuXg2E-" role="menu"><div tabindex="0" role="menuitem" class="_7kRaAK4EOMc- odv3qL0jKrQ-" onclick="window.menuAction=1">Change Account…</div><div class="W3k-lO8dAVk- odv3qL0jKrQ-" role="separator"></div><div tabindex="0" role="menuitem" class="_7kRaAK4EOMc- odv3qL0jKrQ-">Settings</div></div></div></div>';
const css = target => '<link rel="stylesheet" href="/'+target+'">';
const entry = css('libraryroot.custom.css');
const web = css('src/styles/cinder/webkit.css');
const noTheme = m => m === 'review-stock' || m === 'menu-stock';
function fixture(mode) {
	if (mode.startsWith('review')) return head('Steam',noTheme(mode)?'':entry)+'<body class="DesktopUI">'+pane+'</body></html>';
	if (mode.startsWith('menu')) return head('Steam Root Menu',noTheme(mode)?'':css('src/styles/cinder/client-base.css')+css('src/styles/cinder/modals.css')+css('src/styles/cinder/menus.css'))+'<body class="-HhHG-lwjG4- DesktopUI">'+menu+'</body></html>';
	if (mode.startsWith('web')) return head('Store',web+(mode==='web-clean'?css('src/styles/cinder/options/store-clean.css'):''))+'<body id="CommunityTemplate"><header id="global_header">Store navigation</header><main>Store content</main><footer id="footer">Legal and support links</footer></body></html>';
	if (mode==='friends') return head('Friends List',css('src/styles/variables.css')+css('src/styles/cinder/client-base.css')+css('src/styles/cinder/friends.css')+css('src/styles/cinder/modals.css'))+'<body class="friendsui-container"><div class="friendListHeaderContainer">Friends</div><div class="friendlistListContainer">Online friend</div></body></html>';
	const app = mode.startsWith('app');
	return head('Steam',(app?'<style>'+appCss+'</style>':'')+(mode==='app-stock'?'':entry)+(mode==='app-wallet'?css('src/styles/cinder/options/wallet-blur.css'):'')+(mode==='calm'?css('src/styles/cinder/options/always-calm.css'):'')+(mode==='nav-hidden'?css('src/styles/cinder/options/gamelist-hidden.css'):''))+'<body class="-HhHG-lwjG4- DesktopUI">'+
		(mode==='delayed'?'<nav class="AvYYV-KXj-0-" id="fallback">Native nav</nav>':app?appChrome:desktop)+`
		<script>
		window.menuClicks=0;window.nativeClicks=0;window.webviewEvents=[];
		const historyMock={location:{pathname:${JSON.stringify(app?'/library/app/42':'/library/home')}},listen(){}};
		const apps=Array.from({length:7},(_,i)=>({appid:42+i,app_type:1,display_name:i?'Pinned Game '+i:'Obsidian Test Game',installed:true,rt_last_time_played:1000000-i,minutes_playtime_forever:200}));
		window.appStore={allApps:apps,GetAppOverviewByAppID(id){return apps.find(a=>a.appid===id)}};
		window.SteamClient={Downloads:{RegisterForDownloadOverview(fn){window.mockDownload=fn}}};
		window.SteamUIStore={WindowStore:{MainWindowInstance:{}},Navigate(p){historyMock.location.pathname=p}};
		window.tempNavStore={m_history:historyMock};
		window.MainWindowBrowserManager={ShowURL(url){historyMock.location.pathname='/browser';historyMock.location.state={strURL:url}},m_browser:{SetVisible(v){window.webviewEvents.push(v)}}};
		window.gotoMock=(where)=>{historyMock.location.pathname=where; if(where==='/browser') {historyMock.location.state={strURL:'https://store.steampowered.com/'}; document.querySelector('.AG1LMhd36Ls-').style.display='block';document.querySelector('.HlxcAb-IEBU-').style.display='none';}};
		window.addSteamMarkup=()=>{document.getElementById('fallback')?.remove();document.body.insertAdjacentHTML('afterbegin',${JSON.stringify(desktop)});};
		</script>`+((mode==='nojs'||mode==='app-stock')?'':'<script type="module" src="/libraryroot.custom.js"></script>')+'</body></html>';
}
const mime={'.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
	const url=new URL(req.url,'http://localhost');
	if(url.pathname==='/') return res.writeHead(200,{'Content-Type':'text/html'}).end(fixture(url.searchParams.get('mode')||'desktop'));
	const file=path.resolve(root,'.'+url.pathname);
	if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return res.writeHead(404).end();
	res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});

(async()=>{
    await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
    const base='http://127.0.0.1:'+server.address().port;
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
    try {
        const page=await browser.newPage({viewport:{width:1190,height:780}});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.route('**/*',rt=>rt.request().url().startsWith(base)?rt.continue():rt.abort());
        async function go(mode) {
            await page.goto(base+'/?mode='+mode);
            if (mode!=='nojs') await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
        }
        await go('nojs');
        assert.equal(await page.locator('.uht8-6ZJUF0-').isVisible(),true);
        await page.evaluate(() => {
            localStorage.setItem('f2_drawer_collapsed', '1');
            localStorage.setItem('f2_palette', 'keep');
            localStorage.setItem('f2_dock_mode', 'bottom');
            localStorage.setItem('cinder_dock_mode', 'left');
        });
        await go('nav-hidden');
        assert.deepEqual(await page.evaluate(() => [
            localStorage.getItem('cinder_drawer_collapsed'), localStorage.getItem('f2_palette'),
            localStorage.getItem('cinder_dock_mode'), localStorage.getItem('f2_drawer_collapsed')
        ]), ['1', 'keep', 'left', '1']);
        const drawer=page.locator('.uht8-6ZJUF0-');
        const button=page.locator('#f2-drawer-btn');
        assert.equal(await drawer.isVisible(),false);
        assert.equal(await button.getAttribute('aria-label'),'Show game list');
        await button.click();
        assert.equal(await drawer.isVisible(),true);
        assert.equal(await button.getAttribute('aria-controls'),'cinder-native-game-list');
        assert.equal(await button.getAttribute('aria-expanded'),'true');
        await go('nav-hidden');
        assert.equal(await drawer.isVisible(),true);
        await go('app');
        await page.keyboard.press('Control+b');
        assert.equal(await drawer.isVisible(),false);
        await button.click();
        assert.equal(await drawer.isVisible(),true);
        await page.evaluate(()=>window.gotoMock('/browser'));
        await page.locator('#f2-dock-edit').click();
        await page.waitForSelector('#f2-dock-editor[open]');
        assert.deepEqual(await page.evaluate(()=>window.webviewEvents),[false]);
        await page.keyboard.press('Control+b');
        assert.equal(await page.evaluate(()=>localStorage.getItem('cinder_drawer_collapsed')),'0');
        const item=act=>page.locator('#f2-dock-editor [data-tab=store][data-action='+act+']');
        await item('up').click();
        assert.deepEqual(await page.locator('#f2-dock [data-nav]').evaluateAll(nodes=>nodes.map(n=>n.dataset.nav).slice(0,3)),['home','store','collections']);
        await item('visible').uncheck();
        assert.equal(await page.locator('#f2-dock [data-nav=store]').isVisible(),false);
        assert.equal(await page.locator('#f2-dock-editor [data-tab=home][data-action=visible]').isDisabled(),true);
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>window.webviewEvents.at(-1)===true);
        assert.equal(await page.locator('#f2-dock-editor').evaluate(el=>el.open),false);
        await go('app');
        assert.equal(await page.locator('#f2-dock [data-nav=store]').isVisible(),false);
        const iconSvg = nav => page.locator('[data-nav='+nav+'] svg').evaluate(el=>el.innerHTML);
        assert.notEqual(await iconSvg('activity'),await iconSvg('friends'));
        assert.notEqual(await iconSvg('activity'),await iconSvg('news'));
        await page.locator('#f2-dock [data-nav=activity]').click();
        await page.waitForFunction(()=>window.tempNavStore.m_history.location.state?.strURL==='https://steamcommunity.com/my/home');
        await page.waitForFunction(()=>document.querySelector('[data-nav=activity]').getAttribute('aria-current')==='page');
        await page.keyboard.press('Control+k');
        await page.locator('#f2-cmdk-input').fill('Edit Dock Tabs');
        await page.keyboard.press('Enter');
        await page.waitForSelector('#f2-dock-editor[open]');
        await page.locator('#f2-dock-editor [data-action=reset]').click();
        await page.getByRole('button',{name:'Done',exact:true}).click();
        assert.equal(await page.locator('#f2-dock [data-nav=store]').isVisible(),true);
        await page.evaluate(()=>window.gotoMock('/browser'));
        await page.locator('#f2-dock-edit').click();
        await page.waitForSelector('#f2-dock-editor[open]');
        await page.keyboard.press('Control+Alt+Shift+c');
        assert.equal(await page.locator('#f2-dock-editor').evaluate(e=>e.open),false);
        assert(await page.locator('.AvYYV-KXj-0-').isVisible());
        await page.waitForFunction(()=>window.webviewEvents.at(-1)===true);
        // The drawer remains an icon-only, centered target at all sizes.
        for (const scale of [1, 1.25, 1.5]) {
            const visual = await browser.newPage({viewport:{width:1440,height:780},deviceScaleFactor:scale});
            await visual.route('**/*',rt=>rt.request().url().startsWith(base)?rt.continue():rt.abort());
            await visual.goto(base+'/?mode=app');
            await visual.waitForSelector('html.cinder-shell-ready',{state:'attached'});
            const control=visual.locator('#f2-drawer-btn');
            for (const width of [1440,640]) {
                await visual.setViewportSize({width,height:780});
                for (const label of ['Hide game list','Show game list']) {
                    assert.equal(await control.getAttribute('aria-label'),label);
                    assert.match(await control.getAttribute('title'),/Ctrl\+B/);
                    assert.equal((await control.textContent()).trim(),'');
                    const [outer,glyph] = await Promise.all([control,control.locator('svg')].map(x=>x.boundingBox()));
                    assert(Math.abs((glyph.x+glyph.width/2)-(outer.x+outer.width/2))<=1);
                    assert(Math.abs((glyph.y+glyph.height/2)-(outer.y+outer.height/2))<=1);
                    await control.click();
                }
            }
            await visual.close();
        }
        assert.deepEqual(errors,[]);
        console.log('PASS: native fallback, drawer default and override, keyboard, tab customization persistence/reset, Friend Activity routing, command palette, Escape and native webview restore');
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
