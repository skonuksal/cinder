/* Test the real Settings CSS route with Valve's distributed stylesheet as an optional baseline. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'), skin=require('../skin.json');
const stock=process.env.STEAM_UI_ZIP ? ['chunk~1fc66b8190.css','chunk~5ad53110ba.css'].map(f=>execFileSync('unzip',['-p',process.env.STEAM_UI_ZIP,'steamui/css/'+f],{encoding:'utf8',maxBuffer:32*1024*1024})).join('\n') :
'.OrbQbwXDhqM-{background:#2a2d34}.HDo1-kQMln0-{color:#1a9fff}.rB0bL-tvRQQ-.mSrabfQ3MsQ-{background:#3d4450}.XLOnFhzOwb0-{background:#262933}.AG1LMhd36Ls- ._2qaCGzBcyVI-{background:#171d25}.Sp7UnemH-R4-.ACLNTwlZgVQ-{color:#de3618}';
const groups='<div class="KTfXqPwdNAE-"><button class="DialogButton sdAv22MJO9o-" id="funds">Add Funds</button><button class="DialogButton sdAv22MJO9o-" id="privacy">Privacy Settings</button><button class="DialogButton sdAv22MJO9o-" id="account-details">Account Details</button></div>';
const content='<div class="PopupFullWindow"><div class="TitleBar oYfpSHQqJEM-">Steam Settings</div><div class="mORFK1ZCuIg- Jt-Se-c8I-4-"><nav class="OrbQbwXDhqM-" aria-label="Settings sections"><div class="HDo1-kQMln0-">Steam Settings</div><div class="dJXaNmBy-Ag-"><button id="account" class="rB0bL-tvRQQ- mSrabfQ3MsQ-"><span class="JQcvLkhr-Qg-">◇</span>Account</button><button id="settings-notifications" class="rB0bL-tvRQQ-"><span class="JQcvLkhr-Qg-">◇</span>Notifications</button><button class="rB0bL-tvRQQ- UKhzwGNpZmo-" disabled>Unavailable</button></div></nav><section class="DzZHob0k3yg- rLxoT9L8pa8-"><h1 class="DialogHeader">Account</h1>'+groups+'<div class="XLOnFhzOwb0-" id="email-row">Sample email <button class="DialogButton">Change email</button></div></section></div></div>';
const address='<div class="AG1LMhd36Ls-"><div class="_2qaCGzBcyVI-"><button class="eOiy3VS-dTs- gQ1eYGQmceY-" id="reload">Reload</button><div class="g3QfAAQoQkU-"><button id="trust" class="eOiy3VS-dTs- ACLNTwlZgVQ-">Not secure</button><span class="Sp7UnemH-R4- ACLNTwlZgVQ-" id="url">https://steamcommunity.com/my/home</span></div></div></div>';
const paths=(title,cls)=>skin.Patches.filter(p=>[title,cls].some(s=>s&&new RegExp(p.MatchRegexString).test(s))).map(p=>p.TargetCss).filter(Boolean);
assert(paths('Steam Settings','').includes('src/styles/cinder/settings.css'));
assert(paths('Ayarlar','.ModalDialogPopup').includes('src/styles/cinder/settings.css'));
const server=http.createServer((req,res)=>{
	const u=new URL(req.url,'http://localhost');
	if(u.pathname==='/'){
		const mode=u.searchParams.get('mode');
		const addressMode=mode==='address';
		const entry=addressMode?['libraryroot.custom.css']:mode==='stock'?[]:paths('Ayarlar','.ModalDialogPopup');
		res.setHeader('Content-Type','text/html');
		return res.end('<!doctype html><html class="cinder-shell-ready"><head><meta charset="utf-8"><style>'+stock+'</style><style>body{margin:0}.KTfXqPwdNAE-{display:flex;margin:8px 0}.KTfXqPwdNAE- button{flex:1;min-height:96px}.rB0bL-tvRQQ-{border:0;min-height:38px}.XLOnFhzOwb0-{padding:10px}.oYfpSHQqJEM-{padding:12px}</style>'+entry.map(p=>'<link rel="stylesheet" href="/'+p+'">').join('')+'</head><body class="DesktopUI ModalDialogPopup">'+(addressMode?address:content)+'<script>document.addEventListener("click",e=>window.lastAction=e.target.id)</script></body></html>');
	}
	const f=path.resolve(root,'.'+u.pathname);
	if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
	res.setHeader('Content-Type','text/css');res.end(fs.readFileSync(f));
});
(async()=>{
	await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const home='http://127.0.0.1:'+server.address().port;
	const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
	try{
		for(const [width,scale] of [[1073,1],[850,1.25]]){
			const page=await browser.newPage({viewport:{width,height:820},deviceScaleFactor:scale});
			await page.route('**/*',r=>r.request().url().startsWith(home)?r.continue():r.abort());
			const prop=(selector,n)=>page.locator(selector).evaluate((e,n)=>getComputedStyle(e)[n],n);
			await page.goto(home+'/?mode=stock');
			assert.equal(await prop('.OrbQbwXDhqM-','backgroundColor'),'rgb(42, 45, 52)');
			await page.goto(home+'/?mode=settings');
			assert.equal(await prop('.OrbQbwXDhqM-','backgroundColor'),'rgb(23, 23, 25)');
			assert.equal(await prop('.HDo1-kQMln0-','color'),'rgb(232, 93, 93)');
			assert.equal(await prop('body','backgroundColor'),'rgb(17, 17, 18)');
			assert.match(await prop('#account','boxShadow'),/rgb\(232, 93, 93\)/);
			assert.equal(await prop('#funds','borderTopLeftRadius'),'14px');
			assert.equal(await prop('#email-row','backgroundColor'),'rgb(23, 23, 25)');
			await page.keyboard.press('Tab');
			assert.equal(await prop('#account','outlineStyle'),'solid');
			await page.keyboard.press('Enter');
			assert.equal(await page.evaluate(()=>window.lastAction),'account');
			await page.locator('#settings-notifications').click();
			assert.equal(await page.evaluate(()=>window.lastAction),'settings-notifications');
			await page.locator('#privacy').click();
			assert.equal(await page.evaluate(()=>window.lastAction),'privacy');
			if(process.env.CINDER_SETTINGS_CAPTURE && scale===1) await page.screenshot({path:process.env.CINDER_SETTINGS_CAPTURE});
			await page.goto(home+'/?mode=address');
			assert.equal(await prop('._2qaCGzBcyVI-','backgroundColor'),'rgb(23, 23, 25)');
			assert.equal(await prop('#url','color'),'rgb(222, 54, 24)');
			assert(await page.locator('#trust').isVisible());
			await page.locator('#reload').click();assert.equal(await page.evaluate(()=>window.lastAction),'reload');
			await page.close();
		}
		console.log('PASS: Settings sidebar, account cards and rows, keyboard, actions; desktop URL bar and native warning at 100% and 125%.');
	}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
