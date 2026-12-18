// 階マップ: 搬出希望の表示で「台数のある階だけ表示」は搬出希望のある階だけ。搬出日が確定した分は斜線と枠・「確定」の台数と日付で見せる
const REPO=require('path').resolve(__dirname,'..','..')+'/';const WORK=process.cwd();
const {chromium,devices}=require('playwright');const fs=require('fs');
fs.writeFileSync('main-test.html',fs.readFileSync(REPO+'index.html','utf8'));
const D=n=>{const d=new Date(Date.now()-6*36e5+n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const md=s=>{const [y,m,d]=s.split('-').map(Number);return m+'/'+d};
const K=D(2),P=D(-3);
const FS={config:{main:{evn:1,fmax:30,ev:{1:[1,30]},wdFrom:'',auto:0}},approved:{v1:{company:'サンオキ',vid:'v1'},v2:{company:'日本建工',vid:'v2'}},
 vendors:{v1:{floors:{10:{h:6,w:3},12:{h:4,w:0},20:{h:5,w:2}}},v2:{floors:{14:{h:5,w:0},10:{h:3,w:2}}}},
 days:{[K]:{cap:20,elev:[1]},[P]:{cap:20,elev:[1]}},
 confirmed:{[K]:{rows:[{vid:'v1',floor:10,units:3,ev:1,n:'サンオキ'},{vid:'v2',floor:10,units:1,ev:1,n:'日本建工'}],vids:['v1','v2'],at:'2026-01-01T00:00:00Z',hist:[]},
            [P]:{rows:[{vid:'v1',floor:20,units:2,ev:1,n:'サンオキ'}],vids:['v1'],at:'2026-01-01T00:00:00Z',hist:[]}}};
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'OK ':'NG ')+m)};
(async()=>{const b=await chromium.launch();
for(const [n,o] of [['pc',{viewport:{width:1280,height:900}}],['ph',devices['iPhone 13']]]){
  const cx=await b.newContext(o);await cx.addInitScript(()=>{try{localStorage.setItem('nr-uipref','{"simple":false}')}catch(e){}});
  await cx.route(/gstatic\.com\/firebasejs/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('fake-fb.js','utf8')}));await cx.route(/jsdelivr/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('qrcode.min.js','utf8')}));
  await cx.addInitScript(w=>{window.__FAKE_UID='g1';window.__FAKE_EMAIL='kowa0371@gmail.com';window.__FS=w},FS);
  const p=await cx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+WORK+'/main-test.html');await p.click('#lg-google');await p.waitForTimeout(800);
  await p.click('#tabbar button[data-tab=map]');await p.waitForTimeout(300);
  await p.check('[data-f=mapOnly]');await p.waitForTimeout(200);
  const fl=async()=>(await p.locator('.fm-r .fm-f').allInnerTexts()).join(',');
  const fh=await fl();console.log(' ',n,'保有台数で台数のある階:',fh);ok(fh==='20階,14階,12階,10階',n+' 保有台数の表示では、NRボックスのある階が出る');
  await p.selectOption('[data-f=mapMode]','w');await p.waitForTimeout(300);
  const fw=await fl();console.log(' ',n,'搬出希望で台数のある階:',fw);ok(fw==='20階,10階',n+' 搬出希望の表示では、搬出希望のある階だけが出る(12階・14階は出ない)');
  const r10=(await p.locator('.fm-r',{hasText:'10階'}).first().innerText()).replace(/\s+/g,' ');console.log('   10階:',r10);
  ok(/確定4/.test(r10)&&r10.includes(md(K)),n+' 10階の右に「確定4」と確定した日付');
  ok(await p.locator('.fm-r',{hasText:'10階'}).locator('.fm-s.cf').count()===2,n+' 確定した業者の色に斜線と枠が付く');
  ok(/サンオキ 3 ✓確定/.test(r10)&&/日本建工 2 \(確定1\)/.test(r10),n+' 全部確定は「✓確定」、一部だけは「(確定1)」');
  const r20=(await p.locator('.fm-r',{hasText:'20階'}).first().innerText()).replace(/\s+/g,' ');
  ok(!/確定/.test(r20)&&await p.locator('.fm-r',{hasText:'20階'}).locator('.fm-s.cf').count()===0,n+' 過ぎた回収日の確定は印を付けない');
  ok(/搬出日が確定済み/.test(await p.locator('.legend').innerText()),n+' 凡例に斜線と枠の説明');
  await p.selectOption('[data-f=mapMode]','h');await p.waitForTimeout(300);
  ok(await p.locator('.fm-s.cf').count()===0,n+' 保有台数の表示には確定の印を付けない');
  if(n==='ph'){await p.selectOption('[data-f=mapMode]','w');await p.waitForTimeout(300)}
  console.log('   はみ出し:',await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  await p.screenshot({path:WORK+'/mapw-'+n+'.png',fullPage:true});
  await cx.close();
}
console.log(bad?'NG '+bad+'件':'全部OK');await b.close()})();
