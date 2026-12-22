// 夜間揚重(yoju_)のルールの試験: 管理者・揚重業者・搬入業者・ほかの会社・利用を止めた人・登録していない人が、読めるもの・書けるものを確かめる。
// 動かし方: tests/rules/README.md
import {initializeTestEnvironment,assertSucceeds,assertFails} from "@firebase/rules-unit-testing";
import {doc,setDoc,getDoc,getDocs,deleteDoc,deleteField,collection,query,where,documentId,writeBatch,runTransaction} from "firebase/firestore";
import fs from "node:fs";
const rules=fs.readFileSync(fs.existsSync("firestore.rules")?"firestore.rules":new URL("../../firestore.rules",import.meta.url),"utf8");
const ADMIN=/adminEmails\(\) \{ return \['([^']+)'/.exec(rules)[1];
const env=await initializeTestEnvironment({projectId:"demo-nr",firestore:{rules,host:"127.0.0.1",port:8085}});
const now=new Date().toISOString(),day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
const T=day(0),OLD=day(-4);/* T: 今夜, OLD: 締めた夜 */
let ng=0,n=0;
const t=async(name,p,ok)=>{n++;try{await (ok?assertSucceeds:assertFails)(p);console.log("OK  "+name)}catch(e){ng++;console.log("NG  "+name+" : "+String(e.message||e).split("\n")[0].slice(0,200))}};
const yes=(name,p)=>t("できる: "+name,p,true),no=(name,p)=>t("断る:   "+name,p,false);
const it=JSON.stringify({name:"石膏ボード",unit:"枚",total:100,memo:"",n:0});
const load=(d,vid,x)=>({d,vid,vn:"会社",made:now,at:"21:00",car:"4t",items:{i1:it},parts:{p1:"i1|30|50|0|EV1前",p2:"i1|31|50|1|EV1前"},...x});
const mark={d:T,st:{p1:"o|1|mxyntmyf|w1"},w:{w1:"東京揚重\t山田"}};
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c=>{const db=c.firestore(),s=(p,d)=>setDoc(doc(db,p),d);
  const P=(u,role,vid,company)=>s("yoju_people/"+u,{role,vid,company,name:u,email:u+"@x.jp",at:now});
  await P("v1","vendor","v1","大成内装");await P("v1b","vendor","v1","大成内装");await P("v2","vendor","v2","別会社");await P("v3","vendor","v3","登録の途中");await P("c1","crew","","東京揚重");
  await P("bc","crew","","止めた揚重");await P("bv","vendor","v1","大成内装");await s("yoju_blocked/bc",{at:now});await s("yoju_blocked/bv",{at:now});await s("yoju_blocked/bn",{at:now});
  await s("yoju_vendors/v1",{name:"大成内装",tel:"090-1111-2222",code:"AAAAAA",at:now});await s("yoju_vendors/v2",{name:"別会社",tel:"",code:"BBBBBB",at:now});await s("yoju_codes/AAAAAA",{vid:"v1",company:"大成内装",at:now});
  await s("yoju_config/main",{fmax:62,evn:5});await s("yoju_nights/"+T,{memo:"案内",at:now});
  await s("yoju_loads/"+T+"_a",load(T,"v1"));await s("yoju_loads/"+T+"_b",load(T,"v1"));await s("yoju_loads/"+T+"_c",load(T,"v1"));await s("yoju_loads/"+T+"_z",load(T,"v2"));await s("yoju_loads/"+OLD+"_o",load(OLD,"v1"));
  await s("yoju_marks/"+T+"_b",{...mark,vid:"v1"});await s("yoju_marks/"+T+"_c",{d:T,vid:"v1",st:{},rc:{},w:{w1:"東京揚重\t山田"}});await s("yoju_marks/"+OLD+"_o",{d:OLD,vid:"v1",st:{p1:"o|1|mxyntmyf|w1"},w:{}});
  await s("yoju_old/"+OLD+"_v1",{d:OLD,vid:"v1",l:{x:"{}"}});await s("yoju_rolls/last",{d:OLD,v:1});await s("yoju_rolls/"+T.slice(0,7),{d:{}});
  await s("yoju_stock/v1",{f:{30:{k1:{n:"石膏ボード",u:"枚",q:100}}},to:OLD,h:{},logs:[]});
  await s("vendors/v1",{floors:{}});await s("confirmed/"+T,{rows:[]});await s("config/main",{fmax:62});
});
const who=(u,e,v=true)=>env.authenticatedContext(u,{email:e||u+"@x.jp",email_verified:v}).firestore();
const A=who("g1",ADMIN),A0=who("g2",ADMIN,false),V=who("v1"),VB=who("v1b"),V2=who("v2"),V3=who("v3"),C=who("c1"),BC=who("bc"),BV=who("bv"),X=who("x1"),Y=who("x2"),Z=who("x3"),BN=who("bn"),N0=env.unauthenticatedContext().firestore();
const get=(db,p)=>getDoc(doc(db,p)),set=(db,p,d)=>setDoc(doc(db,p),d),mg=(db,p,d)=>setDoc(doc(db,p),d,{merge:true}),del=(db,p)=>deleteDoc(doc(db,p)),all=(db,c,...w)=>getDocs(w.length?query(collection(db,c),...w):collection(db,c)),own=v=>where("vid","==",v);

