// 夜間揚重: ほかの人の端末から、おかしな文字や形のデータが入っても、文字のまま出て、画面が止まらないか
// (ルールを通らないはずのものも、サーバーに直接置いて確かめる)
const { open } = require("../yoju/lib.js"), assert = require("assert/strict"), back = require("../yoju/sim.js")(8134);
(async () => {
  await back.start(); const { b, mk } = await open(), S = (c, id, d) => back.seed("yoju_" + c, id, d);
  const day = n => new Date(Date.now() + 3 * 36e5 + n * 864e5).toISOString().slice(0, 10), TO = new Date(Date.now() - 51 * 36e5).toISOString().slice(0, 10), OLD = day(-4), now = new Date().toISOString(), t36 = Date.now().toString(36);
  /* 部品として動いたら window.__x に番号が残る文字 */
  let k = 0; const X = t => t + ++k + `'"><img src=x onerror=window.__x=${k}><b class=evil>`, Y = t => X(t).replace(/\|/g, "");
  const v1 = await back.account("v1@a.jp"), c1 = await back.account("c1@y.jp"); await back.account(back.admins[0], { verified: true, name: X("管理") });

  // 1. おかしな文字を、全部の欄と記号に入れる
  await S("config", "main", { fmin: 1, fmax: 62, evn: 5, places: X("場所") + "\n" + X("場所"), units: X("単位") + "\n枚", ns: { 1: X("13") } });
  for (const v of [v1, "vv2", Y("v3")]) await S("vendors", v, { name: X("会社"), tel: X("090"), code: X("C"), at: X("2026"), up: X("2026-12-01"), tana: X("2026-10-01") });
  await S("people", v1, { role: "vendor", vid: v1, company: X("会社"), name: X("人"), email: X("mail"), at: now }); await S("people", c1, { role: "crew", vid: "", company: X("揚重"), name: X("人"), email: X("mail"), at: now });
  await S("people", "p9", { role: "crew", vid: "", company: X("揚重"), name: X("人"), email: X("mail"), at: now }); await S("people", Y("p"), { role: X("crew"), vid: X("v"), company: X("会社"), name: X("人"), email: X("mail"), at: now });
  const load = async (d, v, mark, bad) => {
    const id = d + "_" + (bad ? Y("L") : "L" + ++k), o = { d, vid: v, vn: X("会社"), made: now, at: X("21:00"), car: X("車"), items: {}, parts: {}, log: [{ at: now, t: X("変更"), by: X("人") }], ack: { [Y("a")]: X("x") } }, m = { d, vid: v, st: {}, rc: {}, w: { w1: X("揚重") + "\t" + X("人"), [Y("w")]: "x" } };
    for (let i = 0; i < 4; i++) {
      const mid = i === 3 ? Y("m") : "m" + i; o.items[mid] = JSON.stringify({ name: X("材料"), unit: X("枚"), total: 100, memo: X("注意"), n: i });
      for (const f of [30, 29]) { const pid = f === 29 && i === 2 ? Y("p") : "p" + i + "f" + f; o.parts[pid] = [mid, f, 40, i, Y("場所")].join("|"); if (mark && i < 3) m.st[pid] = i ? ["d", 1, t36, "w1", 30, Y("別の場所"), Y("わけ"), Y("伝言")].join("|") : "o|1|" + t36 + "|w1" }
      if (mark) m.rc[mid] = t36 + "|w1|" + (90 + i);
    }
    await S("loads", id, o); if (mark) await S("marks", id, m);
  };
  for (const v of [v1, "vv2"]) for (const [d, mark] of [[day(0), true], [day(0), false], [day(1), false], [day(-1), true]]) { await load(d, v, mark); await load(d, v, mark, true) }
  for (const d of [day(0), day(1), day(-1)]) await S("nights", d, { memo: X("案内"), at: now });
  const roll = { v: {}, c: { [X("揚重")]: { dn: 3, v: { [v1]: 1, vv2: 1 } } } }; for (const v of [v1, "vv2", "gone", Y("g")]) roll.v[v] = { nm: X("会社"), n: 1, car: 1, k: 2, j: 4, dn: 4, df: 1, sh: 1 };
  await S("rolls", "last", { d: TO, v: 1 }); await S("rolls", OLD.slice(0, 7), { d: { [OLD]: JSON.stringify(roll) } });
  for (const v of [v1, "vv2"]) {
    const f = {}, nw = {}; for (const q of ["30", "29", Y("28")]) { f[q] = {}; for (let i = 0; i < 3; i++) f[q][i ? "k" + i : Y("k")] = { n: X("材料"), u: X("枚"), p: X("場所"), q: 50, d: OLD } }
    for (const q of ["n1", Y("n")]) nw[q] = { d: OLD, f: 30, n: X("材料"), p: X("場所"), t: X("わけ"), at: now };
    await S("stock", v, { f, h: { [OLD]: "1,2,4,4" }, to: TO, last: OLD, df: 2, logs: [{ at: now, d: OLD, by: X("人"), it: [{ f: X("30"), n: X("材料"), u: X("枚"), a: 50, b: 40 }] }], nw });
    await S("old", OLD + "_" + v, { d: OLD, vid: v, l: { [OLD + "_o1"]: JSON.stringify({ d: OLD, vid: v, vn: X("会社"), at: X("21:00"), car: X("車"), made: now, items: { a: { name: X("材料"), unit: X("枚"), total: 9, memo: X("注意"), n: 0 } }, parts: { p1: { m: "a", f: 30, q: 9, n: 0, p: X("場所") }, [Y("p")]: { m: "a", f: 29, q: 9, n: 0, p: X("場所") } }, st: { p1: { k: "diff", q: 5, p: X("場所"), why: X("わけ"), memo: X("伝言"), at: now, by: X("人"), co: X("揚重"), ev: X("1") } }, rc: { a: { q: 8, at: now, by: X("人"), co: X("揚重") } }, log: [{ at: now, t: X("変更"), by: X("人") }] }) } });
  }

  // 全部の画面を順に開く
  let n = 0; const bad = [], look = async (p, where) => {
    n++; await p.waitForTimeout(120); const r = await p.evaluate(() => { const x = window.__x, e = document.querySelector("img,.evil"); delete window.__x; return { x, e: e && e.parentElement ? e.parentElement.outerHTML.slice(0, 300) : "", on: [...document.querySelectorAll("*")].filter(e => [...e.attributes].some(a => /^on/i.test(a.name))).length } });
    if (r.x || r.e || r.on) { bad.push(where); if (bad.length < 5) console.log("部品として動いた: " + where, r.e) }
  };
  const go = async (email, o) => { const p = await mk(o); await back.page(p); await p.goto(back.url); await p.fill("#lg-email", email); await p.fill("#lg-pass", "secret12"); await p.click("#lg-go"); await p.waitForSelector("#tabs button"); return p };
  const all = async (p, who) => {
    for (let mode = 0; mode < 2; mode++) {
      for (const t of await p.$$eval("#tabs button", l => l.map(x => x.dataset.k))) {
        await p.click("#tb-" + t); await look(p, who + " " + t);
        for (const s of ['.cell[data-d="' + day(0) + '"]', '.cell[data-d="' + OLD + '"]', '.cell[data-d="' + day(-1) + '"]', "[data-act=xo]", ".flr [data-act=dif]", "[data-act=tana]", "[data-act=edit]"]) if (await p.$(s)) {
          await p.click(s, { timeout: 1500 }).catch(() => { }); await look(p, who + " " + t + " " + s);
          if (s === "[data-act=edit]") { for (const i of [0, 1]) if (await p.$("[data-act=itopen] >> nth=" + i)) { await p.click("[data-act=itopen] >> nth=" + i); await look(p, who + " " + t + " 種類を開く") } if (await p.$("[data-act=back]")) await p.click("[data-act=back]") }
        }
        for (const i of [0, 1, 2]) if (await p.$("[data-act=floor] >> nth=" + i)) { await p.click("[data-act=floor] >> nth=" + i, { timeout: 1500 }).catch(() => { }); await look(p, who + " " + t + " 階") }
      }
      await p.click(".modebtn");
    }
  };
  const ps = [], pc = { viewport: { width: 1180, height: 820 }, isMobile: false, hasTouch: false };
  const A = await go(back.admins[0], pc); ps.push(A); await all(A, "管理者"); await A.click("[data-act=as][data-k=vendor]"); await all(A, "管理者(搬入業者の画面)"); await A.click("[data-act=as][data-k=admin]"); await A.click("[data-act=as][data-k=crew]"); await all(A, "管理者(揚重業者の画面)");
  const V = await go("v1@a.jp"); ps.push(V); await all(V, "搬入業者"); const C = await go("c1@y.jp"); ps.push(C); await all(C, "揚重業者");
  assert.equal(bad.length, 0, "入力された文字が部品として動いた: " + bad.join(" / ")); console.log("OK おかしな文字は、どの画面でも文字のまま出る(" + n + "か所)");

  // 2. 形のちがうデータ(数のはずが文字、文字のはずが入れ物、こわれた JSON など)が届いても、止まらない
  const J = [null, 0, -5, "", "x", [], {}, [1], { a: 1 }, true, "zzzzzzzzzzzzzz", "あ".repeat(5000)], at = i => J[i % J.length];
  for (let i = 0; i < J.length * 2; i++) {
    const x = at(i), y = at(i + 5), z = at(i + 7); await S("loads", day(0) + "_B" + i, i % 3 ? { d: day(0), vid: i % 2 ? v1 : "vv2", vn: x, at: y, car: z, made: x, items: { a: i % 4 ? JSON.stringify({ name: x, unit: y, total: z, memo: x, n: y }) : x, b: y, c: "{こわれた", e: "null" }, parts: { p: y, q: "a|30|5|0|EV1前", r: "||||||", s: x }, log: i % 2 ? [x, y] : x, ack: y } : { d: x, vid: y, vn: z, items: x, parts: y });
    await S("marks", day(0) + "_B" + i, i % 3 ? { d: day(0), vid: v1, st: { q: x, p: "d|x|zzzzzzzzzzzzzzzzzz|w|1e99", r: "o" }, rc: { a: y, b: "zzzzzzzzzzzzzzzz|w|x" }, cack: z, w: y } : { st: x, rc: y, cack: z, w: x });
  }
  await S("stock", v1, { f: { 30: { k1: "x", k2: { n: { a: 1 }, u: 5, q: "abc", p: [], d: 3 }, k3: { n: "材料", u: "枚", q: 5, p: "EV1前", d: OLD } }, 29: "x", abc: { k: 1 } }, h: { [OLD]: 5, x: {} }, to: 5, last: {}, df: "x", logs: "x", nw: { a: "x", b: { d: 5 } } });
  await S("stock", "vv2", { f: 5, logs: [null, "x", { it: "x" }, { it: [null, 5] }], nw: [], h: "x" }); await S("vendors", "vv2", { name: 5, tel: {}, at: [], up: {}, tana: 5 }); await S("nights", day(0), { memo: { a: 1 } }); await S("people", "p9", { role: 5 });
  await S("loads", day(0) + "_ok", { d: day(0), vid: v1, vn: "まとも設備", made: now, at: "23:30", car: "", items: { a: JSON.stringify({ name: "ふつうの材料", unit: "枚", total: 5, memo: "", n: 0 }) }, parts: { p: "a|41|5|0|EV1前" } });
  await back.touch(); for (const p of ps) { await p.waitForTimeout(400); await p.reload(); await p.waitForSelector("#tabs button") }
  bad.length = 0; await A.click("[data-act=as][data-k=admin]").catch(() => { }); await all(A, "管理者"); await all(V, "搬入業者"); await all(C, "揚重業者");
  const tx = async p => (await p.innerText("#app")).replace(/\s+/g, " "); if (await C.$("#tb-floor")) await C.click("#tb-floor"); const today = await C.$('#xt-' + day(0)); if (today) await today.click(); await C.waitForTimeout(200); assert.match(await tx(C), /41階/, "ふつうの搬入が見えない"); console.log("OK 形のちがうデータが混ざっても、ふつうの搬入は見えて、作業を続けられる");
  const e = ps.flatMap(p => p.errs).filter(x => !/ERR_/.test(x)); console.log("画面のエラー", [...new Set(e)].slice(0, 6)); assert.equal(e.length, 0); assert.equal(bad.length, 0);
  await b.close(); await back.stop(); console.log("おかしなデータの試験 すべてOK");
})().catch(e => { console.log("Error: " + (e.message || e)); process.exit(1) });
