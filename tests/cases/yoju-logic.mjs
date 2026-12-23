// 夜間揚重: 計算の試験(yoju/index.html の最初の <script> をそのまま読み込む)
import fs from "node:fs"; import vm from "node:vm"; import assert from "node:assert/strict";
const f = new URL("../../yoju/index.html", import.meta.url).pathname;
const src = /<script>\n([\s\S]*?)<\/script>/.exec(fs.readFileSync(f, "utf8"))[1];
const c = { console }; vm.createContext(c); vm.runInContext(src, c);
const J = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const eq = (a, b, m) => { assert.deepEqual(J(a), b, m); console.log("OK", m) };
const cfg = c.yjCfg({});
eq(c.yjNum("１,２００"), 1200, "全角・カンマつきの数を読む");
eq([c.yjNum(""), c.yjNum("-5"), c.yjNum("abc")], [0, 0, 0], "空・マイナス・文字は0");
eq(c.yjFmt(1234567), "1,234,567", "3けた区切り");
eq(c.yjToday(cfg, new Date(2026, 11, 23, 2, 0)), "2026-12-22", "深夜2時は前の日の夜");
eq(c.yjToday(cfg, new Date(2026, 11, 23, 6, 0)), "2026-12-23", "朝6時からは新しい日");
eq(c.yjAdd("2026-12-31", 1), "2027-01-01", "年をまたぐ");
eq(c.yjSplit(800, 6), [134, 134, 133, 133, 133, 133], "等分して合計が合う");
eq(c.yjCfg({ evn: 2, places: "" }).allPlaces, ["EV1前", "EV2前"], "場所の候補: EV前は自動");
eq(c.yjCfg({ fmin: 10, fmax: 3 }).fmax, 10, "上と下の階が逆でもこわれない");
const cf = c.yjCfg({ evn: 3, ev: { 1: [1, 20], 2: [1, 62] }, ns: { 2: "13,14,30-32" } });
eq(c.yjEvs(13, cf), [1, 3], "停まるEV: 不停止階を外す"); eq(c.yjEvs(31, cf), [3], "停まるEV: 範囲と不停止階");
// 1回の搬入に何種類も
const L = { d: "2026-12-22", vid: "a", vn: "A", at: "21:00", car: "4t", made: "1", items: { m1: { name: "石膏ボード", unit: "枚", total: 800, memo: "", n: 0 }, m2: { name: "ビス", unit: "箱", total: 40, memo: "われもの", n: 1 } },
  parts: { p1: { m: "m1", f: 10, p: "EV1前", q: 300, n: 0 }, p2: { m: "m1", f: 12, p: "北側", q: 200, n: 1 }, p3: { m: "m2", f: 12, p: "北側", q: 40, n: 2 } } };
eq([c.yjLeft(L, "m1"), c.yjLeft(L, "m2")], [300, 0], "のこりは種類ごとに出る"); eq(c.yjLefts(L).map(i => [i.name, i.left]), [["石膏ボード", 300]], "行き先が決まっていない種類");
eq(c.yjParts(L).map(p => p.f), [12, 12, 10], "階の上から並ぶ"); eq(c.yjParts(L, "m2").length, 1, "種類ごとの行き先");
eq([c.yjTimeKey("01:00", cfg) > c.yjTimeKey("23:00", cfg), c.yjFmtTime("01:00", cfg), c.yjFmtTime("21:05", cfg)], [true, "翌1:00", "21:05"], "翌1時は23時のあと");
// 貼り付け
eq(c.yjParseList("石膏ボード 12.5mm 800枚\n軽鉄スタッド\t1,200\t本\n・ビス 3.5×32　４０箱\n品名\t数量\t単位\n養生シート", cfg.units).map(x => [x.name, x.total, x.unit]),
  [["石膏ボード 12.5mm", 800, "枚"], ["軽鉄スタッド", 1200, "本"], ["ビス 3.5×32", 40, "箱"], ["養生シート", 0, ""]], "ExcelやLINEの一覧を貼り付けて読む");