console.log("--- 管理者かどうか");
await yes("管理者は、確かめる場所を読める",get(A,"yoju_admin/check"));
await no("メールの確認が済んでいない管理者",get(A0,"yoju_admin/check"));
for(const [k,db] of [["搬入業者",V],["揚重業者",C],["登録していない人",X],["ログインしていない人",N0]])await no(k+"は、管理者とみなされない",get(db,"yoju_admin/check"));

console.log("--- 設定と案内");
for(const [k,db] of [["管理者",A],["搬入業者",V],["揚重業者",C]]){await yes(k+"が設定を読む",get(db,"yoju_config/main"));await yes(k+"が案内の一覧を読む",all(db,"yoju_nights"))}
for(const [k,db] of [["登録していない人",X],["利用を止めた揚重業者",BC],["利用を止めた搬入業者",BV],["ログインしていない人",N0]]){await no(k+"が設定を読む",get(db,"yoju_config/main"));await no(k+"が案内を読む",all(db,"yoju_nights"))}
await yes("管理者が設定を変える",mg(A,"yoju_config/main",{evn:4}));await yes("管理者が案内を書く",set(A,"yoju_nights/"+T,{memo:"x",at:now}));
await no("搬入業者が設定を変える",mg(V,"yoju_config/main",{evn:1}));await no("揚重業者が設定を変える",mg(C,"yoju_config/main",{evn:1}));await no("揚重業者が案内を書く",set(C,"yoju_nights/"+T,{memo:"x"}));

