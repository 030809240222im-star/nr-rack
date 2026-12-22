// 夜間揚重の試験の道具: ページを配る小さなサーバー・端末(スマホの大きさの画面)・画面からのはみ出しの調べ
const fs = require("fs"), path = require("path"), http = require("http"), { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..", "..");
exports.ROOT = ROOT;
exports.QR = fs.readFileSync(path.join(ROOT, "tests", "lib", "qrcode.min.js"), "utf8");
/* change: ページを配る前に書きかえる(エミュレーターにつなぐときに使う) */
exports.serve = (port, change) => new Promise(done => {
  const s = http.createServer((q, a) => {
    let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/nr-rack/, ""));
    if (!f.startsWith(ROOT)) { a.writeHead(403); return a.end() }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    if (!fs.existsSync(f)) { a.writeHead(404); return a.end() }
    let b = fs.readFileSync(f);
    if (change && f.endsWith(".html")) b = change(path.relative(ROOT, f), b.toString("utf8"));
    a.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html; charset=utf-8" : f.endsWith(".js") ? "text/javascript" : f.endsWith(".png") ? "image/png" : "application/octet-stream" });
    a.end(b);
  }).listen(port, () => done(s));
});
/* CHROME_PATH: 決まった Chrome を使うとき(なければ playwright の Chromium) */
exports.open = async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {});
  const watch = p => {
    p.errs = []; p.on("pageerror", e => p.errs.push("PAGEERR " + e.message));
    p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|Could not reach Cloud Firestore backend/.test(m.text())) p.errs.push("CONSOLE " + m.text().slice(0, 300)) });
    return p;
  };
  const mk = async o => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: "ja-JP", timezoneId: "Asia/Tokyo", ...o });
    await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    return watch(await c.newPage());
  };
  return { b, mk, watch };
};
/* 画面の右にはみ出した部品 */
exports.wide = p => p.evaluate(() => {
  const w = document.documentElement.clientWidth, o = [];
  document.querySelectorAll("#top *,#tabbar *,#app *").forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1 && !e.closest("svg") && !e.closest(".scroll") && !e.closest("#tabs")) o.push(e.tagName + "." + (e.getAttribute("class") || "") + " " + Math.round(r.right)) });
  return document.documentElement.scrollWidth > w || o.length ? { w, scroll: document.documentElement.scrollWidth, o: o.slice(0, 8) } : null;
});
