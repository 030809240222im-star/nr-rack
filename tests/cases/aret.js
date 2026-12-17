// 管理者が「確定と再振り分け」で、業者の戻し階を2つ以上の階に分けて入れられる
const REPO=require('path').resolve(__dirname,'..','..')+'/';const WORK=process.cwd();
const {chromium,devices}=require('playwright');const fs=require('fs');
fs.writeFileSync('main-test.html',fs.readFileSync(REPO+'index.html','utf8'));
const D=n=>{const d=new Date(Date.now()-6*36e5+n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const k=D(3);
const FS={config:{main:{evn:1,ev:{1:[1,40]},wdFrom:'',auto:0}},approved:{a:{company:'日本建工',vid:'a'},b:{company:'サンオキ',vid:'b'}},
  vendors:{a:{floors:{11:{h:6,w:4}}},b:{floors:{20:{h:6,w:3}}}},days:{[k]:{cap:20,elev:[1]}},
  confirmed:{[k]:{rows:[{vid:'b',floor:20,units:3,ev:1,n:'サンオキ'},{vid:'a',floor:11,units:4,ev:1,n:'日本建工'}],vids:['a','b'],at:'2026-01-01T00:00:00Z',hist:[]}}};
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'OK ':'NG ')+m)};
const row=S=>S.confirmed[k].rows.find(r=>r.vid==='a');
(async()=>{const b=await chromium.launch();
for(const [n,o] of [['pc',{viewport:{width:1280,height:900}}],['ph',devices['iPhone 13']]]){
  const cx=await b.newContext(o);await cx.addInitScript(()=>{try{localStorage.setItem('nr-uipref','{"simple":false}')}catch(e){}});
  await cx.route(/gstatic\.com\/firebasejs/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('fake-fb.js','utf8')}));await cx.route(/jsdelivr/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('qrcode.min.js','utf8')}));
  await cx.addInitScript(w=>{window.__FAKE_UID='g1';window.__FAKE_EMAIL='kowa0371@gmail.com';if(!sessionStorage.__FS)sessionStorage.__FS=JSON.stringify(w)},FS);
  const p=await cx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+WORK+'/main-test.html');await p.click('#lg-google');await p.waitForTimeout(800);
  await p.click('#tabbar button[data-tab=cnf]');await p.waitForTimeout(300);
  const btn=p.locator('[data-act=aretopen][data-key="a|11|1"]');ok(await btn.count()===1,n+' 戻し階の下に「戻し先を分ける」');
  await btn.click();await p.waitForTimeout(300);
  ok(await p.locator('[data-f=aretf]').count()===2,n+' 押すと、戻し階と台数の欄が2つ出る');
  await p.fill('[data-f=aretf][data-j="0"]','27');await p.locator('[data-f=aretf][data-j="0"]').dispatchEvent('change');
  await p.fill('[data-f=aretu][data-j="0"]','2');await p.locator('[data-f=aretu][data-j="0"]').dispatchEvent('change');
  await p.fill('[data-f=aretf][data-j="1"]','35');await p.locator('[data-f=aretf][data-j="1"]').dispatchEvent('change');
  await p.fill('[data-f=aretu][data-j="1"]','2');await p.locator('[data-f=aretu][data-j="1"]').dispatchEvent('change');await p.waitForTimeout(200);
  await p.click('[data-act=aretok]');await p.waitForTimeout(500);
  let S=await p.evaluate(()=>window.__FS);console.log('  保存:',JSON.stringify(row(S)));
  ok(JSON.stringify(row(S).rets)==='[{"f":27,"u":2},{"f":35,"u":2}]'&&!row(S).ret,n+' 「この分け方にする」で 27階2台・35階2台 が保存される');
  const txt=await p.locator('#app').innerText();ok(/27階 2台・35階 2台/.test(txt),n+' 表に「27階 2台・35階 2台」と出る');
  ok((S.confirmed[k].rows.find(r=>r.vid==='b').ret||null)===null,n+' ほかの業者の行は変わらない');
  /* 合計が足りないときは残りを同じ階へ。どのEVも停まらない階はNG */
  await p.click('[data-act=aretopen][data-key="a|11|1"]');await p.waitForTimeout(300);
  ok(await p.locator('[data-f=aretf]').count()===2&&await p.locator('[data-f=aretf][data-j="1"]').inputValue()==='35',n+' 開き直すと今の分け方が入っている');
  await p.click('[data-act=aretdel][data-j="1"]');await p.waitForTimeout(200);
  await p.click('[data-act=aretadd]');await p.waitForTimeout(200);
  await p.fill('[data-f=aretf][data-j="1"]','45');await p.locator('[data-f=aretf][data-j="1"]').dispatchEvent('change');
  await p.fill('[data-f=aretu][data-j="1"]','1');await p.locator('[data-f=aretu][data-j="1"]').dispatchEvent('change');await p.waitForTimeout(200);
  await p.click('[data-act=aretok]');await p.waitForTimeout(400);
  ok(await p.locator('.aret .note.bad').count()===1,n+' 入れられない階は注意が出て、保存しない');
  await p.fill('[data-f=aretf][data-j="1"]','30');await p.locator('[data-f=aretf][data-j="1"]').dispatchEvent('change');await p.waitForTimeout(200);
  await p.click('[data-act=aretok]');await p.waitForTimeout(500);
  S=await p.evaluate(()=>window.__FS);console.log('  保存:',JSON.stringify(row(S).rets));
  ok(JSON.stringify(row(S).rets)==='[{"f":27,"u":2},{"f":30,"u":1},{"f":11,"u":1}]',n+' 合計が足りない分は同じ階へ(27階2台・30階1台・同じ階1台)');
  console.log('  はみ出し:',await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  await cx.close();
}
console.log(bad?'NG '+bad+'件':'全部OK');await b.close()})();