console.log("--- 登録");
const pp=(role,vid,x)=>({role,vid,company:"新しい会社",name:"名前",email:"x@x.jp",at:now,...x});
await yes("登録する前の人が、自分の登録を確かめる",get(X,"yoju_people/x1"));await yes("自分が止められているかを確かめる",get(X,"yoju_blocked/x1"));
await no("ほかの人の登録を読む",get(X,"yoju_people/v1"));await no("登録した人の一覧を読む",all(V,"yoju_people"));await no("揚重業者が、登録した人の一覧を読む",all(C,"yoju_people"));await yes("管理者が、登録した人の一覧を読む",all(A,"yoju_people"));
await no("ほかの人の登録を作る",set(X,"yoju_people/x9",pp("crew","")));await no("管理者として登録する",set(X,"yoju_people/x1",pp("admin","")));
await no("よその会社の人として登録する(コードなし)",set(X,"yoju_people/x1",pp("vendor","v1")));await no("よその会社の人として登録する(ちがうコード)",set(X,"yoju_people/x1",pp("vendor","v2",{code:"AAAAAA"})));await no("ないコードで登録する",set(X,"yoju_people/x1",pp("vendor","v1",{code:"ZZZZZZ"})));
await no("揚重業者なのに会社IDを付ける",set(X,"yoju_people/x1",pp("crew","v1")));await no("決まっていない項目を付ける",set(X,"yoju_people/x1",pp("crew","",{admin:true})));await no("長すぎる会社名",set(X,"yoju_people/x1",pp("crew","",{company:"あ".repeat(101)})));
await no("利用を止めた人が登録し直す",set(BN,"yoju_people/bn",pp("crew","")));await no("ログインしていない人が登録する",set(N0,"yoju_people/q",pp("crew","")));
await yes("揚重業者として登録する",set(X,"yoju_people/x1",pp("crew","")));await yes("新しい会社の搬入業者として登録する",set(Y,"yoju_people/x2",pp("vendor","x2")));await yes("参加コードで、同じ会社に入る",set(Z,"yoju_people/x3",pp("vendor","v1",{code:"AAAAAA"})));
await no("登録したあとに、役割を変える",mg(X,"yoju_people/x1",{role:"vendor",vid:"v1"}));await no("自分の登録を消す",del(X,"yoju_people/x1"));
await no("人を止める",set(V,"yoju_blocked/c1",{at:now}));await no("自分の利用停止を外す",del(BC,"yoju_blocked/bc"));await yes("管理者が人を止める",set(A,"yoju_blocked/x1",{at:now}));await yes("管理者が利用を戻す",del(A,"yoju_blocked/x1"));await yes("管理者が登録を消す",del(A,"yoju_people/x1"));

console.log("--- 会社と参加コード");
await yes("コードを知っている人が、1件読む",get(X,"yoju_codes/AAAAAA"));await no("コードの一覧を読む",all(V,"yoju_codes"));await no("ログインしていない人がコードを読む",get(N0,"yoju_codes/AAAAAA"));
await no("よその会社のコードを作る",set(V2,"yoju_codes/CCCCCC",{vid:"v1",company:"x",at:now}));await no("揚重業者がコードを作る",set(C,"yoju_codes/CCCCCC",{vid:"v1",company:"x",at:now}));await no("参加コードに、おかしな文字を使う",set(V,"yoju_codes/<b>x",{vid:"v1",company:"x",at:now}));await no("コードを書きかえる",mg(V,"yoju_codes/AAAAAA",{vid:"v2"}));
await yes("登録のとき、会社と参加コードをまとめて作る",runTransaction(V3,async tr=>{const s=await tr.get(doc(V3,"yoju_vendors/v3"));if(s.exists())throw new Error("ある");tr.set(doc(V3,"yoju_vendors/v3"),{name:"登録の途中",tel:"",code:"DDDDDD",at:now},{merge:true});tr.set(doc(V3,"yoju_codes/DDDDDD"),{vid:"v3",company:"登録の途中",at:now},{merge:true})}));
await yes("揚重業者が会社の一覧(電話番号)を読む",all(C,"yoju_vendors"));await yes("自社を読む",get(V,"yoju_vendors/v1"));await yes("同じ会社の人も読む",get(VB,"yoju_vendors/v1"));await no("搬入業者が会社の一覧を読む",all(V,"yoju_vendors"));await no("ほかの会社を読む",get(V,"yoju_vendors/v2"));await no("止めた揚重業者が会社の一覧を読む",all(BC,"yoju_vendors"));
await yes("自社の電話番号を変える",mg(V,"yoju_vendors/v1",{tel:"090-0000-0000"}));await yes("棚卸しの日を残す",mg(VB,"yoju_vendors/v1",{tana:T}));await no("自社の会社名を変える",mg(V,"yoju_vendors/v1",{name:"別の名前"}));await no("ほかの会社の電話番号を変える",mg(V,"yoju_vendors/v2",{tel:"1"}));await no("揚重業者が会社を変える",mg(C,"yoju_vendors/v1",{tel:"1"}));await no("自社を消す",del(V,"yoju_vendors/v1"));
await no("ほかの人のIDで会社を作る",set(V,"yoju_vendors/v9",{name:"x",tel:"",code:"x",at:now}));await yes("管理者が会社を足す",set(A,"yoju_vendors/m1",{name:"代わりに入れる会社",tel:"",manual:true,at:now}));