const L2 = { ...J(L), vid: "b", vn: "B", at: "01:00", items: { k: { name: "ダクト", unit: "本", total: 20, memo: "", n: 0 } }, parts: { p1: { m: "k", f: 12, p: "EV1前", q: 20, n: 0 } }, st: { p1: { k: "diff", q: 18, p: "廊下", why: "場所がふさがっていた", at: "2026-12-22T13:00:00Z", by: "揚重", co: "東京揚重" } }, rc: { k: { q: 18, at: "2026-12-22T12:00:00Z" } } };
const all = { x: L, y: L2 }, F = c.yjFloors(all, ["x", "y"], cfg);
eq(F.map(z => [z.f, z.done, z.total, z.diff]), [[12, 1, 3, 1], [10, 0, 1, 0]], "階ごとの数"); eq(F[0].spots.map(s => s.p), ["EV1前", "北側"], "場所は設定の順");
eq(F[0].spots[1].groups.map(g => [g.vid, g.items.map(i => i.it.name)]), [["a", ["石膏ボード", "ビス"]]], "同じ場所の種類は会社ごとにまとまる");
const S = c.yjStat([L, L2]); eq([S.del, S.kinds, S.jobs, S.done, S.diff, S.left, S.rc, S.vn], [2, 3, 4, 1, 1, 1, 1, 2], "進み具合の集計");
eq(c.yjIssues(L2).map(x => x.text), ["20本のうち、下ろしたのは 18本 でした(2本 足りません)", "20本のうち 18本 を置きました(2本 足りません)。指定の「EV1前」ではなく「廊下」に置きました。理由: 場所がふさがっていた"], "ちがいの文");
eq(c.yjIssues({ ...L2, ack: { p1: "2026-12-22T14:00:00Z" } }).map(x => x.seen), [false, true], "見ましたの判定");
const B = J(L); B.items.m1.total = 750; B.parts.p1.q = 250; delete B.parts.p2; B.items.m3 = { name: "接着剤", unit: "缶", total: 5, memo: "", n: 2 };
eq(c.yjChange(L, B), ["石膏ボード 総数 800枚→750枚", "接着剤 5缶 を追加", "石膏ボード 12階 北側 200枚 を取りやめ", "石膏ボード 10階 EV1前 300枚→250枚"], "変更の文"); eq(c.yjChange(L, L), [], "変わらなければ空");
eq(c.yjText(all, ["x", "y"], cfg, "12月22日(火)の夜").split("\n").slice(0, 7), ["【夜間揚重】12月22日(火)の夜", "", "■荷受け", "21:00 A 4t", "  石膏ボード 800枚", "  ビス 40箱(注意: われもの)", "翌1:00 B 4t"], "文字の揚重表");

