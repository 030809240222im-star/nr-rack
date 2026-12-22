// 夜間揚重の使用量の実測(無料の範囲におさまるか): 本番と同じアプリを、数え方だけ本物(Enterprise 版)に合わせたサーバー役につなぎ、操作ごとの単位を測って1晩分に換算する
// 使い方: node tests/yoju/usage.js   T=車の台数 K=1台の種類 D=1種類の行き先 を環境変数で変えられる。数は「書き込み・読み取り・自動更新」の1日の無料枠に対する割合
const {open}=require("./lib.js"),back=require("./sim.js")(8128),{DB,USE,by}=back,cl=x=>JSON.parse(JSON.stringify(x));
(async()=>{await back.start();const {b,mk}=await open(),pages=[];
const day=n=>new Date(Date.now()+3*36e5+n*864e5).toISOString().slice(0,10),J=JSON.stringify;
const TR=+process.env.T||10,KI=+process.env.K||12,DE=+process.env.D||5;
const NM=["石膏ボード 12.5mm 3×6","軽鉄スタッド 65 L=3000","グラスウール 50mm","ビス 3.5×32","スパイラルダクト 300φ","塩ビ管 VP50","ケーブルラック W400","照明器具","鋼製ドア枠","OAフロア 500角","接着剤","塗料 18L"];
const V=i=>"Vend"+String(i).padStart(24,"x");for(let i=0;i<12;i++)(DB.yoju_vendors=DB.yoju_vendors||{})[V(i)]={name:"○○内装工業株式会社"+i,tel:"090-0000-0000",code:"ABC234",at:"2026-06-01T00:00:00Z",tana:day(-9),up:day(-2)};
function load(d,v,n,done){const id=d+"_mxymsnnz"+String(n).padStart(4,"0"),o={d,vid:V(v),vn:"○○内装工業株式会社"+v,made:"2026-12-22T05:00:00.000Z",at:"21:00",car:"4tユニック",items:{},parts:{}},m={d,vid:V(v),st:{},rc:{},w:{w1kgsoiv:"○○揚重株式会社\t山田太郎",w2kgsoiv:"○○揚重株式会社\t鈴木一郎"}};let k=0;
  for(let i=0;i<KI;i++){const mid="mxymsnnza"+String(i).padStart(3,"0");o.items[mid]=J({name:NM[i%12],unit:"枚",total:200*DE,memo:i%4?"":"平置きでお願いします",n:i});m.rc[mid]="mxyntmyf|w1kgsoiv|"+200*DE;for(let j=0;j<DE;j++){const pid="mxymsnnzb"+String(k).padStart(3,"0");o.parts[pid]=[mid,30-j,200,k++,"EV1前"].join("|");m.st[pid]="o|1|mxyntmyf|w1kgsoiv"}}
  (DB.yoju_loads=DB.yoju_loads||{})[id]=o;if(done)(DB.yoju_marks=DB.yoju_marks||{})[id]=m;return id}
// 昨日(終わり)・今夜・明日
for(let i=0;i<TR;i++){load(day(-1),i%12,i,true);load(day(0),i%12,100+i,false)}for(let i=0;i<Math.ceil(TR/2);i++)load(day(1),i,200+i,false);
// 半年分の回数と、在庫・締めた夜の記録
for(let n=2;n<180;n++){const d=day(-n);if(new Date(d).getUTCDay()===0)continue;const r={v:{},c:{"○○揚重株式会社":{dn:TR*KI*DE,v:{}}}};for(let i=0;i<TR;i++){const v=V(i%12);r.v[v]={nm:"○○内装工業株式会社"+i,n:1,car:1,k:KI,j:KI*DE,dn:KI*DE,df:0,sh:0};r.c["○○揚重株式会社"].v[v]=1}const m=d.slice(0,7);(DB.yoju_rolls=DB.yoju_rolls||{})[m]=DB.yoju_rolls[m]||{d:{}};DB.yoju_rolls[m].d[d]=J(r)}
const TO=new Date(Date.now()-51*36e5).toISOString().slice(0,10);DB.yoju_rolls.last={d:TO,v:1};
for(let i=0;i<12;i++){const f={},h={};for(let a=20;a<30;a++){f[a]={};for(let q=0;q<8;q++)f[a]["kxmsk9a12mjez"+q]={n:NM[q],u:"枚",p:"EV1前",q:200,d:day(-5)}}for(let n=2;n<150;n++)h[day(-n)]="1,12,60,60";(DB.yoju_stock=DB.yoju_stock||{})[V(i)]={f,h,to:TO,last:day(-9),df:2,logs:[]}}
for(let n=2;n<8;n++)for(let i=0;i<TR;i++){const id=load(day(-n),i%12,300+n*20+i,true);const l={};l[id]=J({...cl(DB.yoju_loads[id]),parts:Object.fromEntries(Object.entries(DB.yoju_loads[id].parts).map(([i,t])=>{const a=t.split("|");return [i,{m:a[0],f:+a[1],q:+a[2],n:+a[3],p:a[4]}]})),items:Object.fromEntries(Object.entries(DB.yoju_loads[id].items).map(([i,t])=>[i,JSON.parse(t)])),st:DB.yoju_marks[id].st});(DB.yoju_old=DB.yoju_old||{})[day(-n)+"_"+V(i%12)]={d:day(-n),vid:V(i%12),l};delete DB.yoju_loads[id];delete DB.yoju_marks[id]}
DB.yoju_config={main:{}};DB.yoju_nights={[day(0)]:{memo:"23時から28階の廊下で養生作業があります。",at:"x"}};
const acct=async(em,role,vid,co,nm)=>{const u=await back.account(em);(DB.yoju_people=DB.yoju_people||{})[u]={role,vid,company:co,name:nm,email:em,at:"x"}};await back.account(back.admins[0],{verified:true,name:"管理"});
for(let i=0;i<40;i++)await acct("m"+i+"@x.jp",i<15?"crew":"vendor",i<15?"":V(i%12),i<15?"○○揚重株式会社":"○○内装工業株式会社","山田太郎"+i);
const dev=async()=>{const p=await mk();await back.page(p);pages.push(p);await p.goto(back.url);await p.waitForSelector("#lg-email");return p};
const snap=()=>({write:USE.write,read:USE.read,realtime:USE.realtime,wn:USE.wn,by:{...USE.by}});const diff=(a,b2)=>{const o=Object.fromEntries(["write","read","realtime","wn"].map(k=>[k,b2[k]-a[k]]));if(process.env.V){o.by={};for(const k in b2.by)if(b2.by[k]!==a.by[k])o.by[k]=b2.by[k]-(a.by[k]||0)}return o};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const step=async f=>{await wait(500);const a=snap();await f();await wait(900);return diff(a,snap())};
const login=async(p,em)=>{await p.fill("#lg-email",em);await p.fill("#lg-pass","secret12");await p.click("#lg-go");await p.waitForSelector("#tabs button")};
const kb=(c)=>Object.values(DB[c]||{}).map(x=>by(x)/1024);const avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
console.log("文書の大きさ(KB): 搬入の内容",avg(kb("yoju_loads")).toFixed(1),"置いた記録(終わり)",avg(kb("yoju_marks")).toFixed(1),"在庫",avg(kb("yoju_stock")).toFixed(1),"月の回数",Math.max(...kb("yoju_rolls")).toFixed(1));
let C,A,Q,C2;const R={};
R.crew=await step(async()=>{C=await dev();await login(C,"m0@x.jp")});R.vendor=await step(async()=>{Q=await dev();await login(Q,"m24@x.jp")});
R.admin=await step(async()=>{A=await dev();await login(A,back.admins[0])});
R.rep=await step(async()=>{await A.click("#tb-rep");await A.waitForSelector("#st-v")});R.vin=await step(async()=>{await Q.click("#tb-vin")});
C2=await dev();await login(C2,"m1@x.jp");await wait(500);
// 見ている端末: 揚重2・管理者1・搬入業者1(V(0) の会社)
R.grp=await step(async()=>{await C.click(".flr.open [data-act=grpok]");await C.click(".flr.open [data-act=grpok]")});
R.one=await step(async()=>{for(let i=0;i<10;i++){await C.click(".flr.open [data-act=ok] >> nth=0");await wait(60)}});
R.rc=await step(async()=>{await C.click("#tb-rc");await C.click("[data-act=rcall] >> nth=0")});
R.undo=null;
// 締め: 昨日の夜を、締める時刻をすぎた夜として置き直して測る
const y=day(-3);for(const c of ["yoju_loads","yoju_marks"])for(const id of Object.keys(DB[c]))if(id.startsWith(day(-1))){const o=cl(DB[c][id]);o.d=y;delete DB[c][id];DB[c][y+id.slice(10)]=o}
DB.yoju_rolls.last={d:day(-4),v:2};delete DB.yoju_rolls[y.slice(0,7)].d[y];
R.settle=await step(async()=>{await A.reload();for(let i=0;i<100&&DB.yoju_rolls.last.d!==TO;i++)await wait(100)});R.settle.read-=R.admin.read;
R.input=await step(async()=>{await Q.click("[data-act=new]");await Q.click("[data-act=paste]");await Q.fill("#e-paste",Array.from({length:KI},(_,i)=>NM[i%12]+(i>11?"b":"")+" "+200*DE+"枚").join("\n"));await Q.click("[data-act=pasteok]");await Q.fill("#a-f1","26");await Q.fill("#a-f2",String(25+DE));await Q.click('.addbox [data-p="EV2前"]');await Q.click("[data-act=roweven]");await Q.click("[data-act=save]")});
for(const k in R)if(R[k])console.log(k.padEnd(8),J(R[k]));
// ---- 1晩分に換算 ----
const lis=3/* 測ったときに、全部を受け取っていた端末 */;const rtOne=R.one.realtime/10/lis,wOne=R.one.write/10;
const S=(nm,{trucks,jobsPer,single,crewN,adminN,vendN,openC,openA,openV})=>{const k=trucks/TR,marks=single?trucks*jobsPer:trucks*DE+Math.round(trucks*jobsPer*.15),w=marks+trucks*2/* 荷受け */;
  const W=w*wOne+R.input.write*trucks*2+R.settle.write*k+30,RT=(w*rtOne+trucks*3*2)*(crewN+adminN+vendN/trucks*1.2)+100,RD=(R.crew.read*crewN*openC+R.admin.read*adminN*openA+R.vendor.read*vendN*openV)*Math.max(.5,k)+R.rep.read*adminN*2+R.vin.read*vendN+R.settle.read+w*2;
  const p=(a,b2)=>Math.round(a)+" ("+Math.round(a/b2*100)+"%)";console.log("\n■ "+nm+": 車"+trucks+"台・"+trucks*jobsPer+"か所・端末 揚重"+crewN+" 管理者"+adminN+" 搬入業者"+vendN+(single?"・1件ずつ押す":"・まとめて押す")+"\n   書き込み "+p(W,40000)+"  読み取り "+p(RD,50000)+"  自動更新 "+p(RT,50000))};
const jp=KI*DE;
S("ふつうの夜",{trucks:Math.round(TR*.6),jobsPer:jp,single:false,crewN:6,adminN:3,vendN:8,openC:4,openA:3,openV:3});
S("忙しい夜",{trucks:TR,jobsPer:jp,single:false,crewN:10,adminN:5,vendN:15,openC:5,openA:4,openV:3});
S("忙しい夜(全部1件ずつ)",{trucks:TR,jobsPer:jp,single:true,crewN:10,adminN:5,vendN:15,openC:5,openA:4,openV:3});
S("とても忙しい夜",{trucks:Math.round(TR*1.5),jobsPer:jp,single:true,crewN:15,adminN:8,vendN:25,openC:6,openA:5,openV:4});
const yr=264*TR;console.log("\n保存: 1年で 締めた夜の記録 "+(yr*(avg(kb("yoju_loads"))*1.25+avg(kb("yoju_marks"))*2)/1024).toFixed(0)+"MB(写真なし)/ 1,024MB");
console.log("エラー",pages.flatMap(p=>p.errs));await b.close();await back.stop()})().catch(e=>{console.error("NG",e);process.exit(1)});