console.log("--- 搬入の内容");
await yes("搬入業者が、自社の搬入の一覧を読む",all(V,"yoju_loads",own("v1")));await no("条件を付けずに一覧を読む",all(V,"yoju_loads"));await no("ほかの会社の一覧を読む",all(V,"yoju_loads",own("v2")));await no("ほかの会社の搬入を1件読む",get(V2,"yoju_loads/"+T+"_a"));
await yes("揚重業者が全部読む",all(C,"yoju_loads"));await yes("管理者が全部読む",all(A,"yoju_loads"));await yes("管理者が、締める夜の分だけ読む",all(A,"yoju_loads",where(documentId(),"<",T)));
for(const [k,db] of [["登録していない人",BN],["止めた揚重業者",BC],["ログインしていない人",N0]])await no(k+"が全部読む",all(db,"yoju_loads"));await no("止めた搬入業者が自社の一覧を読む",all(BV,"yoju_loads",own("v1")));
await yes("今夜の搬入を入れる",set(V,"yoju_loads/"+T+"_n",load(T,"v1")));await yes("あさっての搬入を入れる",set(VB,"yoju_loads/"+day(2)+"_n",load(day(2),"v1")));
await no("ほかの会社の名前で入れる",set(V,"yoju_loads/"+T+"_m",load(T,"v2")));await no("IDの日付と中身の日付がちがう",set(V,"yoju_loads/"+T+"_m",load(day(1),"v1")));await no("締めた夜に足す",set(V,"yoju_loads/"+OLD+"_m",load(OLD,"v1")));await no("置いた記録を付けて入れる",set(V,"yoju_loads/"+T+"_m",load(T,"v1",{st:{p1:"o"}})));
await no("101種類",set(V,"yoju_loads/"+T+"_m",load(T,"v1",{items:Object.fromEntries([...Array(101)].map((_,i)=>["i"+i,it]))})));await yes("100種類・1,000か所",set(V,"yoju_loads/"+T+"_big",load(T,"v1",{items:Object.fromEntries([...Array(100)].map((_,i)=>["i"+i,it])),parts:Object.fromEntries([...Array(1000)].map((_,i)=>["p"+i,"i"+i%100+"|"+(i%62+1)+"|1|"+i+"|EV1前"]))})));
await no("IDに、部品として動く文字を入れる",set(V,"yoju_loads/"+T+"_<img src=x>",load(T,"v1")));await no("搬入材の記号に、おかしな文字を入れる",set(V,"yoju_loads/"+T+"_m",load(T,"v1",{items:{'"><img src=x onerror=1>':it}})));await no("行き先の記号に、おかしな文字を入れる",mg(V,"yoju_loads/"+T+"_a",{parts:{"<b>":"i1|30|1|0|x"}}));await no("会社名が文字でない",set(V,"yoju_loads/"+T+"_m",load(T,"v1",{vn:{a:1}})));await no("到着の時刻が長すぎる",mg(V,"yoju_loads/"+T+"_a",{at:"2".repeat(11)}));
await no("揚重業者が搬入を入れる",set(C,"yoju_loads/"+T+"_m",load(T,"v1")));await no("止めた搬入業者が入れる",set(BV,"yoju_loads/"+T+"_m",load(T,"v1")));
await yes("中身を変え、行き先を1つ消し、変更の記録を足す",mg(V,"yoju_loads/"+T+"_a",{at:"22:00",items:{i1:it},parts:{p2:deleteField(),p3:"i1|32|50|2|EV2前"},log:{l1:"変更"}}));await yes("「見ました」を付ける",mg(VB,"yoju_loads/"+T+"_a",{ack:{p1:now}}));
await no("会社を変える",mg(V,"yoju_loads/"+T+"_a",{vid:"v2"}));await no("日付を変える",mg(V,"yoju_loads/"+T+"_a",{d:day(1)}));await no("締めた夜を変える",mg(V,"yoju_loads/"+OLD+"_o",{at:"1"}));await no("ほかの会社の搬入を変える",mg(V2,"yoju_loads/"+T+"_a",{at:"1"}));await no("揚重業者が中身を変える",mg(C,"yoju_loads/"+T+"_a",{at:"1"}));

