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
	.replace('<div class="_4jbG0oe2QO4-"><div class="td8i5i5b0Hw-">Native Steam shelves</div></div>', '<div class="OnJ8dHEJeWk-"><div class="Ts7QPz3pNsA-"><div class="e7kJUePEtDg-"><div id="fixture-hero">Game artwork</div><div class="Qk5VHyLKkwI-"><div class="PbWfCuawz0Q-"></div></div><div class="nXL8r1X8zLo-"><button id="play-game" onclick="window.didPlay=1">Play</button></div><div class="dK5e9X-GnA8-"><div class="vUFJxjNDCIM-"><a id="game-link" href="#community">Community Hub</a></div></div><div class="HXrEg6CEJKI-"><span id="selectable-text">Selectable review text</span></div></div></div></div>');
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
.nXL8r1X8zLo-, .HXrEg6CEJKI-, .dK5e9X-GnA8- {background:#24282f}
.PbWfCuawz0Q-{height:6px;background:linear-gradient(#272c35,#333d45)}
.HXrEg6CEJKI-{min-height:36px}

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
	if (mode.startsWith('web')) return head('Store',web+(mode==='web-clean'?css('src/styles/cinder/options/store-clean.css'):''))+'<body id="CommunityTemplate"><header id="global_header">Store navigation</header><div class="broadcast_embed_top_ctn_trgt">Broadcast</div><main>Store content</main><footer id="footer">Legal and support links</footer></body></html>';
	if (mode==='friends') return head('Friends List',css('src/styles/variables.css')+css('src/styles/cinder/client-base.css')+css('src/styles/cinder/friends.css')+css('src/styles/cinder/modals.css'))+'<body class="friendsui-container"><div class="friendListHeaderContainer">Friends</div><div class="friendlistListContainer">Online friend</div></body></html>';
	const app = mode.startsWith('app'), downloads=mode==='downloads';
	return head('Steam',(app?'<style>'+appCss+'</style>':'')+(mode==='app-stock'?'':entry)+(mode==='app-wallet'?css('src/styles/cinder/options/wallet-blur.css'):'')+(mode==='calm'?css('src/styles/cinder/options/always-calm.css'):'')+(mode==='classic'?css('src/styles/cinder/options/home-classic.css'):''))+'<body class="-HhHG-lwjG4- DesktopUI">'+
		(mode==='delayed'?'<nav class="AvYYV-KXj-0-" id="fallback">Native nav</nav>':app?appChrome:downloads?desktop.replace(/<div class="vkanknXlxnc-">.*?<div class="AG1LMhd36Ls-"/, '<div class="kBw3oxuz7a0-" style="background:#23262e"><div class="JrWOCrOivs0- siWAbdBaY88-"><button class="_7857uPIMnqs- DialogButton" id="resume-download" onclick="window.resumeAction=1">Resume</button></div><div class="PIL45o0G4NE- bOxxUptzSrE- MnuiyCnSeUc-" role="list">Downloads queue</div></div></div><div class="AG1LMhd36Ls-"'):desktop)+`
		<script>
		window.menuClicks=0;window.nativeClicks=0;window.webviewEvents=[];
		const historyMock={location:{pathname:${JSON.stringify(app?'/library/app/42':downloads?'/downloads':'/library/home')}},listen(){}};
		const apps=Array.from({length:7},(_,i)=>({appid:42+i,app_type:1,display_name:i?'Pinned Game '+i:'Obsidian Test Game',installed:true,rt_last_time_played:1000000-i,minutes_playtime_forever:200}));
		window.appStore={allApps:apps,GetAppOverviewByAppID(id){return apps.find(a=>a.appid===id)}};
		window.SteamClient={Downloads:{RegisterForDownloadOverview(fn){window.mockDownload=fn}}};
		window.SteamUIStore={WindowStore:{MainWindowInstance:{}},Navigate(p){historyMock.location.pathname=p}};
		if ('fixture-life'===${JSON.stringify(mode)}) {
			const nativeHome=()=>'<div class="_4jbG0oe2QO4-"><div class="td8i5i5b0Hw-">Native Steam shelves</div></div>';
			const renderRoute=p=>{
				historyMock.location.pathname=p;
				const current=document.querySelector('.vkanknXlxnc- > :is(._4jbG0oe2QO4-, .OnJ8dHEJeWk-)');
				current.outerHTML=p==='/library/home'?nativeHome():'<div class="OnJ8dHEJeWk-"><div class="e7kJUePEtDg-">Game Details fixture</div></div>';
			};
			window.SteamUIStore.Navigate=renderRoute;
			window.renderRoute=renderRoute;
		}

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
async function rgba(page, selector, xy) {
	const png=await page.locator(selector).screenshot({ animations:'disabled' });
	return page.evaluate(async ({data,xy})=>{
		const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
		const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
		const cx=c.getContext('2d');cx.drawImage(img,0,0);
		return xy.map(([x,y])=>Array.from(cx.getImageData(x<0?c.width+x:x,y<0?c.height+y:y,1,1).data).slice(0,3));
	},{data:png.toString('base64'),xy});
}
function darkNeutral([r,g,b]) {return r<50 && g<50 && b<50 && Math.abs(b-r)<12;}
(async()=>{
	await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
	const base='http://127.0.0.1:'+server.address().port;
	const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
	try {
		const page=await browser.newPage({viewport:{width:1440,height:900}});
		page.setDefaultTimeout(6000);
		const errors=[], missing=[], done=[];
		page.on('pageerror',err=>errors.push(err.message));
		page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('/assets/'))missing.push(r.url());});
		await page.route('**/*',rt=>rt.request().url().startsWith(base)?rt.continue():rt.abort());
		const visit=mode=>page.goto(base+'/?mode='+mode);

		const corners=[[2,3],[-3,3],[2,-4],[-3,-4]];
		await visit('review-stock');
		assert.deepEqual((await rgba(page,'.uSPWpZWGB-M-',[[2,3]]))[0],[67,73,83]);
		for(const w of [1440,900,640,420]){
			await page.setViewportSize({width:w,height:630});await visit('review');
			assert((await rgba(page,'.uSPWpZWGB-M-',corners)).every(darkNeutral),'review corner bleed '+w);
			const banner=await page.locator('.kz0P-9LLVOU-').boundingBox();
			for(const b of await page.locator('.MSV4QYG7EVg- button').all()){
				const q=await b.boundingBox();
				assert(q.x>=banner.x&&q.x+q.width<=banner.x+banner.width+1,'review action overflow '+w);
			}
			await page.getByRole('button',{name:'Evet'}).click();
			assert.equal(await page.evaluate(()=>window.reviewAction),1);
			assert.equal(await page.locator('#unrelated').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(67, 73, 83)');
			done.push('review '+w);
		}
		await visit('menu-stock');
		assert.deepEqual((await rgba(page,'.YdiQsZuXg2E-',[[4,4]]))[0],[61,68,80]);
		await visit('menu');
		assert((await rgba(page,'.YdiQsZuXg2E-',[[15,5],[15,23],[-15,23]])).every(darkNeutral),'menu slate leak');
		await page.getByRole('menuitem',{name:'Change Account…'}).hover();
		assert(await page.getByRole('menuitem',{name:'Change Account…'}).evaluate(e=>getComputedStyle(e).backgroundColor.startsWith('rgba(232, 93, 93')));
		await page.getByRole('menuitem',{name:'Change Account…'}).click();
		assert.equal(await page.evaluate(()=>window.menuAction),1);
		done.push('Steam Root Menu popup + pixels');

		await page.setViewportSize({width:1440,height:750});
		await visit('app-stock');
		assert(await page.locator('._1vRnipgcEJM-').isVisible());
		assert.equal(await page.locator('#steam-news').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(25, 153, 255)');
		await visit('app');
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		const appRegression = async p => {
			assert(!(await p.locator('._1vRnipgcEJM-').isVisible()));
			assert(!(await p.locator('#steam-news').isVisible()));
			assert(!(await p.locator('#big-picture').isVisible()));
			assert.equal(await p.locator('.HXrEg6CEJKI-').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(17, 17, 18)');
			assert.equal(await p.locator('.dK5e9X-GnA8-').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(17, 17, 18)');
			assert.match(await p.locator('.PbWfCuawz0Q-').evaluate(e=>getComputedStyle(e).backgroundImage),/rgb\(17, 17, 18\)/);
			assert(await p.locator('#support-alert').isVisible());
			assert(await p.locator('#fixture-hero').isVisible());
			assert.equal(await p.locator('#f2-studio-home').count(),0);
			const [drawer, gap, art] = await Promise.all(['.uht8-6ZJUF0-','.O6-bj2KvXcU-','.OnJ8dHEJeWk-'].map(s=>p.locator(s).boundingBox()));
			assert(gap.width>=8 && art.x-drawer.x-drawer.width>=8 && Math.abs(drawer.y-art.y)<=1);
			assert.equal(await p.locator('#account').evaluate(el=>getComputedStyle(el).color),'rgb(244, 244, 246)');
			assert.equal(await p.getByRole('textbox',{name:'Game search',exact:true}).evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
		};
		await appRegression(page);
		if (process.env.CINDER_APP_SCREENSHOT) await page.screenshot({path:process.env.CINDER_APP_SCREENSHOT});
		await page.locator('#account').click();
		await page.locator('#notify').click();
		await page.locator('#minimize').click();
		assert.deepEqual(await page.evaluate(()=>[window.accountClicks,window.nativeClicks,window.minimizeClicks]),[1,1,1]);
		await page.locator('#ready-filter').click();
		assert(!(await page.locator('#ready-filter').evaluate(e=>e.classList.contains('RQcpt2-HN6o-'))));
		await page.getByRole('textbox',{name:'Game search',exact:true}).fill('Path of Exile');
		assert.equal(await page.getByRole('textbox',{name:'Game search',exact:true}).inputValue(),'Path of Exile');
		const context = await page.evaluate(()=>{
			const test = (target, details={}) => !target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,...details}));
			const q = s=>document.querySelector(s);
			const hits = [test(q('#fixture-hero')),test(q('#fixture-hero'),{shiftKey:true}),test(q('#game-link')),test(q('.DialogTextInputBase')),test(q('._2qaCGzBcyVI-'))];
			const sel=window.getSelection();
			sel.selectAllChildren(q('#selectable-text'));
			hits.push(test(q('#selectable-text')));
			sel.removeAllRanges();
			q('#play-game').addEventListener('contextmenu',e=>{window.nativeContextRan=true;e.preventDefault();});
			hits.push(test(q('#play-game')),window.nativeContextRan);
			return hits;
		});
		assert.deepEqual(context,[true,false,false,false,false,false,true,true]);
		await page.locator('#play-game').click();
		assert.equal(await page.evaluate(()=>window.didPlay),1);
		done.push('game canvas, right-click fallback, real handlers, selection, edit and link menus');
		await page.getByRole('textbox',{name:'Game search',exact:true}).blur();
		await page.keyboard.press('Control+b');
		assert(!(await page.locator('.uht8-6ZJUF0-').isVisible()));
		await page.keyboard.press('Control+b');
		assert(await page.locator('.uht8-6ZJUF0-').isVisible());
		await page.keyboard.press('Control+Alt+Shift+c');
		assert(await page.locator('._1vRnipgcEJM-').isVisible());
		assert(await page.locator('#steam-news').isVisible());
		done.push('Windows game view: floating drawer, no slate rail, interactive utilities and native fallback');
		await visit('app-wallet');
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		assert.equal(await page.locator('._36OzmTZ5Kwo-').evaluate(e=>getComputedStyle(e).filter),'blur(5px)');
		await page.locator('#account').focus();
		assert.equal(await page.locator('._36OzmTZ5Kwo-').evaluate(e=>getComputedStyle(e).filter),'none');
		done.push('opt-in wallet privacy with keyboard reveal');
		await visit('downloads');
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		assert.equal(await page.locator('.kBw3oxuz7a0-').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(17, 17, 18)');
		assert.equal(await page.locator('.PIL45o0G4NE-').evaluate(e=>getComputedStyle(e).borderTopColor),'rgb(232, 93, 93)');
		await page.locator('#resume-download').click();
		assert.equal(await page.evaluate(()=>window.resumeAction),1);
		done.push('native Downloads route: canvas, queue drag style, functional action');
		await visit('web');
		assert(await page.locator('#global_header').isVisible());assert(await page.locator('#footer').isVisible());
		assert(await page.locator('.broadcast_embed_top_ctn_trgt').isVisible());
		await visit('web-clean');
		assert(await page.locator('#global_header').isVisible());assert(await page.locator('#footer').isVisible());
		assert(await page.locator('.broadcast_embed_top_ctn_trgt').isHidden());
		done.push('Store/Community option both states');
		await visit('friends');
		assert(await page.locator('.friendlistListContainer').isVisible());
		assert.equal(await page.locator('.friendlistListContainer').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(17, 17, 18)');
		done.push('Friends window');

		await page.setViewportSize({width:1280,height:800});
		await visit('classic');
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		assert(await page.getByText('Native Steam shelves',{exact:true}).isVisible());
		assert.equal(await page.locator('#f2-studio-home').count(),0);
		const toCinder = page.getByRole('button',{name:'Switch to Cinder Home',exact:true});
		const toSteam = page.getByRole('button',{name:'Switch to Steam Home',exact:true});
		await toCinder.click();
		await page.locator('#f2-studio-home').waitFor({state:'visible'});
		await toSteam.focus(); await page.keyboard.press('Enter');
		await page.getByText('Native Steam shelves',{exact:true}).waitFor({state:'visible'});
		await visit('desktop');
		await toCinder.click();
		await page.locator('#f2-studio-home').waitFor({state:'visible'});
		await page.evaluate(()=>window.gotoMock('/browser'));
		await page.waitForFunction(()=>document.querySelector('#f2-home-mode').hidden);
		await page.evaluate(()=>localStorage.removeItem('cinder_home_classic'));
		done.push('two-way Home button and keyboard access from Steam preset; preference persists; hidden outside Home');
		await visit('nojs');
		assert(await page.locator('.AvYYV-KXj-0-').isVisible());
		await visit('delayed');assert(await page.locator('#fallback').isVisible());
		await page.evaluate(()=>window.addSteamMarkup());
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		assert(!(await page.locator('.AvYYV-KXj-0-').isVisible()));
		await page.locator('#f2-studio-home').waitFor({state:'visible'});
		assert(await page.locator('#f2-studio-home').isVisible());assert(await page.locator('#f2-dock').isVisible());
		assert.equal((await page.locator('#f2-brand-btn span:last-child').textContent()).trim(), 'Steam');
		await page.locator('#f2-brand-btn').click();
		assert.equal(await page.evaluate(()=>window.menuClicks),1);
		done.push('fallback, late DOM, native menu delegation, Home');
		for(const width of [1920,1440,1280,900,800,640]){
			await page.setViewportSize({width,height:680});
			await page.waitForFunction(()=>{const a=document.querySelector('#f2-topbar').getBoundingClientRect();const b=document.querySelector('.vhl-71y9Fbg-').getBoundingClientRect();return a.right<=b.left+1;});
			const top=await page.locator('#f2-topbar').boundingBox();
			const native=await page.locator('.vhl-71y9Fbg-').boundingBox();
			assert(top.x+top.width<=native.x+1,'topbar obstructs native controls: '+width);
			await page.locator('.vhl-71y9Fbg-').click();
			assert(await page.locator('#f2-omnibar').isVisible());
			await page.locator('#f2-omnibar').click();
			assert(await page.locator('#f2-cmdk-input').isVisible());
			await page.keyboard.press('Escape');

			const homeGeometry=await page.locator('#f2-studio-home').evaluate(el=>[el.clientWidth,el.scrollWidth]);
			assert(homeGeometry[1]<=homeGeometry[0]+1,'home horizontal overflow: '+width);
		done.push('desktop geometry '+width);
		}
		await page.keyboard.press('Control+k');
		await page.locator('#f2-cmdk-input').fill('Obsidian Test');
		assert.equal(await page.locator('#f2-cmdk-list').getByText('Obsidian Test Game',{exact:true}).count(),1);
		await page.locator('.f2-cmdk-item').first().focus();
		await page.keyboard.press('Escape');
		assert.equal(await page.locator('#f2-cmdk-backdrop').evaluate(el=>el.classList.contains('is-open')),false);
		await page.keyboard.press('Control+b');
		assert(await page.locator('html').evaluate(el=>el.classList.contains('f2-drawer-collapsed')));
		await page.keyboard.press('Control+Shift+z');
		assert(await page.locator('html').evaluate(el=>el.classList.contains('f2-zen')));
		await page.keyboard.press('Control+Shift+z');
		done.push('Ctrl+K search & Escape, Ctrl+B, focus mode');
		await page.keyboard.press('Control+Alt+Shift+c');
		assert(await page.locator('.AvYYV-KXj-0-').isVisible());
		assert(!(await page.locator('#f2-dock').isVisible()));
		await page.keyboard.press('Control+Alt+Shift+c');
		assert(await page.locator('#f2-dock').isVisible());
		assert(!(await page.locator('.AvYYV-KXj-0-').isVisible()));
		done.push('native UI escape hatch and return');
		await page.setViewportSize({width:1280,height:800});
		await page.evaluate(()=>window.mockDownload({update_appid:42,update_state:'Downloading',update_bytes_to_download:200,update_bytes_downloaded:100,update_network_bytes_per_second:4096}));
		assert.match(await page.locator('#f2-dl-text').textContent(),/Obsidian Test Game · 50%/);
		await page.evaluate(()=>window.mockDownload({update_appid:42,update_state:'Downloading',paused:true}));
		assert.equal(await page.locator('#f2-dl-speed').textContent(),'Paused');
		await page.evaluate(()=>window.mockDownload({update_appid:0}));
		assert.equal(await page.locator('#f2-dl-pill').evaluate(el=>el.classList.contains('is-visible')),false);
		done.push('download pill active, paused and finished');

		await visit('fixture-life');
		await page.locator('.f2-game-card').first().waitFor({state:'visible'});
		const oldGame=await page.locator('#f2-hero-title').textContent();
		assert(oldGame);
		for (let turn=0;turn<3;turn++) {
			await page.locator('#f2-hero-details').click();
			await page.getByText('Game Details fixture').waitFor({timeout:3000});
			if(turn===1) await page.evaluate(()=>window.appStore.allApps=[]);
			await page.locator('#f2-dock [data-nav=home]').click();
			if(turn===1) {
				await page.getByText('Native Steam shelves',{exact:true}).waitFor({timeout:3000});
				assert(!(await page.locator('#f2-studio-home').isVisible()));
				await page.evaluate(()=>window.appStore.allApps=apps);
			}
			await page.locator('.f2-game-card').first().waitFor({state:'visible',timeout:3000});
			assert.equal(await page.locator('#f2-hero-title').textContent(),oldGame);
			assert.notEqual(await page.locator('#f2-kpi-installed').textContent(),'—');
		}
		// Valve can replace the route's React node between two Cinder polls.
		await page.evaluate(()=>{window.renderRoute('/library/app/42');window.renderRoute('/library/home');});
		await page.locator('.f2-game-card').first().waitFor({state:'visible',timeout:3000});
		assert.equal(await page.locator('#f2-hero-title').textContent(),oldGame);
		done.push('game Details → Home remount, unchanged library, unloaded-library fallback');
		await visit('calm');
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		assert.equal(await page.locator('#f2-dock').evaluate(el=>getComputedStyle(el).backdropFilter),'none');
		assert.equal(await page.locator('#f2-dock').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
		done.push('Always Calm appearance option');
		await page.locator('#f2-upnext').waitFor({state:'visible'});
		const pinsBefore = await page.evaluate(()=>localStorage.getItem('cinder_pinned_apps'));
		await page.keyboard.press('Control+k');
		await page.locator('#f2-cmdk-input').fill('Obsidian Test');
		await page.keyboard.press('Alt+Enter');
		assert.equal(await page.locator('#f2-cmdk-queue-status').textContent(),'Added to Up Next');
		await page.keyboard.press('Escape');
		assert.equal(await page.locator('[data-queue-id="42"]').count(),1);
		assert.equal(await page.evaluate(()=>localStorage.getItem('cinder_up_next_v1')),'[42]');
		assert.equal(await page.evaluate(()=>localStorage.getItem('cinder_pinned_apps')),pinsBefore);
		await visit('desktop');
		await page.locator('[data-queue-id="42"]').waitFor({state:'visible'});
		await page.locator('[data-queue-remove="42"]').click();
		assert.equal(await page.locator('[data-queue-id="42"]').count(),0);
		const capped=await page.evaluate(async ()=>{
			const q=await import('/src/scripts/cinder/upNext.js');
			for(const id of [42,43,44,45,46]) q.toggleUpNext(id);
			return [q.toggleUpNext(47),q.upNextIds()];
		});
		assert.deepEqual(capped,['Up Next is full (5 games)',[42,43,44,45,46]]);
		done.push('Up Next keyboard, persistence, removal, 5-game cap, independent of dock pins');


		await page.evaluate(()=>{localStorage.setItem('cinder_pinned_apps',JSON.stringify([42,43,44,45,46,47]));localStorage.setItem('cinder_dock_mode','bottom');});
		await visit('desktop');
		await page.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		await page.setViewportSize({width:640,height:680});
		const dock=await page.locator('#f2-dock').boundingBox();
		assert(dock.x>=0&&dock.x+dock.width<=640,'6-pin dock overflows');
		assert.equal(await page.locator('#f2-dock-recents .f2-orb-btn').count(),6);
		await page.evaluate(()=>window.gotoMock('/browser'));
		await page.waitForFunction(()=>document.getElementById('f2-omni-context')?.textContent==='Store');
		assert(await page.locator('._2qaCGzBcyVI-').isVisible());
		await page.keyboard.press('Control+k');
		await page.locator('.f2-cmdk-item').first().focus();
		await page.keyboard.press('Escape');
		assert.deepEqual(await page.evaluate(()=>window.webviewEvents.slice(-2)),[false,true]);
		await page.locator('.f2-orb-add').click();
		await page.locator('#f2-pin-close').focus();
		await page.keyboard.press('Escape');
		assert.deepEqual(await page.evaluate(()=>window.webviewEvents.slice(-2)),[false,true]);
		assert.equal(await page.locator('#f2-pin-backdrop').evaluate(el=>el.classList.contains('is-open')),false);
		done.push('pin manager Escape restores WebView after button focus');

		done.push('six-pin bottom dock and Store overlay visibility restore');

		const scaled=await browser.newPage({viewport:{width:860,height:620},deviceScaleFactor:1.25});
		await scaled.goto(base+'/?mode=review');
		assert((await rgba(scaled,'.uSPWpZWGB-M-',corners)).every(darkNeutral),'125% DPI corner bleed');
		await scaled.goto(base+'/?mode=menu');
		assert((await rgba(scaled,'.YdiQsZuXg2E-',[[15,5],[15,23],[-15,23]])).every(darkNeutral),'125% DPI slate leak');
		await scaled.goto(base+'/?mode=app');
		await scaled.waitForSelector('html.cinder-shell-ready',{state:'attached'});
		await appRegression(scaled);
		await scaled.close();
		done.push('review, Steam menu and Windows game view at 125% DPI');
		assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);
		console.log(done.length+' browser checks passed: '+done.join('; '));
	} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
