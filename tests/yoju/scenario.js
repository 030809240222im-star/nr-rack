// 夜間揚重の通し試験: 管理者2人・搬入業者2人(同じ会社)・別の会社の搬入業者・揚重業者を、別々の端末として同時につなぐ。
// back(サーバー役)は sim.js(偽の Firebase)か emu.js(本物の Firebase の部品と本物のルール)。どちらでも同じ操作をする
const assert = require("assert/strict"), { open, wide } = require("./lib.js");
module.exports = async (back, after) => {
  const { DB } = back, { b, mk, watch } = await open(), pages = [], LIMIT = back.real ? 30000 : 8000, sz = o => Object.keys(o || {}).length;
  await back.start();
  const ok = (c, m) => { assert.ok(c, m); console.log("OK", m) }, wait = ms => new Promise(r => setTimeout(r, ms));
  const T = async (p, q = "#app") => (await p.innerText(q, { timeout: LIMIT })).replace(/\s+/g, " ");
  /* 画面に出るまで待つ */
  const see = async (p, re, m, q) => { for (const t = Date.now(); Date.now() - t < LIMIT;) { if (re.test(await T(p, q).catch(() => ""))) return ok(true, m); await wait(60) } console.log("いまの画面:", (await T(p, q)).slice(0, 1200)); assert.fail(m) };
  /* サーバーのデータがそうなるまで待つ */
  const till = async (f, m) => { for (const t = Date.now(); Date.now() - t < LIMIT;) { await back.sync(); let r = false; try { r = f() } catch (e) { } if (r) return ok(true, m); await wait(60) } console.log("サーバーの中身:", JSON.stringify(Object.fromEntries(Object.entries(DB).map(([c, x]) => [c, Object.keys(x)]))).slice(0, 1500)); assert.fail(m) };
  const fit = async (p, m) => { if (back.real) return; const w = await wide(p); assert.equal(w, null, m + "が画面の右にはみ出している " + JSON.stringify(w)); console.log("OK", m + ": 横にはみ出さない") };
  const dev = async (o, url) => { const p = await mk(o); await back.page(p); pages.push(p); await p.goto(url || back.url); return p };
  const login = async (p, email) => { await p.waitForSelector("#lg-email", { timeout: LIMIT }); await p.fill("#lg-email", email); await p.fill("#lg-pass", "secret12"); await p.click("#lg-go") };
  const tab = (p, k) => p.click("#tb-" + k), refused = async (...l) => { for (const x of l) if (!await back.refused(...x)) { console.log("断られなかった:", x.slice(1, 4).join(" ")); return false } return true };
  const day = n => new Date(Date.now() + 3 * 36e5 + n * 864e5).toISOString().slice(0, 10), TO = new Date(Date.now() - 51 * 36e5).toISOString().slice(0, 10);
  const pc = { viewport: { width: 1180, height: 820 }, isMobile: false, hasTouch: false };

  // 3〜6日前の夜の搬入(まだ締めていない)を、先に置いておく
  const old = async (n, vid, vn, q, done) => {
    const d = day(-n), id = d + "_old" + n + vid, t = Date.parse(d + "T13:00:00Z").toString(36);
    await back.seed("yoju_loads", id, { d, vid, vn, at: "21:00", car: "4t", made: "1", items: { i: JSON.stringify({ name: "石膏ボード 12.5mm", unit: "枚", total: q, memo: "", n: 0 }) }, parts: { p: "i|20|" + q + "|0|EV1前" } });
    if (done) await back.seed("yoju_marks", id, { d, vid, st: { p: done === "diff" ? "d|1|" + t + "|wx|" + (q - 10) + "|EV1前|数が足りない" : "o|1|" + t + "|wx" }, w: { wx: "東京揚重\t山田" } });
  };
  await old(6, "u_v1", "大成内装", 100, true); await old(4, "u_v1", "大成内装", 60, "diff"); await old(3, "u_v1", "大成内装", 30, false); await old(3, "mX", "別会社", 10, true);
  const [E1, E2] = back.admins; await back.account(E1, { verified: true, name: "管理 太郎" }); await back.account(E2, { verified: true, name: "管理 花子" });
  for (const e of ["v1@a.jp", "v2@a.jp", "c1@y.jp", "x1@b.jp", "n1@c.jp"]) await back.account(e);

  if (back.closed) {
    console.log("--- ルールをまだ貼っていないとき"); back.closed(true); const P = await dev(); await login(P, "s0@e.jp"); await P.waitForSelector("text=メールアドレスかパスワードが違います", { timeout: LIMIT }); await back.account("s0@e.jp"); await login(P, "s0@e.jp"); await see(P, /まだ準備中です。管理者が Firebase のルールを貼り直すと使えます/, "ルールを貼る前に開くと、準備中と出る");
    back.closed(false); await P.reload(); await see(P, /はじめての登録/, "貼ったあとに開き直すと、使える"); await P.close(); back.done(P); pages.pop(); back.deny.length = 0;
  }
  console.log("--- 管理者が開く・古い夜を締める");
  const A = await dev(pc), A2 = await dev(pc); await A.waitForSelector("#lg-google"); await fit(A, "ログインの画面");
  await Promise.all([login(A, E1), login(A2, E2)]); await see(A, /この夜の搬入は、入っていません/, "管理者はログインするだけで管理者の画面");
  await till(() => DB.yoju_rolls.last.d === TO, "古い夜が締められる"); await wait(500); await back.sync();
  const rl = n => JSON.parse(DB.yoju_rolls[day(-n).slice(0, 7)].d[day(-n)]), stq = v => Object.values(DB.yoju_stock[v].f).flatMap(x => Object.values(x)).reduce((a, x) => a + x.q, 0);
  ok(rl(6).v.u_v1.n === 1 && rl(4).v.u_v1.n === 1 && rl(4).v.u_v1.df === 1 && rl(3).v.u_v1.n === 0 && rl(3).v.mX.n === 1 && rl(6).c["東京揚重"].dn === 1, "業者ごとの回数になる(記録のない夜は0回)");
  ok(stq("u_v1") === 150, "2人の管理者が同時に開いても、在庫は二重に足されない(100+50=" + stq("u_v1") + "枚)");
  ok(sz(DB.yoju_loads) === 0 && sz(DB.yoju_marks) === 0 && sz(DB.yoju_old) === 4, "締めた夜の細かい記録は、会社ごとの文書に移り、いつも読む入れ物は空になる"); ok(!(DB.yoju_vendors || {}).u_v1, "登録のない業者を作らない");

  await A2.click(".modebtn"); await see(A2, /階とエレベーターの設定がまだです.*搬入業者がまだ登録していません/, "使い始めるときにすることが、管理者に出る");

  console.log("--- 登録");
  const V = await dev(); await login(V, "v1@a.jp"); await see(V, /はじめての登録/, "はじめての人は登録の画面"); await V.click("[data-k=vendor]"); await V.fill("#r-co", "大成内装"); await V.fill("#r-name", "佐藤"); await V.fill("#r-tel", "090-1111-2222"); await fit(V, "登録の画面"); await V.click("[data-act=regsend]");
  await see(V, /次の搬入 まだ入っていません/, "搬入業者は登録してすぐ使える"); await see(V, /予定 入力 お知らせ ?1/, "搬入業者のタブ(簡単表示)", "#tabs"); await see(V, /棚卸し\(1つの階/, "自社の置いてある材料が見える");
  await see(V, /60枚のうち 50枚 を置きました\(10枚 足りません\)/, "締めたあとも、見ていない「ちがい」は残る"); await V.click("[data-act=ack]"); await till(() => !sz(DB.yoju_stock.u_v1.nw), "見ましたで消える(締めた夜)");
  const C = await dev(); await login(C, "c1@y.jp"); await see(C, /はじめての登録/, "揚重業者も同じ入り口"); await C.click("[data-k=crew]"); await C.fill("#r-co", "東京揚重"); await C.fill("#r-name", "山田"); await C.click("[data-act=regsend]"); await see(C, /搬入業者が入れると、ここに自動で出ます/, "揚重業者の画面");

  console.log("--- 搬入を入れる・階に置く");
  await V.click("[data-act=goin]"); await V.fill("[data-i=name]", "石膏ボード 12.5mm"); await V.fill("[data-i=total]", "400"); await V.click("[data-act=itadd]"); await V.fill(".ito [data-i=name]", "ビス 3.5×25"); await V.fill(".ito [data-i=total]", "8"); await V.selectOption(".ito [data-i=unit]", "箱");
  await V.fill("#a-f1", "30"); await V.fill("#a-f2", "33"); await V.click('.addbox [data-p="EV1前"]'); await V.click("[data-act=roweven]"); await V.fill("#e-at", "21:00"); await V.click("[data-act=save]");
  await see(C, /33階.*0\/2/, "搬入業者が渡すと、揚重業者の端末に自動で出る"); await see(A, /大成内装/, "管理者の端末にも自動で出る"); await back.sync();
  const lid = Object.keys(DB.yoju_loads).find(k => k.startsWith(day(0))), L = () => DB.yoju_loads[lid], M = () => DB.yoju_marks[lid];
  ok(typeof Object.values(L().parts)[0] === "string" && Object.values(L().items).map(x => JSON.parse(x).total).sort().join() === "400,8", "2種類が1つの文書に入る(行き先は " + Object.values(L().parts)[0] + ")");
  await C.click(".flr.open [data-act=ok] >> nth=0"); await tab(V, "plan"); await see(V, /置き終わり 1か所/, "揚重業者が置くと、搬入業者の端末に自動で出る"); await back.sync();
  ok(/^o\|1\|[a-z0-9]{8}\|w[a-z0-9]+$/.test(Object.values(M().st)[0]) && Object.values(M().w)[0] === "東京揚重\t山田" && !("st" in L()), "置いた記録は、小さい別の文書に短く入る(" + Object.values(M().st)[0] + ")");
  await C.click(".flr.open [data-act=ok] >> nth=0"); await C.click("[data-act=next]"); await C.click(".flr.open [data-act=dif] >> nth=0"); await C.fill("#d-q", "90"); await C.click("text=場所がふさがっていた"); await C.fill("#d-memo", "あと10枚は|1階"); await C.click("text=これで送る");
  await see(V, /100枚のうち 90枚 を置きました\(10枚 足りません\)。理由: 場所がふさがっていた。あと10枚は｜1階/, "数のちがいが搬入業者に届く"); await V.click("[data-act=ack]"); await see(A, /揚重業者 東京揚重 山田.*搬入業者が見ました/, "だれの記録か・見たことが管理者に伝わる");
  await tab(C, "rc"); await C.click("[data-act=rcall]"); await till(() => sz(M().rc) === 2, "荷受けの確かめ"); await tab(C, "floor");
  const code = DB.yoju_vendors.u_v1.code; ok(/^[A-Z2-9]{6}$/.test(code) && (await T(V)).includes(code), "参加コードが会社の人に見える");
  const V2 = await dev(); await login(V2, "v2@a.jp"); await V2.waitForSelector("[data-k=vendor]", { timeout: LIMIT }); await V2.click("[data-k=vendor]"); await V2.click('[data-act=rjoin][data-k="1"]'); await V2.fill("#r-code", "ZZZZZZ"); await V2.fill("#r-name", "鈴木"); await V2.click("[data-act=regsend]"); await see(V2, /参加コードは見つかりません/, "ちがう参加コードでは入れない");
  await V2.fill("#r-code", code.toLowerCase()); await V2.click("[data-act=regsend]"); await see(V2, /石膏ボード 12\.5mm/, "参加コードで同じ会社の画面に入る");

  console.log("--- 同時に触る・消す・写す");
  await V2.click("[data-act=edit]"); await V2.click('.itc:has-text("石膏ボード") button'); await V2.fill(".ito [data-i=memo]", "平置き"); await C.click('[data-act=floor][data-f="31"]'); await C.click(".flr.open [data-act=ok] >> nth=0"); await V2.click("[data-act=save]");
  await till(() => sz(M().st) === 4 && Object.values(L().items).some(x => JSON.parse(x).memo === "平置き"), "同時に触っても、置いた記録と変更の両方が残る"); await see(C, /の搬入が変わりました.*注意「平置き」/, "変更が揚重業者に出る"); await C.click("[data-act=cack]"); await see(V, /揚重業者が見ました/, "揚重業者が見たことが搬入業者に伝わる");
  await C.click(".flr.open [data-act=undo]"); await till(() => sz(M().st) === 3, "置いたの取り消し"); await C.click(".flr.open [data-act=ok] >> nth=0"); await till(() => sz(M().st) === 4, "もう一度置く");
  await tab(V, "vin"); await V.click("[data-act=new]"); await V.fill("[data-i=name]", "まちがい"); await V.fill("[data-i=total]", "5"); await V.fill("#a-f1", "9"); await V.click("[data-act=roweven]"); await V.click("[data-act=save]"); await see(C, /9階/, "もう1台の搬入"); for (let i = 0; i < 2; i++) await V.click('.mat:has-text("まちがい") [data-act=del]'); await till(() => sz(DB.yoju_loads) === 1, "始めていない搬入は、搬入業者が消せる");
  await see(V, /前と同じ内容から入れる.*石膏ボード/, "締めた夜の搬入からも写せる"); ok((await V.$$("[data-act=copy]")).length >= 3, "前の搬入が並ぶ");

  console.log("--- 別の会社・役割の外のことはできない(画面を通さずに、直接読み書きしてみる)");
  const X = await dev(); await login(X, "x1@b.jp"); await X.waitForSelector("[data-k=vendor]", { timeout: LIMIT }); await X.click("[data-k=vendor]"); await X.fill("#r-co", "別会社設備"); await X.click("[data-act=regsend]"); await see(X, /次の搬入 まだ入っていません/, "別の会社の人には、よその搬入材は見えない"); ok(!/石膏ボード/.test(await T(X)), "よその搬入材の名前も出ない");
  const oid = day(-4) + "_u_v1", before = (back.deny || []).length;
  ok(await refused([X, "get", "yoju_loads", lid], [X, "set", "yoju_loads", lid, { car: "x" }, true], [X, "list", "yoju_loads", []], [X, "list", "yoju_loads", [{ f: "vid", op: "==", v: "u_v1" }]], [X, "get", "yoju_marks", lid], [X, "get", "yoju_old", oid], [X, "get", "yoju_stock", "u_v1"], [X, "list", "yoju_rolls", []]), "別の会社は、搬入・記録・締めた夜・在庫・回数を読み書きできない");
  ok(await refused([V, "set", "yoju_marks", lid, { st: { a: "x" } }, true], [C, "set", "yoju_loads", lid, { items: { i: "x" } }, true], [C, "set", "yoju_config", "main", { fmax: 3 }, false], [V, "del", "yoju_loads", lid], [V, "set", "yoju_stock", "u_v1", { to: "2020-01-01" }, true], [C, "set", "yoju_rolls", "last", { d: "x" }, false]), "搬入業者は置いた記録を、揚重業者は搬入材・回数を、どちらも設定を変えられない");
  ok(await refused([C, "set", "yoju_old", oid, { l: { z: "1" } }, true], [V, "set", "yoju_old", oid, { l: { z: "1" } }, true], [C, "set", "yoju_marks", day(-4) + "_old4u_v1", { d: day(-4), vid: "u_v1", st: { p: "o" } }, false], [V, "set", "yoju_loads", day(-4) + "_zz", { d: day(-4), vid: "u_v1", vn: "x", made: "", at: "", car: "", items: {}, parts: {} }, false]), "締めた夜は、搬入業者も揚重業者も変えられない・足せない");
  ok(await refused([X, "set", "yoju_blocked", "u_c1", { at: "x" }, false], [X, "set", "yoju_people", "u_x1", { role: "crew", vid: "", company: "x", name: "", email: "", at: "" }, false], [V, "get", "yoju_admin", "check"], [C, "list", "yoju_people", []]), "自分で役割を変えられない・人を止められない・登録した人の一覧を読めない"); const tried = (back.deny || []).length - before;

  console.log("--- 集計と棚卸し・締めた夜を直す");
  await tab(A, "rep"); await see(A, /\d+月の揚重/, "集計を開くと、回数を読む"); await A.waitForSelector("#st-v", { timeout: LIMIT });
  const same = [6, 4, 0].filter(n => day(-n).slice(0, 7) === day(0).slice(0, 7)).length, row = async () => (await A.$$eval("table.rep >> nth=0", t => [...t[0].rows].map(r => [...r.cells].map(c => c.innerText)))).find(z => /大成内装/.test(z[0])) || [];
  for (const t = Date.now(); parseInt((await row())[1]) !== same && Date.now() - t < LIMIT;) await wait(60); ok(parseInt((await row())[1]) === same, "集計: 大成内装の揚重の回数 " + (await row())[1] + "(今夜の分も入る)"); await fit(A, "集計・棚卸し(PC)");
  await A.selectOption("#st-v", { label: "大成内装" }); await A.fill('.stk input[data-sf="20"]', "120"); await A.click("[data-act=stock]"); await see(A, /棚卸しを記録しました。1種類を数えて、差は 1件/, "管理者の棚卸し"); await till(() => Object.values(DB.yoju_stock.u_v1.f["20"])[0].q === 120 && DB.yoju_vendors.u_v1.tana === day(0), "在庫が数えた数に合い、棚卸しの日が残る");
  await tab(V, "plan"); await V.click("[data-act=xo][data-k=stock]"); await V.fill('.stk input[data-sf="20"]', "0"); await V.click("[data-act=stock]"); await see(V, /大成内装の棚卸しを記録しました/, "搬入業者も自社の棚卸しを入れられる"); await see(A, /佐藤/, "だれが数えたかが管理者に見える", "#tana");
  const other = day(-3).slice(0, 7) !== day(0).slice(0, 7); await tab(A, "cal"); if (other) await A.click('[data-act=mon][data-k="-1"]'); await A.click('.cell[data-d="' + day(-3) + '"]'); await see(A, /締め済み/, "古い夜は、見るときだけ読む"); await A.click("[data-act=fix]"); await A.waitForSelector('.flr.open,[data-act=floor][data-f="20"]', { timeout: LIMIT }); if (!await A.$(".flr.open")) await A.click('[data-act=floor][data-f="20"]'); await A.click('.flr.open .grp:has-text("大成内装") [data-act=ok]');
  await till(() => rl(3).v.u_v1.n === 1 && rl(3).v.mX.n === 1, "締めた夜を直すと、その業者の回数だけが直る"); ok(stq("u_v1") === 0, "あとで数えて0にした材料は、増えない"); ok(/"ok"/.test(DB.yoju_old[day(-3) + "_u_v1"].l[day(-3) + "_old3u_v1"]), "直した記録は、締めた夜の文書に入る"); await A.click(".pv [data-k=admin]");
  await tab(A2, "vin"); await A2.selectOption("#vsel", { label: "大成内装" }); await A2.fill("#dpick", day(-3)); await A2.dispatchEvent("#dpick", "change"); await A2.click("[data-act=new]"); await A2.fill("[data-i=name]", "入れ忘れ"); await A2.fill("[data-i=total]", "7"); await A2.fill("#a-f1", "21"); await A2.click("[data-act=roweven]"); await A2.click("[data-act=save]");
  await till(() => rl(3).v.u_v1.car === 2 && rl(3).v.mX.n === 1 && sz(DB.yoju_old[day(-3) + "_u_v1"].l) === 2, "締めた夜に搬入を足しても、ほかの業者の回数は残る");

  console.log("--- 管理者の設定");
  await tab(A, "mem"); await see(A, /東京揚重 山田/, "管理者に登録した人が見える"); await fit(A, "登録の一覧(PC)"); for (let i = 0; i < 2; i++) await A.click('.cos li:has-text("別会社設備") [data-act=block]'); await see(X, /利用が止められています/, "止めた人の画面がすぐ止まる");
  await back.seed("config", "main", { fmin: 1, fmax: 62, evn: 5, ev: { 1: [1, 40] }, ns: { 2: "13,14" }, perTruck: 4 }); await tab(A, "set"); await A.click("[data-act=nrcfg]"); await see(A, /NRボックスの階とEVの設定を写しました/, "NRボックスの階とEVの設定を写せる"); await till(() => DB.yoju_config.main.ev["1"][1] === 40 && DB.yoju_config.main.perTruck === undefined, "写すのは階とEVだけ"); await fit(A, "設定(PC)");
  await back.sync(); const nl = sz(DB.yoju_loads), nv = sz(DB.yoju_vendors); await A.click("[data-act=sampleon]"); await see(C, /A内装\(見本\)/, "見本を入れる"); for (let i = 0; i < 2; i++) await A.click("[data-act=sampleoff]"); await till(() => sz(DB.yoju_loads) === nl && sz(DB.yoju_marks) === 1 && sz(DB.yoju_vendors) === nv, "見本を消しても本物は残る");
  await C.reload(); await see(C, /33階/, "開き直しても、ログインしたまま続きから"); await C.click(".modebtn"); await tab(C, "cal"); await see(C, /搬入のある夜/, "揚重業者のカレンダー(詳しい表示)");
  if (day(-6).slice(0, 7) === day(0).slice(0, 7)) { await C.click('.cell[data-d="' + day(-6) + '"]'); await see(C, /石膏ボード 12\.5mm/, "揚重業者も締めた夜の中身を見られる") } await fit(C, "揚重業者のカレンダー"); await C.click('.cell[data-d="' + day(0) + '"]');
  await V.click(".modebtn"); await tab(V, "cal"); await see(V, /自社の搬入/, "搬入業者のカレンダー"); if (day(-4).slice(0, 7) === day(0).slice(0, 7)) { ok(!!await V.$('.cell.mine[data-d="' + day(-4) + '"]'), "搬入業者のカレンダーに、締めた夜も出る"); await V.click('.cell[data-d="' + day(-4) + '"]'); await see(V, /60枚/, "搬入業者も自社の締めた夜を見られる") }

  console.log("--- 同じ端末で、NRボックスと一緒に使う・2つ開く");
  await back.seed("yoju_people", "u_n1", { role: "vendor", vid: "u_n1", company: "中村設備", name: "中村", email: "n1@c.jp", at: "x" });
  if (back.nrSeed) await back.nrSeed(); const N = await mk(); await back.page(N); pages.push(N); const NR = await back.nrLogin(N, "n1@c.jp", watch); await N.goto(back.url); await see(N, /NRボックスと同じ人で入る n1@c\.jp ほかの人で入る/, "NRボックスにログインしている人のボタンが出る"); await fit(N, "NRボックスの人のボタン"); await N.click("#lg-nr"); await see(N, /次の搬入 まだ入っていません/, "押すだけで、その人のまま入れる");
  await till(() => DB.yoju_vendors.u_n1.name === "中村設備" && DB.yoju_codes[DB.yoju_vendors.u_n1.code].vid === "u_n1", "登録の途中で切れていても、会社と参加コードが作られる");
  const N2 = watch(await N.context().newPage()); await back.page(N2); if (!back.real) await back.nrLogin(N2, "n1@c.jp"); await N2.goto(back.url); if (!back.real) await N2.click("#lg-nr"); await see(N2, /次の搬入 まだ入っていません/, "同じ端末の2つ目の画面");
  await see(N, /この画面は止めました.*この画面で使う/, "前の画面は止まり、理由が出る"); ok(await N.isHidden("#tabbar"), "止まった画面では、何も押せない"); await N.click("[data-act=reload]"); await see(N, /次の搬入 まだ入っていません/, "「この画面で使う」で、前の画面に戻れる"); await see(N2, /この画面は止めました/, "もう1つの画面が代わりに止まる"); await N2.close(); back.done(N2);
  const S = await dev(); await S.waitForSelector("#lg-mode"); await S.click("#lg-mode"); await login(S, "s1@e.jp"); await see(S, /はじめての登録/, "メールアドレスで新しくアカウントを作れる");

  if (after) await after({ back, DB, A, A2, V, C, X, N, NR, L, M, lid, day, ok, see, till, tab, T, wait, sz, refused, mk, dev, login, watch });
  if (!back.real) {
    console.log("--- 書きすぎを止める仕組み");
    const n1 = back.USE.wn; await tab(C, "floor"); await C.evaluate(() => { const f = () => { const b = document.querySelector(".flr.open [data-act=ok],.flr.open [data-act=undo]"); if (b) b.click() }; for (let i = 0; i < 90; i++)f() }); await see(C, /この端末からの保存を止めました/, "1分に60回をこえて書こうとすると、その端末だけ止まる"); ok(back.USE.wn - n1 <= 62, "止まるまでの書き込みは " + (back.USE.wn - n1) + "回");
    const usual = back.deny.filter((x, i) => (i < before || i >= before + tried) && !/yoju_admin/.test(x) && !/^u_x1 /.test(x)/* 利用を止めた人 */); ok(!usual.length, "ふだんの操作で断られるものはない " + usual.join("|"));
    await wait(800); const n2 = back.USE.wn; await wait(1500); ok(back.USE.wn === n2, "何も押さなければ、書き込みは増えない");
  }
  for (const p of [A, A2, V, V2, C, N]) ok(!/読み込めませんでした|保存できませんでした|登録できませんでした/.test(await T(p)), "読み込み・保存の失敗が出ていない");
  const e = pages.concat(NR || []).flatMap(p => p.errs); console.log("画面のエラー", e); assert.equal(e.length, 0);
  await b.close(); await back.stop(); console.log("夜間揚重の通し試験 すべてOK");
};