console.log("--- 揚重業者の記録");
await yes("揚重業者が置いた記録を付ける(はじめて)",mg(C,"yoju_marks/"+T+"_a",{...mark,vid:"v1"}));await yes("続けて付ける・取り消す・荷受けを確かめる",mg(C,"yoju_marks/"+T+"_a",{d:T,vid:"v1",st:{p1:deleteField(),p3:"d|1|mxyntmyf|w1|40|EV2前|数が足りない"},rc:{i1:"mxyntmyf|w1|100"},cack:"mxyntmyf|w1",w:{w1:"東京揚重\t山田"}}));
await no("記録の記号に、おかしな文字を入れる",mg(C,"yoju_marks/"+T+"_a",{st:{"<img>":"o"}}));await no("だれの記号に、おかしな文字を入れる",mg(C,"yoju_marks/"+T+"_a",{w:{'"x"':"会社"}}));
await no("ちがう会社の記録として付ける",mg(C,"yoju_marks/"+T+"_z",{...mark,vid:"v1"}));await no("ない搬入に付ける",mg(C,"yoju_marks/"+T+"_none",{...mark,vid:"v1"}));await no("会社をあとから変える",mg(C,"yoju_marks/"+T+"_a",{vid:"v2"}));await no("締めた夜に付ける",mg(C,"yoju_marks/"+OLD+"_o",{st:{p2:"o"}}));
await no("搬入業者が置いた記録を付ける",mg(V,"yoju_marks/"+T+"_a",{st:{p1:"o"}}));await no("止めた揚重業者が付ける",mg(BC,"yoju_marks/"+T+"_a",{st:{p1:"o"}}));await no("揚重業者が記録の文書を消す",del(C,"yoju_marks/"+T+"_a"));
await yes("搬入業者が自社の記録を読む",all(V,"yoju_marks",own("v1")));await no("ほかの会社の記録を読む",all(V2,"yoju_marks",own("v1")));await no("ほかの会社の記録を1件読む",get(V2,"yoju_marks/"+T+"_a"));await yes("揚重業者が全部読む",all(C,"yoju_marks"));

console.log("--- 搬入を消す");
await no("揚重業者が始めた搬入を消す",del(V,"yoju_loads/"+T+"_b"));await no("始めた搬入の記録を消す",del(V,"yoju_marks/"+T+"_b"));await no("ほかの会社の搬入を消す",del(V2,"yoju_loads/"+T+"_n"));await no("揚重業者が搬入を消す",del(C,"yoju_loads/"+T+"_n"));
await yes("始めていない搬入を消す",del(V,"yoju_loads/"+T+"_n"));{const b=writeBatch(V);b.delete(doc(V,"yoju_loads/"+T+"_c"));b.delete(doc(V,"yoju_marks/"+T+"_c"));await yes("取り消して空になった記録と一緒に消す",b.commit())}
await no("締めた夜の搬入を消す",del(V,"yoju_loads/"+OLD+"_o"));

