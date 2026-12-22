// サーバー役: データ・ルール(tools/make-rules.py の YOJU と同じ判定を JavaScript に書き写したもの)・使用量の計算(Enterprise 版の数え方)
const state={closed:false};/* true: ルールがまだ貼られていないとき(ぜんぶ断る) */
const DB={},VER={},AC={},pages=new Set(),deny=[];const ADM=["admin@example.com","admin2@example.com"];
const get=(c,id)=>(DB[c]||{})[id];const has=(c,id)=>!!get(c,id);const cl=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const only=(o,k)=>Object.keys(o).every(x=>k.includes(x));const aff=(a,b)=>Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).map(k=>[k,1]));
const isAdm=u=>!!u&&u.emailVerified&&ADM.includes(u.email.toLowerCase());const P=u=>get("yoju_people",u.uid);const okP=u=>!!u&&!!P(u)&&!has("yoju_blocked",u.uid);
const crew=u=>okP(u)&&P(u).role==="crew";const ven=(u,v)=>okP(u)&&P(u).role==="vendor"&&P(u).vid===v;const tx=(v,n)=>typeof v==="string"&&v.length<=n;const sz=o=>Object.keys(o||{}).length;
const opn=id=>Date.now()<Date.parse(id.split("_")[0]+"T00:00:00Z")+51*36e5;const keys=m=>isMap(m)&&!!m&&/^[\w-]*$/.test(Object.keys(m).join("")),idOk=id=>/^\d{4}-\d\d-\d\d_[\w-]{1,60}$/.test(id),mk=d=>keys(d.st||{})&&keys(d.rc||{})&&keys(d.w||{});const ld=d=>keys(d.items)&&sz(d.items)<=100&&keys(d.parts)&&sz(d.parts)<=1000&&tx(d.vn,100)&&tx(d.at,10)&&tx(d.car,100);const isMap=x=>x===undefined||(typeof x==="object"&&!Array.isArray(x));
function may(u,op,c,id,now,nx){ // op: get list create update delete
  if(state.closed)return false;const a=isAdm(u);if(!u)return false;const rd=op==="get"||op==="list";
  switch(c){
    case "yoju_admin":return rd&&a;
    case "config":return a;
    case "yoju_config":case "yoju_nights":return rd?a||okP(u):a;
    case "yoju_people":if(rd)return a||u.uid===id;if(op!=="create")return a;return a||(u.uid===id&&!has("yoju_blocked",id)&&only(nx,["role","vid","company","name","email","at","code"])&&tx(nx.company,100)&&tx(nx.name,100)&&tx(nx.email,200)&&((nx.role==="crew"&&nx.vid==="")||(nx.role==="vendor"&&(nx.vid===id||(typeof nx.code==="string"&&(get("yoju_codes",nx.code)||{}).vid===nx.vid)))));
    case "yoju_blocked":return rd?a||u.uid===id:a;
    case "yoju_codes":if(op==="get")return true;if(op==="create")return a||(ven(u,nx.vid)&&/^[A-Z0-9]{4,10}$/.test(id)&&only(nx,["vid","company","at"])&&tx(nx.company,100));return a;
    case "yoju_vendors":if(rd)return a||crew(u)||(op==="get"&&ven(u,id));if(op==="create")return a||(ven(u,id)&&u.uid===id&&only(nx,["name","tel","code","at"])&&tx(nx.name,100)&&tx(nx.tel,30)&&tx(nx.code,10));if(op==="update")return a||(ven(u,id)&&only(aff(now,nx),["tel","tana"])&&tx(nx.tel,30)&&tx(nx.tana||"",10));return a;
    case "yoju_loads":if(rd)return a||crew(u)||(!!now&&ven(u,now.vid));
      if(op==="create")return a||(ven(u,nx.vid)&&idOk(id)&&opn(id)&&only(nx,["d","vid","vn","made","at","car","items","parts"])&&nx.d===id.split("_")[0]&&ld(nx));
      if(op==="update")return a||(ven(u,now.vid)&&opn(id)&&only(aff(now,nx),["vn","at","car","items","parts","log","ack"])&&ld(nx));
      return a||(ven(u,now.vid)&&opn(id)&&!sz((get("yoju_marks",id)||{}).st)&&!sz((get("yoju_marks",id)||{}).rc));
    case "yoju_marks":if(rd)return a||crew(u)||(!!now&&ven(u,now.vid));
      if(op==="create")return a||(crew(u)&&opn(id)&&only(nx,["d","vid","st","rc","cack","w"])&&nx.vid===(get("yoju_loads",id)||{}).vid&&mk(nx));
      if(op==="update")return a||(crew(u)&&opn(id)&&only(aff(now,nx),["st","rc","cack","w"])&&mk(nx));
      return a||(!!now&&ven(u,now.vid)&&opn(id)&&!sz(now.st)&&!sz(now.rc));
    case "yoju_old":if(op==="get")return a||crew(u)||(!!now&&ven(u,now.vid));return a;
    case "yoju_rolls":return rd?a||crew(u):a;
    case "yoju_stock":if(rd)return a||ven(u,id);if(op==="create")return a||(ven(u,id)&&only(nx,["f","logs","last","df"]));if(op==="update")return a||(ven(u,id)&&only(aff(now,nx),["f","logs","last","df","nw"]));return a;
  }return false}
