// 優先順位の「回収予定」に、過ぎた回収日が出ない(過ぎた日に出した階で、まだ出したい台数が残っているとき)
const REPO=require('path').resolve(__dirname,'..','..')+'/';const WORK=process.cwd();
const {chromium}=require('playwright');const fs=require('fs');
fs.writeFileSync('main-test.html',fs.readFileSync(REPO+'index.html','utf8'));
const NOW=new Date(2026,10,30,12,0),PAST='2026-11-25',NEXT='2026-12-03';
const FS={config:{main:{evn:1,ev:{1:[1,40]},wdFrom:''}},approved:{p:{company:'サンオキ',vid:'p'},q:{company:'日本建工',vid:'q'}},
 vendors:{p:{floors:{9:{h:20,w:10,s:'2026-11-05'}}},q:{floors:{10:{h:10,w:6,s:'2026-11-05'},11:{h:5,w:2,s:'2026-11-05'}}}},
 days:{[PAST]:{cap:8,elev:[1]},[NEXT]:{cap:4,elev:[1]}},confirmed:{[PAST]:{rows:[{vid:'p',floor:9,units:4,ev:1,n:'サンオキ'},{vid:'q',floor:10,units:4,ev:1,n:'日本建工'}]}}};
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'OK ':'NG ')+m)};
(async()=>{const b=await chromium.launch();
const cx=await b.newContext({viewport:{width:1280,height:900}});await cx.addInitScript(()=>{try{localStorage.setItem('nr-uipref','{"simple":false}')}catch(e){}});
await cx.route(/gstatic\.com\/firebasejs/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('fake-fb.js','utf8')}));
await cx.route(/jsdelivr/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('qrcode.min.js','utf8')}));
await cx.addInitScript(w=>{window.__FAKE_UID='g1';window.__FAKE_EMAIL='kowa0371@gmail.com';window.__FS=w},FS);
const p=await cx.newPage();await p.clock.setFixedTime(NOW);p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+WORK+'/main-test.html');await p.click('#lg-google');await p.waitForTimeout(900);
await p.click('button[data-tab=pri]');await p.waitForTimeout(300);
const rows=(await p.locator('section.panel table tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' '));
rows.forEach(r=>console.log('  ',r));
ok(rows.length>0&&!rows.some(r=>/11\/25/.test(r)),'過ぎた回収日(11/25)は「回収予定」に出ない');
ok(rows.some(r=>/12\/3/.test(r)),'これからの回収日(12/3)は「回収予定」に出る');
ok(rows.some(r=>/日程なし/.test(r)),'これからの回収日で回りきらない階は「日程なし」');
console.log(bad?'NG '+bad+'件':'全部OK');await b.close()})();
