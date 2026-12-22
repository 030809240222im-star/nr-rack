// 試験のサーバー役(その1): 偽の Firebase(fake-fb.js)とサーバー役(srv.js)。Java もインターネットも要らない。
// srv.js のルールの判定は、tools/make-rules.py の YOJU を JavaScript に書き写したもの。ルールを変えたら、srv.js も直す
const fs = require("fs"), path = require("path"), { serve, QR } = require("./lib.js"), S = require("./srv.js");
const FAKE = fs.readFileSync(path.join(__dirname, "fake-fb.js"), "utf8");
module.exports = port => {
  let web; const users = {};
  const me = email => { const a = S.AC[email]; return { uid: a.uid, email, emailVerified: a.emailVerified } };
  return {
    real: false, DB: S.DB, admins: ["admin@example.com", "admin2@example.com"], url: "http://localhost:" + port + "/nr-rack/yoju/", USE: S.USE, deny: S.deny, by: S.by, closed(on) { S.state.closed = on },
    async start() { web = await serve(port) }, async stop() { web.close() }, async sync() { },
    async seed(c, id, d) { (S.DB[c] = S.DB[c] || {})[id] = d },
    async account(email, o = {}) { S.AC[email] = { uid: "u_" + email.split("@")[0], email, emailVerified: !!o.verified, displayName: o.name || "", pw: "secret12" }; return "u_" + email.split("@")[0] },
    async page(p) {
      await p.context().route("https://www.gstatic.com/firebasejs/**", r => r.fulfill({ contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: FAKE }));
      await p.context().route("https://cdn.jsdelivr.net/**", r => r.fulfill({ contentType: "text/javascript", body: QR }));
      await p.exposeFunction("__srv", S.srv); S.pages.add(p);
    },
    done(p) { S.pages.delete(p) },
    /* サーバーに直接置いたあとに、開いている端末へ知らせる */
    async touch() { for (const p of S.pages) await p.evaluate(() => window.__push && window.__push()).catch(() => { }) },
    /* 同じブラウザで NRボックスにログインしている人がいることにする */
    async nrLogin(p, email) { await p.addInitScript(u => { window.__NRU = u }, { ...me(email), displayName: "" }) },
    /* 画面を通さずに、その人として直接読み書きしてみる。断られたら true */
    async refused(p, op, c, id, d, merge) { return !!(await p.evaluate(async ([op, a]) => window.__srv(op, JSON.parse(sessionStorage.__U), ...a), [op, [c, id, d, merge]])).error },
  };
};
