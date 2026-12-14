// 戻し階を複数の階に分けたとき、カレンダーの日の表(集積 / 戻し階)にも「27階 2台・35階 2台」と出る
const REPO=require('path').resolve(__dirname,'..','..')+'/';const WORK=process.cwd();
const {chromium}=require('playwright');const fs=require('fs');
fs.writeFileSync('main-test.html',fs.readFileSync(REPO+'index.html','utf8'));
const D=n=>{const d=new Date(Date.now()-6*36e5+n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const t=D(0);
const FS={config:{main:{evn:1,ev:{1:[1,40]},wdFrom:'',auto:0}},approved:{a:{company:'日本建工',vid:'a'},b:{company:'サンオキ',vid:'b'}},
  vendors:{a:{floors:{11:{h:6,w:4}}},b:{floors:{20:{h:6,w:3}}}},days:{[t]:{cap:20,elev:[1]}},
  confirmed:{[t]:{rows:[{vid:'a',floor:11,units:4,ev:1,n:'日本建工',rets:[{f:27,u:2},{f:35,u:2}]},{vid:'b',floor:20,units:3,ev:1,n:'サンオキ',ret:22}],vids:['a','b'],at:'2026-01-01T00:00:00Z',hist:[]}}};
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'OK ':'NG ')+m)};
(async()=>{const b=await chromium.launch();
for(const [who,uid,mail] of [['管理者','g1','kowa0371@gmail.com'],['業者','a','a@x.jp']]){
  const cx=await b.newContext({viewport:{width:1280,height:900}});await cx.addInitScript(()=>{try{localStorage.setItem('nr-uipref','{"simple":false}')}catch(e){}});
  await cx.route(/gstatic\.com\/firebasejs/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('fake-fb.js','utf8')}));await cx.route(/jsdelivr/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('qrcode.min.js','utf8')}));
  await cx.addInitScript(([w,u,m])=>{window.__FAKE_UID=u;window.__FAKE_EMAIL=m;if(!sessionStorage.__FS)sessionStorage.__FS=JSON.stringify(w)},[FS,uid,mail]);
  const p=await cx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+WORK+'/main-test.html');await p.click('#lg-google');await p.waitForTimeout(800);
  await p.click('button[data-tab=cal]');await p.waitForTimeout(300);
  if(!await p.locator(`[data-act=sel][data-date="${t}"]`).count()){await p.click('[data-act=today]');await p.waitForTimeout(300)}
  await p.click(`[data-act=sel][data-date="${t}"]`);await p.waitForTimeout(400);
  const rows=(await p.locator('table.rtable tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' '));
  rows.forEach(r=>console.log('  ',r.slice(0,120)));
  const a=rows.find(r=>/11階/.test(r))||'';
  ok(/戻し: 27階 2台・35階 2台/.test(a)&&!/戻し: 同じ階/.test(a),who+': 分けた戻し階がカレンダーの日の表に出る');
  if(who==='管理者')ok(/戻し: 22階/.test(rows.find(r=>/20階/.test(r))||''),who+': 1つの階を選んだ戻し階も今までどおり出る');
  await cx.close();
}
console.log(bad?'NG '+bad+'件':'全部OK');await b.close()})();
