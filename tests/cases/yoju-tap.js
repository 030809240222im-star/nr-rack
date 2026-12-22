// 夜間揚重: 指で押しているあいだに、ほかの端末の変更が届いても、押した行だけに効くか(2台の揚重業者の端末で、本物の指の動きを再現する)
const {open}=require("../yoju/lib.js"),assert=require("assert/strict"),back=require("../yoju/sim.js")(8131),{DB}=back;
(async()=>{await back.start();const {b,mk}=await open(),pages=[];const ok=(c,m)=>{assert.ok(c,m);console.log("OK",m)};
const day=n=>new Date(Date.now()+3*36e5+n*864e5).toISOString().slice(0,10),J=JSON.stringify,V="Vend000000000000000000000001",id=day(0)+"_mxymsnnz0001",o={d:day(0),vid:V,vn:"大成内装",made:"x",at:"21:00",car:"",items:{},parts:{}};
for(let i=0;i<9;i++){o.items["m"+i]=J({name:"材料"+i,unit:"枚",total:20,memo:i%3?"":"注意書きがある材料です",n:i});o.parts["p"+i]=["m"+i,30,10,i,"EV1前"].join("|");o.parts["q"+i]=["m"+i,29,10,20+i,"EV1前"].join("|")}
DB.yoju_loads={[id]:o};DB.yoju_vendors={[V]:{name:"大成内装",tel:"",code:"A",at:"2026-06-01"}};DB.yoju_config={main:{}};DB.yoju_rolls={last:{d:new Date(Date.now()-51*36e5).toISOString().slice(0,10),v:1},[day(0).slice(0,7)]:{d:Object.fromEntries([3,4,5,6,7,8].filter(n=>day(-n).slice(0,7)===day(0).slice(0,7)).map(n=>[day(-n),J({v:{[V]:{nm:"大成内装",n:1,car:1,k:1,j:1,dn:1,df:0,sh:0}},c:{}})]))}};
DB.yoju_people={};for(const n of [1,2]){await back.account("c"+n+"@x.jp");DB.yoju_people["u_c"+n]={role:"crew",vid:"",company:"東京揚重",name:"山田"+n,email:"c"+n+"@x.jp",at:"x"}}
const dev=async em=>{const p=await mk();await back.page(p);pages.push(p);await p.goto(back.url);await p.waitForSelector("#lg-email");await p.fill("#lg-email",em);await p.fill("#lg-pass","secret12");await p.click("#lg-go");await p.waitForSelector(".flr.open [data-act=ok]");return p};
const A=await dev("c1@x.jp"),B=await dev("c2@x.jp"),cdp=await A.context().newCDPSession(A);const st=()=>Object.keys((DB.yoju_marks||{[id]:{}})[id].st||{}).sort();
// 指を置く → そのあいだに mid → 指を離す
const tap=async(sel,mid)=>{await A.$eval(sel,e=>e.scrollIntoView({block:"center"}));await A.waitForTimeout(350);const r=await(await A.$(sel)).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});await mid();await A.waitForTimeout(120);await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await A.waitForTimeout(500)};
const B1=pid=>B.click('[data-act=ok][data-pid="'+pid+'"]');
await tap('[data-act=ok][data-pid="p4"]',()=>B1("p0"));ok(st().join()==="p0,p4","上の行がほかの人に置かれても、押した行だけに効く: "+st());
await tap('[data-act=ok][data-pid="p6"]',async()=>{await B1("p1");await B1("p2")});ok(st().join()==="p0,p1,p2,p4,p6","2件つづけて変わっても同じ: "+st());
// 押していないとき: ほかの人の変更で、まん中の行が動かない
await A.$eval('[data-act=ok][data-pid="p7"]',e=>e.scrollIntoView({block:"center"}));await A.waitForTimeout(400);const y0=(await(await A.$('[data-act=ok][data-pid="p7"]')).boundingBox()).y;await B1("p3");await A.waitForTimeout(400);const y1=(await(await A.$('[data-act=ok][data-pid="p7"]')).boundingBox()).y;ok(Math.abs(y1-y0)<=2,"見ている行は動かない("+Math.round(y0)+"→"+Math.round(y1)+")");
await B1("p5");await A.waitForTimeout(300);ok(await A.$('.flr.open li.ok [data-act=undo][data-pid="p5"]'),"離したあとは、ほかの人の変更がすぐ出る");
// カレンダー: 押しているあいだに回数が届いて、ますの色が変わっても、押した日が開く
await A.click(".modebtn");const cal='.cell[data-d="'+day(-5)+'"]';if(day(-5).slice(0,7)===day(0).slice(0,7)){await A.click("#tb-cal");await tap(cal,()=>{DB.yoju_loads[day(1)+"_zz"]={...o,d:day(1)};return B1("p7")});ok(await A.$eval(".cell.sel",x=>x.dataset.d)===day(-5),"カレンダー: 押した日が開く")}
const e=pages.flatMap(p=>p.errs);console.log("画面のエラー",e);assert.equal(e.length,0);await b.close();await back.stop();console.log("指の試験 すべてOK")})().catch(e=>{console.log("Error: "+(e.message||e));process.exit(1)});
