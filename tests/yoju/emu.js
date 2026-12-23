// 試験のサーバー役(その2): 本物の Firebase の部品(npm の firebase@10.12.2)と、手元のエミュレーター(Firestore・ログイン)。
// ルールは firestore.rules をそのまま使う。動かし方は tests/e2e/README.md
const fs = require("fs"), path = require("path"), { serve, ROOT, QR } = require("./lib.js");
const FB = fs.readFileSync(path.join(ROOT, "tests", "e2e", "fb.js"), "utf8"), CDN = "https://www.gstatic.com/firebasejs/10.12.2/";
const BASE = "http://127.0.0.1:8085/v1/projects/nr-rack/databases/default/documents/", AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/nr-rack/accounts", H = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const val = v => v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } };
const unval = x => "stringValue" in x ? x.stringValue : "integerValue" in x ? Number(x.integerValue) : "doubleValue" in x ? x.doubleValue : "booleanValue" in x ? x.booleanValue : "arrayValue" in x ? (x.arrayValue.values || []).map(unval) : "mapValue" in x ? Object.fromEntries(Object.entries(x.mapValue.fields || {}).map(([k, y]) => [k, unval(y)])) : null;
const COLS = ["loads", "marks", "old", "rolls", "stock", "vendors", "people", "blocked", "codes", "nights", "config"].map(c => "yoju_" + c);
/* 本番のページを、エミュレーターにつなぐ形に書きかえて配る */
const AE = 'connectAuthEmulator(AU,"http://127.0.0.1:9099",{disableWarnings:true});', FE = 'connectFirestoreEmulator(fs,"127.0.0.1",8085);';
function change(f, h) {
  const rep = (a, b) => { if (h.split(a).length !== 2) throw new Error("ページの形が変わったので、書きかえられません: " + a); h = h.replace(a, () => b) };
  if (f !== "index.html" && f !== path.join("yoju", "index.html")) return h;
  rep("import {initializeApp,onLog} from", "import {initializeApp,onLog,connectAuthEmulator,connectFirestoreEmulator} from");
  if (f === "index.html") rep("var fb=initializeApp(CFG.firebase),auth=getAuth(fb),fs=openStore(fb);", "var fb=initializeApp(CFG.firebase),auth=getAuth(fb),fs=openStore(fb);" + AE.replace("AU", "auth") + FE);
  else {
    rep('auth=getAuth(fb),fs=openStore(fb),booted=false,halted=false,nrUser=null;', 'auth=getAuth(fb),fs=openStore(fb),booted=false,halted=false,nrUser=null;' + AE.replace("AU", "auth") + FE + "window.__fs=fs;");
    const NRA = "var a=initializeAuth(initializeApp(CFG.firebase),{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});"; rep(NRA, NRA + AE.replace("AU", "a"));
  }
  return h;
}
module.exports = port => {
  let web; const DB = {}, admins = /adminEmails\(\) \{ return \[([^\]]*)\]/.exec(fs.readFileSync(path.join(ROOT, "firestore.rules"), "utf8"))[1].split(",").map(x => x.trim().replace(/'/g, "")).slice(0, 2);
  const list = async c => { const o = {}; let t = ""; do { const j = await fetch(BASE + c + "?pageSize=300" + (t ? "&pageToken=" + encodeURIComponent(t) : ""), { headers: H }).then(r => r.json()); (j.documents || []).forEach(d => { o[decodeURIComponent(d.name.split("/").pop())] = unval({ mapValue: { fields: d.fields || {} } }) }); t = j.nextPageToken } while (t); return o };
  return {
    real: true, DB, admins, url: "http://localhost:" + port + "/nr-rack/yoju/", nrUrl: "http://localhost:" + port + "/nr-rack/",
    async start() { web = await serve(port, change) }, async stop() { web.close() },
    async sync() { const r = await Promise.all(COLS.map(list)); COLS.forEach((c, i) => { DB[c] = r[i] }) },
    list,
    async seed(c, id, d) { const r = await fetch(BASE + c + "/" + encodeURIComponent(id), { method: "PATCH", headers: H, body: JSON.stringify({ fields: val(d).mapValue.fields }) }); if (!r.ok) throw new Error("置けません " + c + "/" + id + " " + await r.text()) },
    /* n1 は、NRボックスでも利用中の業者にしておく */
    async nrSeed() { await this.seed("approved", "u_n1", { company: "中村設備", email: "n1@c.jp", vid: "u_n1", at: "2026-11-01T00:00:00Z" }); await this.seed("members", "u_n1", { company: "中村設備", email: "n1@c.jp", at: "2026-11-01T00:00:00Z" }); await this.seed("vendors", "u_n1", { floors: { 16: { h: 6, w: 4, s: "2026-11-01" } } }) },
    async account(email, o = {}) { const uid = "u_" + email.split("@")[0].replace(/\W/g, "_"), r = await fetch(AUTH, { method: "POST", headers: H, body: JSON.stringify({ localId: uid, email, password: "secret12", emailVerified: !!o.verified, displayName: o.name || "" }) }); if (!r.ok) throw new Error("アカウントを作れません " + await r.text()); return uid },
    async page(p) {
      const js = (re, body) => p.context().route(re, r => r.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body }));
      await js(/gstatic\.com\/firebasejs\/10\.12\.2\/firebase-app\.js/, FB); await js(/gstatic\.com\/firebasejs\/10\.12\.2\/firebase-(auth|firestore)\.js/, 'export * from "' + CDN + 'firebase-app.js";'); await js(/jsdelivr/, QR);
    },
    done() { },
    /* 同じブラウザの別の画面で、本物の NRボックスのページにログインしておく */
    async nrLogin(p, email, watch) { await p.context().addInitScript(() => { try { localStorage.setItem("nr-uipref", '{"simple":false}') } catch (e) { } }); const q = watch(await p.context().newPage()); await q.goto(this.nrUrl); await q.waitForSelector("#lg-email", { timeout: 20000 }); await q.fill("#lg-email", email); await q.fill("#lg-pass", "secret12"); await q.click("#lg-go"); await q.waitForSelector("text=ログアウト", { timeout: 20000 }); return q },
    async refused(p, op, c, id, d, merge) {
      const e = await p.evaluate(async ([u, op, c, id, d, m]) => {
        const F = await import(u), fs = window.__fs;
        try {
          if (op === "get") await F.getDocFromServer(F.doc(fs, c, id));
          else if (op === "list") await F.getDocsFromServer(F.query(F.collection(fs, c), ...id.map(w => F.where(w.f, w.op, w.v))));
          else if (op === "set") await F.setDoc(F.doc(fs, c, id), d, { merge: !!m });
          else await F.deleteDoc(F.doc(fs, c, id));
          return "";
        } catch (e) { return e.code || String(e) }
      }, [CDN + "firebase-app.js", op, c, id, d, merge]);
      if (e && e !== "permission-denied") throw new Error("思わぬ失敗 " + e);
      return !!e;
    },
  };
};