console.log("--- 締めた夜・回数・在庫");
await yes("揚重業者が締めた夜を1件読む",get(C,"yoju_old/"+OLD+"_v1"));await yes("揚重業者が、記録のない夜を読む(空)",get(C,"yoju_old/"+OLD+"_v9"));await yes("自社の締めた夜を読む",get(V,"yoju_old/"+OLD+"_v1"));await no("ほかの会社の締めた夜を読む",get(V2,"yoju_old/"+OLD+"_v1"));await no("締めた夜の一覧を読む",all(C,"yoju_old"));
await no("揚重業者が締めた夜を変える",mg(C,"yoju_old/"+OLD+"_v1",{l:{x:"1"}}));await no("搬入業者が締めた夜を変える",mg(V,"yoju_old/"+OLD+"_v1",{l:{x:"1"}}));
await yes("揚重業者が回数を読む",get(C,"yoju_rolls/last"));await no("搬入業者が回数を読む",get(V,"yoju_rolls/last"));await no("揚重業者が回数を変える",mg(C,"yoju_rolls/last",{d:T}));
await yes("自社の在庫を読む",get(V,"yoju_stock/v1"));await yes("まだない自社の在庫を読む(空)",get(Y,"yoju_stock/x2"));await no("ほかの会社の在庫を読む",get(V2,"yoju_stock/v1"));await no("揚重業者が在庫を読む",get(C,"yoju_stock/v1"));
await yes("棚卸しを記録する",mg(VB,"yoju_stock/v1",{f:{30:{k1:{q:90,cd:T}}},logs:[{at:now}],last:T,df:1}));await yes("お知らせの「見ました」",mg(V,"yoju_stock/v1",{nw:{a:deleteField()}}));await yes("はじめての棚卸し",mg(Y,"yoju_stock/x2",{f:{30:{k:{n:"x",q:1}}},logs:[],last:T,df:0}));
await no("締めた日を変える",mg(V,"yoju_stock/v1",{to:T}));await no("揚重の記録(h)を変える",mg(V,"yoju_stock/v1",{h:{[T]:"9"}}));await no("ほかの会社の在庫を変える",mg(V2,"yoju_stock/v1",{df:0}));await no("在庫を消す",del(V,"yoju_stock/v1"));
await yes("管理者が夜を締める(まとめて書く)",runTransaction(A,async tr=>{for(const p of ["yoju_stock/v1","yoju_rolls/last","yoju_rolls/"+T.slice(0,7)])await tr.get(doc(A,p));tr.set(doc(A,"yoju_old/"+OLD+"_v1"),{d:OLD,vid:"v1",l:{y:"{}"}},{merge:true});tr.set(doc(A,"yoju_rolls/"+T.slice(0,7)),{d:{[OLD]:"{}"}},{merge:true});tr.set(doc(A,"yoju_rolls/last"),{d:OLD},{merge:true});tr.set(doc(A,"yoju_stock/v1"),{to:OLD},{merge:true});tr.set(doc(A,"yoju_vendors/v1"),{up:OLD},{merge:true});tr.delete(doc(A,"yoju_loads/"+OLD+"_o"));tr.delete(doc(A,"yoju_marks/"+OLD+"_o"))}));

console.log("--- NRボックスのデータ");
for(const [k,db] of [["夜間揚重の搬入業者",V],["夜間揚重の揚重業者",C]]){await no(k+"が、NRボックスの業者の一覧を読む",all(db,"vendors"));await no(k+"が、NRボックスの確定を読む",get(db,"confirmed/"+T));await no(k+"が、NRボックスの設定を読む",get(db,"config/main"))}
await yes("管理者が、NRボックスの階とEVの設定を写すために読む",get(A,"config/main"));
await env.cleanup();
console.log(ng?"NG "+ng+"件 / "+n+"件":"すべてOK("+n+"件)");if(ng)process.exitCode=1;
