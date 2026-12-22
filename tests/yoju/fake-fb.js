// 偽の Firebase(画面側)。データはテスト(Node)側のサーバー役 1つを、全部の端末で共有する
/* 3つのURLから別々に読み込まれるので、ログイン中の人は sessionStorage から読む。NRボックス(名前なしの部品)の人は window.__NRU */
const S=()=>sessionStorage.__U?JSON.parse(sessionStorage.__U):null;const me=()=>{const c=S();return c&&{uid:c.uid,email:c.email,emailVerified:c.emailVerified}};const acb=[];
const wrap=u=>{if(u){u.getIdToken=async()=>"t"}return u};
function setU(u){if(u)sessionStorage.__U=JSON.stringify(u);else delete sessionStorage.__U;const c=wrap(u);acb.forEach(f=>f(c))}
const err=c=>{const e=new Error(c);e.code=c;return e};
export function initializeApp(c,n){return {c,n:n||""}} export function onLog(){}
export function getAuth(a){return a.n?{get currentUser(){return wrap(S())},authStateReady:async()=>{}}:{currentUser:window.__NRU||null,authStateReady:async()=>{}}}
export const initializeAuth=getAuth,indexedDBLocalPersistence={},browserLocalPersistence={};
export function onAuthStateChanged(a,cb){acb.push(cb);setTimeout(()=>cb(wrap(S())),0)}
export async function updateCurrentUser(a,u){setU({uid:u.uid,email:u.email,emailVerified:u.emailVerified,displayName:u.displayName||""})}
export class GoogleAuthProvider{setCustomParameters(){}}
export async function signInWithPopup(){const u=window.__G;setU({uid:u.uid,email:u.email,emailVerified:true,displayName:u.name||""})}
export async function signInWithEmailAndPassword(a,e,p){const r=await window.__srv("login",e,p);if(r.error)throw err(r.error);setU(r)}
export async function createUserWithEmailAndPassword(a,e,p){const r=await window.__srv("signup",e,p);if(r.error)throw err(r.error);setU(r);return {user:r}}
export async function sendPasswordResetEmail(){} export async function sendEmailVerification(){}
export async function signOut(){setU(null)}
export async function terminate(){window.__TERM=true}
export function initializeFirestore(){return {}} export function persistentLocalCache(){return {}} export function persistentSingleTabManager(){return {}}
export function deleteField(){return {__del:1}} export function documentId(){return "__id"}
export function where(f,op,v){return {f,op,v}} export function query(c,...w){return {c:c.c,w:[...(c.w||[]),...w]}}
export function collection(f,c){return {c,w:[]}} export function doc(f,a,b){const [c,id]=b?[a,b]:a.split("/");return {c,id}}
const cl=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const snapD=(id,d)=>({id,exists:()=>!!d,data:()=>cl(d)});
export async function getDoc(r){const x=await window.__srv("get",me(),r.c,r.id);if(x.error)throw err(x.error);return snapD(r.id,x.d)}
export const getDocFromServer=getDoc;
export async function getDocsFromServer(q){const x=await window.__srv("list",me(),q.c,q.w||[],1);if(x.error)throw err(x.error);return {docs:x.l.map(([id,d])=>snapD(id,d))}}
const chk=d=>{if(/__UNDEF/.test(JSON.stringify(d,(k,v)=>v===undefined?"__UNDEF":v)))throw err("invalid-argument")};
export async function setDoc(r,d,o){chk(d);const x=await window.__srv("set",me(),r.c,r.id,d,!!(o&&o.merge));if(x.error)throw err(x.error)}
export async function deleteDoc(r){const x=await window.__srv("del",me(),r.c,r.id);if(x.error)throw err(x.error)}
/* まとめて書く(全部できるか、全部できないか) */
export function writeBatch(){const wr=[];return {set:(r,d,o)=>{chk(d);wr.push(["set",r.c,r.id,d,!!(o&&o.merge)])},delete:r=>{wr.push(["del",r.c,r.id])},commit:async()=>{const x=await window.__srv("commit",me(),[],wr);if(x.error)throw err(x.error)}}}
/* 本物と同じく、読んだあとに誰かが書いていたら最初からやり直す */
export async function runTransaction(f,fn){for(let i=0;i<5;i++){const rd=[],wr=[];const t={get:async r=>{const x=await window.__srv("get",me(),r.c,r.id);if(x.error)throw err(x.error);rd.push([r.c,r.id,x.v||0]);return snapD(r.id,x.d)},set:(r,d,o)=>{chk(d);wr.push(["set",r.c,r.id,d,!!(o&&o.merge)])},delete:r=>{wr.push(["del",r.c,r.id])}};
  const out=await fn(t);const x=await window.__srv("commit",me(),rd,wr);if(x.error==="aborted")continue;if(x.error)throw err(x.error);return out}throw err("aborted")}
/* 画面への自動更新: 変わった文書だけを、大きさ(4KBごと)で数えてサーバー役に知らせる */
const u4=o=>Math.max(1,Math.ceil(new TextEncoder().encode(JSON.stringify(o)).length/4096));
const L=[];(window.__PU=window.__PU||[]).push(()=>L.forEach(f=>f()));window.__push=()=>window.__PU.forEach(f=>f());
export function onSnapshot(r,cb,er){let last=null,prev=null,dead=false,busy=false,more=false;const f=async()=>{if(dead||window.__TERM)return;if(busy){more=true;return}busy=true;const first=last===null?1:0;const x=r.id!==undefined?await window.__srv("get",me(),r.c,r.id,first):await window.__srv("list",me(),r.c,r.w||[],first);busy=false;if(dead)return;if(x.error){dead=true;er&&er(err(x.error));return}
  delete x.v;const now=r.id!==undefined?{[r.id]:JSON.stringify(x.d)}:Object.fromEntries(x.l.map(([i,d])=>[i,JSON.stringify(d)]));
  if(prev){let n=0;for(const i in now)if(now[i]!==prev[i])n+=now[i]?u4(JSON.parse(now[i])):1;for(const i in prev)if(!(i in now))n++;if(n)window.__srv("rt",r.c,n)}prev=now;
  const k=JSON.stringify(x);if(k!==last){last=k;if(r.id!==undefined)cb(snapD(r.id,x.d));else cb({docs:x.l.map(([id,d])=>({id,data:()=>cl(d)}))})}if(more){more=false;f()}};L.push(f);f();return()=>{dead=true}}