// ---- 揚重の回数 ----
const mk = (d, vid, q, o = {}) => ({ d, vid, vn: vid.toUpperCase(), items: { i: { name: "ボード", unit: "枚", total: q, memo: "", n: 0 } }, parts: { p: { m: "i", f: 5, p: "コア", q, n: 0 } }, st: { p: { k: "ok", q, p: "コア", at: d, co: "揚重X" } }, ...o });
const R1 = c.yjRoll([mk("2026-12-01", "a", 100), mk("2026-12-01", "a", 50), mk("2026-12-01", "b", 10, { st: {} })]);
eq([R1.v.a.n, R1.v.a.car, R1.v.b.n, R1.v.b.car], [2, 2, 0, 1], "トラック1台分の搬入を置いたら1回。1つも置いていなければ0回");
eq(c.yjRoll([mk("2026-12-01", "a", 70, { st: { p: { k: "ok", at: "x", co: "揚重X", by: "山田" } } })]).stock.a[5][c.yjItKey("ボード", "枚")], { n: "ボード", u: "枚", q: 70, p: "コア" }, "予定どおりの記録(数と場所なし)は、予定の数と場所で入る");
eq([c.yjBy({ co: "東京揚重", by: "山田" }), c.yjBy({ co: "管理者", by: "" }), c.yjBy({ co: "A", by: "A" })], ["東京揚重 山田", "管理者", "A"], "だれの記録か");
eq(R1.stock, { a: { 5: { [c.yjItKey("ボード", "枚")]: { n: "ボード", u: "枚", q: 150, p: "コア" } } } }, "置いた材料が在庫になる");
eq([R1.c["揚重X"].dn, Object.keys(R1.c["揚重X"].v)], [2, ["a"]], "揚重業者ごとの件数");
const M = c.yjMonth({ "2026-12-01": R1, "2026-12-02": c.yjRoll([mk("2026-12-02", "a", 5)]), "2026-11-30": c.yjRoll([mk("2026-11-30", "a", 5)]) }, "2026-12");
eq([M.by.a.n, M.by.a.nt, M.by.a.car, M.by.b.n], [3, 2, 3, 0], "月ごと: 回数と夜の数(ほかの月は入らない)");
eq(c.yjMonthsBack("2027-02", 6), ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"], "6か月さかのぼる");

// ---- 締め・在庫・棚卸し ----
const mg = (t, p) => { t = t && typeof t === "object" && !Array.isArray(t) ? t : {}; for (const k in p) { const v = p[k]; if (v && v.$op === "del") delete t[k]; else if (v && typeof v === "object" && !Array.isArray(v)) t[k] = mg(t[k], v); else t[k] = v } return t };
const db = {}; const put = w => { for (const [p, x] of w) if (x === null) delete db[p]; else db[p] = mg(J(db[p] || {}), J(x)) };
const K = c.yjItKey("ボード", "枚"), q = () => ((((db["stock/a"] || {}).f || {})[5] || {})[K] || {}).q;
const N1 = [mk("2026-12-01", "a", 100)], N2 = [mk("2026-12-02", "a", 200)], N3 = [mk("2026-12-03", "a", 50)]; const O = a => Object.fromEntries(a.map((x, i) => [x.d + "_" + i, x]));
put(c.yjSettle("2026-12-01", O(N1), db)); eq([q(), db["rolls/last"].d, db["stock/a"].to, db["stock/a"].h, db["vendors/a"]], [100, "2026-12-01", "2026-12-01", { "2026-12-01": "1,1,1,1" }, { up: "2026-12-01" }], "1晩を締めると在庫・回数・業者のカレンダーに入る");
{ const n = { x1: mk("2026-12-01", "a", 100), x2: mk("2026-12-01", "b", 9, { st: { p: { k: "diff", q: 7, p: "コア", at: "2026-12-01T13:00:00Z" } } }) }, w = J(c.yjSettle("2026-12-01", n, {}, true, 5)), f = k => w.filter(x => x[0].startsWith(k));
  eq([f("old/").map(x => [x[0], Object.keys(x[1].l)]), f("loads/")], [[["old/2026-12-01_a", ["x1"]], ["old/2026-12-01_b", ["x2"]]], [["loads/x1", null], ["loads/x2", null]]], "本番では、細かい記録を会社ごとの文書に移して、いつも読む入れ物から消す");
  eq(f("stock/b")[0][1].nw, { x2_p: { d: "2026-12-01", n: "ボード", f: 5, p: "コア", t: "9枚のうち 7枚 を置きました(2枚 足りません)", at: "2026-12-01T13:00:00Z" } }, "見ていない「ちがい」は、締めたあとも業者に残る");
  eq(J(c.yjNews({ a: { d: "2026-10-01" }, b: { d: "2026-11-30" } }, {}, "2026-12-01")), { a: { $op: "del" } }, "30日たった「ちがい」は消える");
  const h = {}; for (let i = 0; i < 131; i++) h[c.yjAdd("2026-01-01", i)] = "1,1,1,1"; const hh = J(c.yjHist(h, "2026-12-01", { car: 2, k: 3, j: 4, dn: 4 })); eq([hh["2026-12-01"], Object.keys(hh).length, hh["2026-01-01"], hh["2026-01-02"]], ["2,3,4,4", 3, { $op: "del" }, { $op: "del" }], "業者のカレンダーは130晩だけ残す"); }
eq(c.yjSettle("2026-12-01", O(N1), db), null, "同じ夜は二重に締めない(2人が同時に開いても1回だけ)");
// 12/2 と 12/3 はまだ締めていない。アプリの数は 100+200+50=350。数えたら 300 だった
put([["stock/a", c.yjCount(db["stock/a"], [{ f: 5, k: K, n: "ボード", u: "枚", p: "コア", a: 350, b: 300 }], "2026-12-03", "管理者", "t")]]);
eq(c.yjStockList(c.yjStockAdd(db["stock/a"].f, c.yjRoll([...N2, ...N3]).stock.a)).map(x => x.q), [300], "棚卸し: まだ締めていない夜の分があっても、数えた数になる");
put(c.yjSettle("2026-12-02", O(N2), db)); put(c.yjSettle("2026-12-03", O(N3), db)); eq(q(), 300, "あとから締めても、数えた数のまま");
eq([db["stock/a"].last, db["stock/a"].df, db["stock/a"].logs[0].it[0]], ["2026-12-03", 1, { f: 5, n: "ボード", u: "枚", a: 350, b: 300 }], "棚卸しの差が記録に残る");
put([["stock/a", c.yjCount(db["stock/a"], [{ f: 5, k: K, n: "ボード", u: "枚", p: "コア", a: 300, b: 0 }], "2026-12-04", "管理者", "t")]]); eq([q(), c.yjStockList(db["stock/a"].f)], [0, []], "0を入れると一覧から消える");
put(c.yjResettle("2026-12-02", N2, [mk("2026-12-02", "a", 260)], db)); eq(q(), 0, "数えて0にしたあとで前の夜の記録を足しても、0のまま"); put(c.yjResettle("2026-12-02", [mk("2026-12-02", "a", 260)], N2, db));
// まだ締めていない分をぜんぶ使ったとき
const db2 = { "rolls/last": { d: "2026-12-01" } }; const g2 = [mk("2026-12-02", "a", 200)];
let s2 = mg({}, J(c.yjCount(undefined, [{ f: 5, k: K, n: "ボード", u: "枚", p: "コア", a: 200, b: 0 }], "2026-12-02", "", "t"))); eq(c.yjStockList(c.yjStockAdd(s2.f, c.yjRoll(g2).stock.a)), [], "締める前に使い切っても0になる");
s2 = mg(s2, J(c.yjSettle("2026-12-02", O(g2), { ...db2, "stock/a": s2 }).find(x => x[0] === "stock/a")[1])); eq(c.yjStockList(s2.f), [], "締めたあとも0のまま");
// 締めた夜を直す
put(c.yjSettle("2026-12-05", O([mk("2026-12-05", "a", 80, { st: {} })]), db)); eq([db["rolls/2026-12"].d["2026-12-05"].v.a.n, q() || 0], [0, 0], "置いた記録がない夜は0回");
put(c.yjResettle("2026-12-05", [mk("2026-12-05", "a", 80, { st: {} })], [mk("2026-12-05", "a", 80)], db)); eq([db["rolls/2026-12"].d["2026-12-05"].v.a.n, q()], [1, 80], "あとから管理者が直すと、回数と在庫も直る");
put([["stock/a", c.yjCount(db["stock/a"], [{ f: 5, k: K, n: "ボード", u: "枚", p: "コア", a: 80, b: 30 }], "2026-12-08", "", "t")]]);
put(c.yjResettle("2026-12-05", [mk("2026-12-05", "a", 80)], [mk("2026-12-05", "a", 80, { st: { p: { k: "diff", q: 70, p: "コア" } } })], db)); eq(q(), 30, "あとで数えた材料は、前の夜を直しても数えた数のまま");
eq(J(c.yjResettle("2026-12-05", [mk("2026-12-05", "a", 80)], [], {}, 9)).find(x => x[0] === "rolls/last")[1], { v: 9 }, "直したときは、ほかの端末が読み直す目印を付ける"); const rw = c.yjResettle("2026-12-05", [mk("2026-12-05", "a", 80)], [mk("2026-12-05", "a", 80, { st: { p: { k: "diff", q: 70, p: "コア" } } })], db).find(x => x[0] === "stock/a")[1]; eq(rw.f, {}, "変えない階の入れ物は作らない(空の入れ物を送ると、その階の在庫が消えるため)");
put(c.yjResettle("2026-12-01", N1, [], db)); eq(db["rolls/2026-12"].d["2026-12-01"], undefined, "その夜の搬入をぜんぶ消すと、回数も消える");
const big = { f: { 1: {} } }; for (let i = 0; i < 1600; i++) big.f[1]["k" + i] = { n: "x" + i, u: "", q: 1, p: "", d: "2026-01-" + String(i % 28 + 1).padStart(2, "0") };
const bg = mg(J(big), J(c.yjStockPut(big, c.yjRoll(N1).stock.a, "2026-12-01"))); eq(Object.values(bg.f).reduce((a, x) => a + Object.keys(x).length, 0), 1500, "品目が増えすぎたら古いものから外す");
eq(c.yjCsv([["a,b", 'c"d'], [1, null]]), "\ufeff\"a,b\",\"c\"\"d\"\r\n1,", "CSVの書き方");
eq(c.yjCsv([["=1+1", "-10℃用", "@x", -5, "普通"]]).slice(1), "'=1+1,'-10℃用,'@x,-5,普通", "CSV: 数式として動く文字で始まる入力は、文字のままにする");
eq([c.yjIdOk("loads", "2026-12-23_abc-1"), c.yjIdOk("loads", "2026-12-23_<b>"), c.yjIdOk("vendors", "x y")], [true, false, false], "文書のIDは、英数字と _ - だけを通す");
eq(c.yjCleanLoad({ d: "2026-12-23", vid: "v", vn: "会社", at: "21:00", items: { a: { name: "材料", unit: "枚", total: 5, n: 0 }, "<b>": { name: "x" }, c: null }, parts: { p: { m: "a", f: "30", q: 5 } }, st: { p: { k: "ok", at: "x" } }, evil: 1 }),
  { d: "2026-12-23", vid: "v", vn: "会社", made: "", at: "21:00", car: "", items: { a: { name: "材料", unit: "枚", total: 5, memo: "", n: 0 } }, parts: { p: { m: "a", f: 30, p: "", q: 5, n: 0 } }, st: { p: { k: "ok", ev: null, at: "x", co: "", by: "" } } }, "受け取った搬入の形をそろえる");
console.log("計算の試験 すべてOK");
