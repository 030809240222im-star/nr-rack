// 集計・棚卸し: ひと目でわかる数字、盛替え業者が各業者の分を何台下ろして何台上げたか(%)、月別の搬出台数、棚卸しの一覧
const REPO=require('path').resolve(__dirname,'..','..')+'/';const WORK=process.cwd();
const {chromium,devices}=require('playwright');const fs=require('fs');
fs.writeFileSync('main-test.html',fs.readFileSync(REPO+'index.html','utf8'));
const NOW=new Date(2026,11,18,12,0);/* 12/18 */
const at='2026-12-01T00:00:00Z';
const FS={config:{main:{evn:1,ev:{1:[1,40]},wdFrom:'',auto:0}},
 approved:{a:{company:'サンオキ',vid:'a'},b:{company:'日本建工',vid:'b'},c:{company:'萬',vid:'c'}},crews:{c1:{company:'盛替A',email:'c@x.jp'},c2:{company:'盛替B',email:'d@x.jp'}},
 vendors:{a:{floors:{10:{h:6,w:0},12:{h:2,w:0}}},b:{floors:{11:{h:3,w:0}}},c:{floors:{15:{h:4,w:2}}}},
 days:{'2026-12-03':{cap:20,elev:[1]},'2026-12-10':{cap:20,elev:[1]},'2026-12-22':{cap:20,elev:[1]},'2026-11-12':{cap:20,elev:[1]},'2026-10-08':{cap:20,elev:[1]}},
 confirmed:{
  '2026-12-03':{rows:[{vid:'a',floor:10,units:4,ev:1,n:'サンオキ'},{vid:'b',floor:11,units:3,ev:1,n:'日本建工'}],at,hist:[],
    st:{'a|10|1':{chk:{k:'ok',at,by:'盛替A 佐藤'},back:{ev:1,u:4,at,by:'盛替A 佐藤'}},'b|11|1':{chk:{k:'short',got:2,at,by:'盛替B 田中'},back:{ev:1,u:1,at,by:'盛替B 田中'}}}},
  '2026-12-10':{rows:[{vid:'a',floor:12,units:2,ev:1,n:'サンオキ'},{vid:'c',floor:15,units:2,ev:1,n:'萬'}],at,hist:[],
    st:{'a|12|1':{chk:{k:'ok',at,by:'盛替A 佐藤'},back:{ev:1,u:1,rtn:true,at,by:'盛替A 佐藤'}}}},
  '2026-12-22':{rows:[{vid:'c',floor:15,units:2,ev:1,n:'萬'}],at,hist:[]},
  '2026-11-12':{rows:[{vid:'a',floor:10,units:5,ev:1,n:'サンオキ'}],at,hist:[]},
  '2026-10-08':{rows:[{vid:'b',floor:11,units:7,ev:1,n:'日本建工'}],at,hist:[]}},
 plans:{a:{logs:[{id:'s1',k:'stock',d:'2026-12-05',f:10,u:-1,e:null,m:'棚卸し'},{id:'s2',k:'stock',d:'2026-12-05',f:12,u:2,e:null,m:'棚卸し'}]}}};
let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log((c?'OK ':'NG ')+m)};
(async()=>{const b=await chromium.launch();
for(const [n,o] of [['pc',{viewport:{width:1280,height:900}}],['ph',devices['iPhone 13']]]){
  const cx=await b.newContext(o);await cx.addInitScript(()=>{try{localStorage.setItem('nr-uipref','{"simple":false}')}catch(e){}});
  await cx.route(/gstatic\.com\/firebasejs/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('fake-fb.js','utf8')}));await cx.route(/jsdelivr/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('qrcode.min.js','utf8')}));
  await cx.addInitScript(w=>{window.__FAKE_UID='g1';window.__FAKE_EMAIL='kowa0371@gmail.com';window.__FS=w},FS);
  const p=await cx.newPage();await p.clock.setFixedTime(NOW);p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+WORK+'/main-test.html');await p.click('#lg-google');await p.waitForTimeout(800);
  await p.click('#tabbar button[data-tab=rep]');await p.waitForTimeout(500);
  const kp=(await p.locator('.kpis').innerText()).replace(/\s+/g,' ');console.log(' ',n,'数字:',kp);
  ok(/12月の搬出 13台 5回/.test(kp)&&/下ろした 8台 今日までの予定の73%/.test(kp)&&/上げた\(戻し\) 5台 下ろした分の71%/.test(kp),n+' 上に今月の搬出・下ろした・上げたの台数と%');
  const tb=p.locator('table.rep').first();const rows=(await tb.locator('tbody tr').allInnerTexts()).map(x=>x.replace(/\s+/g,' '));rows.forEach(r=>console.log('   ',r));
  const ra=rows.find(r=>/^サンオキ/.test(r))||'',rb=rows.find(r=>/^日本建工/.test(r))||'',rc=rows.find(r=>/^萬/.test(r))||'';
  ok(/^サンオキ 6 6 100% 4 80% 1 盛替A/.test(ra),n+' サンオキ: 予定6・下ろした6(100%)・上げた4(返却1を除く5台の80%)・盛替A');
  ok(/^日本建工 3 2 67% 1 50% 盛替B/.test(rb),n+' 日本建工: 下ろした2(67%)・上げた1(50%)・盛替B');
  ok(/^萬 2 0 0% 0 — 2/.test(rc),n+' 萬: 搬出確認がない分は「未確認2」');
  ok(!rows.some(r=>/^萬 4/.test(r)),n+' 先の回収日(12/22)は作業の集計に入れない');
  const cw=(await p.locator('table.rep').nth(1).innerText()).replace(/\s+/g,' ');console.log('   盛替え業者ごと:',cw);
  ok(/盛替A 6 4 80% 1 サンオキ/.test(cw)&&/盛替B 2 1 50% 日本建工/.test(cw),n+' 盛替え業者ごとの下ろした・上げた・%');
  const mon=(await p.locator('section.panel',{hasText:'までの6か月'}).locator('table').innerText()).replace(/\s+/g,' ');console.log('   月別:',mon);
  const mh=(await p.locator('section.panel',{hasText:'までの6か月'}).locator('th').allInnerTexts()).join(' ');console.log('   月別の見出し:',mh);
  ok(/7月 8月 9月 10月 11月 12月 合計/.test(mh)&&/サンオキ 0 0 0 0 5 6 11/.test(mon)&&/日本建工 0 0 0 7 0 3 10/.test(mon)&&/合計 0 0 0 7 5 13 25/.test(mon),n+' 月別の搬出台数(6か月)と合計');
  const st=(await p.locator('section.panel',{hasText:'棚卸し'}).last().locator('table').first().innerText()).replace(/\s+/g,' ');console.log('   棚卸し:',st);
  ok(/サンオキ 8 2 12\/5.* \+1/.test(st)&&/日本建工 3 1 まだ/.test(st)&&/合計 15/.test(st),n+' 棚卸し: 業者ごとの今の保有台数・最後の棚卸しの日と差');
  console.log('   はみ出し:',await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
  await p.screenshot({path:WORK+'/report-'+n+'.png',fullPage:true});
  await cx.close();
}
console.log(bad?'NG '+bad+'件':'全部OK');await b.close()})();