/* 本物と同じく、空の入れ物を送ると中身をぜんぶ消す */
const mg=(t,p)=>{t=t&&typeof t==="object"&&!Array.isArray(t)?t:{};for(const k in p){const v=p[k];if(v&&v.__del)delete t[k];else if(v&&typeof v==="object"&&!Array.isArray(v))t[k]=sz(v)?mg(t[k],v):{};else t[k]=v}return t};
const by=o=>Buffer.byteLength(JSON.stringify(o===undefined?null:o))+60;
/* 使用量(Enterprise 版): 書き込み=大きいほうの文書を1KBごと, 読み取り=読んだ量を4KBごと(一覧は、入れ物を端から端まで読む), 自動更新=届いた文書を4KBごと, ルールの確かめ=1回につき2文書 */
const USE={write:0,read:0,realtime:0,wn:0,by:{}};const add=(k,c,n)=>{USE[k]+=n;const z=USE.by[k+" "+c]=USE.by[k+" "+c]||0;USE.by[k+" "+c]=z+n};
const no=(...a)=>{deny.push(a.join(" "));return {error:"permission-denied"}};const push=()=>setTimeout(()=>pages.forEach(p=>p.evaluate(()=>window.__push&&window.__push()).catch(()=>{})),5);
const hit=(w,i,x)=>w.every(q=>q.f==="__id"?(q.op===">="?i>=q.v:q.op==="<"?i<q.v:false):x[q.f]===q.v);
function wr(u,op,c,id,d,m){const now=get(c,id);add("read","rule",isAdm(u)?0:2);
  if(op==="set"){const nx=m?mg(cl(now)||{},cl(d)):cl(d);if(!may(u,now?"update":"create",c,id,now||{},nx))return no(u.uid,"write",c,id,JSON.stringify(d).slice(0,90));if(by(nx)>1048576)return {error:"invalid-argument"};add("write",c,Math.ceil(Math.max(by(nx),now?by(now):0)/1024));(DB[c]=DB[c]||{})[id]=nx}
  else{if(!may(u,"delete",c,id,now))return no(u.uid,"delete",c,id);if(now){add("write",c,Math.ceil(by(now)/1024));delete DB[c][id]}}USE.wn++;VER[c+"/"+id]=(VER[c+"/"+id]||0)+1;return null}
async function srv(op,...a){
  if(op==="signup"){if(AC[a[0]])return {error:"auth/email-already-in-use"};const u=AC[a[0]]={uid:"u_"+a[0].split("@")[0],email:a[0],emailVerified:false,displayName:"",pw:a[1]};return {...u,pw:undefined}}
  if(op==="login"){const u=AC[a[0]];return u&&u.pw===a[1]?{...u,pw:undefined}:{error:"auth/invalid-credential"}}
  if(op==="rt"){add("realtime",a[0],a[1]);return {}}
  if(op==="commit"){const [u,rd,ws]=a;if(rd.some(([c,i,v])=>(VER[c+"/"+i]||0)!==v))return {error:"aborted"};const bk=cl(DB);
    /* ルールは、まとめて書く前の中身で確かめる(本物と同じ) */
    const pre=ws.map(([o,c,id,d,m])=>{const now=get(c,id);return o==="set"?may(u,now?"update":"create",c,id,now||{},m?mg(cl(now)||{},cl(d)):cl(d)):may(u,"delete",c,id,now)});const ng=pre.indexOf(false);if(ng>=0)return no(u.uid,"batch",ws[ng][0],ws[ng][1],ws[ng][2],JSON.stringify(ws[ng][3]||"").slice(0,90));
    const real=may;for(const [o,c,id,d,m] of ws){const now=get(c,id);add("read","rule",isAdm(u)?0:2);if(o==="set"){const nx=m?mg(cl(now)||{},cl(d)):cl(d);add("write",c,Math.ceil(Math.max(by(nx),now?by(now):0)/1024));(DB[c]=DB[c]||{})[id]=nx}else if(now){add("write",c,Math.ceil(by(now)/1024));delete DB[c][id]}USE.wn++;VER[c+"/"+id]=(VER[c+"/"+id]||0)+1}
    push();return {ok:1}}
  const [u,c,id,d,m]=a,now=get(c,id);
  if(op==="get"){const v=VER[c+"/"+id]||0,ok=may(u,"get",c,id,now);if(d!==0)add("read",c,Math.ceil(by(now)/4096)+(isAdm(u)?0:2));return ok?{d:cl(now),v}:now||c==="yoju_admin"||!/people|blocked|vendors|stock/.test(c)?no(u.uid,"get",c,id):may(u,"get",c,id,{})?{v}:no(u.uid,"get",c,id)}
  if(op==="list"){const w=id;const l=Object.entries(DB[c]||{}).filter(([i,x])=>hit(w,i,x)).sort((x,y)=>x[0]<y[0]?-1:1);
    const own=w.some(q=>q.f==="vid"&&q.op==="=="&&ven(u,q.v));if(!(isAdm(u)||(crew(u)&&/loads|marks|vendors|nights|rolls/.test(c))||(/loads|marks/.test(c)&&own)||(c==="yoju_nights"&&okP(u))))return no(u.uid,"list",c);
    if(d)add("read",c,Math.max(1,Math.ceil(Object.values(DB[c]||{}).reduce((s,x)=>s+by(x),0)/4096))+(isAdm(u)?0:2));return {l:cl(l)}}
  const e=op==="set"?wr(u,"set",c,id,d,m):wr(u,"del",c,id);if(e)return e;push();return {ok:1}}
module.exports={state,DB,AC,VER,pages,deny,srv,USE,get,cl,sz,by};
