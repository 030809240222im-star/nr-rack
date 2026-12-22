// 夜間揚重: 本物の Firebase の部品と、エミュレーター(本物のルール)での通し試験。動かし方は README.md
const run = require("../yoju/scenario.js"), back = require("../yoju/emu.js")(8099);
run(back, async ({ DB, C, N, NR, ok, see, till, tab, T, wait, sz, watch }) => {
  console.log("--- NRボックスのじゃまをしない(同じブラウザで両方を開いたまま)");
  const nrw = async () => ((await back.list("vendors")).u_n1.floors["16"] || {}).w, put = async v => { await NR.fill("#w-16", String(v)); await NR.locator("#w-16").blur(); for (let i = 0; i < 100 && await nrw() !== v; i++) await wait(200); return nrw() };
  await NR.click("button[data-tab=vin]"); await NR.waitForSelector("#w-16"); ok(await put(3) === 3, "夜間揚重を開いたままでも、NRボックスの入力がサーバーに届く");
  await N.click("[data-act=goin]"); await N.fill("[data-i=name]", "ダクト"); await N.fill("[data-i=total]", "12"); await N.fill("#a-f1", "40"); await N.click("[data-act=roweven]"); await N.click("[data-act=save]"); await till(() => Object.values(DB.yoju_loads).some(l => l.vid === "u_n1"), "NRボックスを開いたままでも、夜間揚重の入力がサーバーに届く");
  ok(await put(2) === 2, "そのあとも、NRボックスの入力がサーバーに届く"); ok(await NR.locator(".syncbad").count() === 0, "NRボックスに「届いていません」が出ていない");

  console.log("--- 電波が切れているあいだの入力");
  await tab(C, "floor"); await C.waitForSelector(".flr [data-act=ok],[data-act=floor]"); if (!await C.$(".flr.open [data-act=ok]")) await C.click("[data-act=next]").catch(() => { }); await back.sync(); const put1 = () => Object.values(DB.yoju_marks).reduce((a, m) => a + sz(m.st), 0), n = put1();/* どの搬入に付けたかは問わず、置いた記録の合計で見る */
  await C.context().setOffline(true); await C.click(".flr.open [data-act=ok] >> nth=0"); await see(C, /未送信 1件/, "電波がないあいだは「未送信」と出る"); await back.sync(); ok(put1() === n, "まだサーバーには届いていない"); await C.context().setOffline(false);
  for (let i = 0; i < 300; i++) { await back.sync(); if (put1() === n + 1) break; await wait(300) } ok(put1() === n + 1, "電波が戻ると、自動で届く"); await see(C, /^(?!.*未送信)/, "「未送信」が消える");

  console.log("--- 送れていない入力があるまま、同じ端末で開き直す");
  const FS = "http://127.0.0.1:8085/**", memo = () => Object.values(DB.yoju_loads).filter(l => l.vid === "u_n1").flatMap(l => Object.values(l.items).map(x => JSON.parse(x).memo)).join();
  await N.context().route(FS, r => r.abort()); await N.click("[data-act=edit] >> nth=0"); await N.click('.itc:has-text("ダクト") button'); await N.fill(".ito [data-i=memo]", "雨にぬらさない"); await N.click("[data-act=save]"); await see(N, /未送信 1件/, "サーバーに届かないと「未送信」と出る"); await back.sync(); ok(memo() === "", "まだサーバーには届いていない");
  const N3 = watch(await N.context().newPage()); await back.page(N3); await N3.goto(back.url); await see(N, /この画面は止めました/, "あとから開いた画面に切り替わる"); await N.context().unroute(FS);
  for (let i = 0; i < 300 && memo() !== "雨にぬらさない"; i++) { await wait(300); await back.sync() } ok(memo() === "雨にぬらさない", "前の画面で送れなかった入力を、あとの画面が送る");
  await N3.click("[data-act=logout]"); await N3.waitForSelector("#lg-email", { timeout: 20000 }); await NR.reload(); await NR.waitForSelector("text=ログアウト", { timeout: 20000 }); ok(await NR.locator("#lg-email").count() === 0, "夜間揚重でログアウトしても、NRボックスはログインしたまま"); ok(!N3.errs.length, "画面のエラーなし " + N3.errs.join("|")); await N3.close();
}).catch(e => { console.log("Error: " + (e.stack || e)); process.exit(1) });
