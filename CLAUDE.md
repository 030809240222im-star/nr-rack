# NRボックス ラック調整 / スクラップ搬出 調整

公開先: https://030809240222im-star.github.io/nr-rack/ (GitHub Pages、main ブランチ)。データは Firebase(NRボックスは nr-rack、Firestore の DB ID は `default`。スクラップ搬出は scraps-9ccca、DB ID は `(default)`)。

## 直すのは index.html だけ

`scrap/`、`crew/`、`scrap/crew/`、`demo/` は index.html から作るので、直接直さない。index.html を直したら必ず作り直す:

    python3 tools/make-scrap.py && python3 tools/make-crew.py && python3 tools/make-demo.py

セキュリティルールは `tools/make-rules.py` で作る(管理者のメールアドレスもここ)。ルールを変えたら、利用者に Firebase へ貼り直してもらう必要があると必ず伝える。

スクラップ搬出は別の Firebase プロジェクト(scraps-9ccca、DB は `(default)`)。つなぎ先は `tools/scrap-firebase.json`(make-scrap.py が使う)。ルールは NRボックス用 `firestore.rules`(nr-rack に貼る)とスクラップ用 `firestore-scrap.rules`(scraps-9ccca に貼る)の2つ。ルールを変えたら、どちらに貼り直すかも伝える。サーバーの自動処理は、スクラップの分に GitHub Secrets の `FIREBASE_SERVICE_ACCOUNT_SCRAP` を使う(`server/scrapdb.mjs`)。

## 夜間揚重 振り分け(yoju/)

`yoju/index.html` だけで動く別のアプリ。index.html からは作っていないので、直接直す。使い方が変わったら `manuals/yoju.md` も直す。

- Firebase は NRボックスと同じ nr-rack(DB `default`)。1日の無料枠も共有なので、読み書きの量を増やす変更をしたら `node tests/yoju/usage.js` で測る。
- ルールは `tools/make-rules.py` の `YOJU`。変えたら nr-rack に貼り直してもらう。試験用に同じ判定を書き写した `tests/yoju/srv.js` の `may()` も直す。
- Firebase の部品には `"yoju"` という名前を付けている。外すと、同じブラウザで NRボックスと一緒に開いたときに、端末に残すデータがぶつかる。
- 管理者のメールアドレスはページに書かない(ルールで管理者だけが読める `yoju_admin/check` を読んで確かめる)。

データ(頭に `yoju_` が付く):

| 入れ物 | 中身 |
|---|---|
| `loads/{日付_記号}` | 搬入業者が入れた内容(トラック1台分)。まだ締めていない夜だけ |
| `marks/{同じID}` | 揚重業者の記録(置いた・荷受け)。何度も変わるので小さい別の文書にしている |
| `old/{日付_会社}` | 締めた夜の細かい記録。IDを指定して1件ずつ読む |
| `rolls/{年-月}`, `rolls/last` | 業者ごとの揚重の回数と、最後に締めた夜 |
| `stock/{会社}` | 階ごとの在庫・棚卸しの記録・まだ見ていないちがい |
| `vendors` `people` `blocked` `codes` `nights` `config` | 会社・登録した人・利用停止・参加コード・夜ごとの案内・設定 |

締め(古い夜を `old` に移して回数と在庫に入れる)は、管理者がアプリを開いたときに、2日後の正午をすぎた夜について行う(ルールの `yjOpen` と同じ51時間)。

## 取扱説明書も一緒に直す

使い方が変わる変更をしたら、同じ作業の中で取扱説明書も直す。

- 原稿: `manuals/vendor.md`(業者用)、`manuals/admin.md`(管理者用)、`manuals/crew.md`(盛替え業者用)
- PDF: `python3 tools/make-manuals.py`。業者用 `vendor-manual.pdf` と盛替え業者用 `crew-manual.pdf` は公開する。管理者用は `manuals/out/admin-manual.pdf`(公開しない)
- claude.ai の編集できる版(Claude Docs)も同じ内容にそろえる: 業者用 https://claude.ai/artifact/PAaHJ3U6k3PwvKiHMxzcMT 、管理者用 https://claude.ai/artifact/8mrg83hkEu6R1P1D7fKQz1 、盛替え業者用 https://claude.ai/artifact/HeRW8VjFzFT3FUariLgy1m

## 複数人で開発するとき

- 作業を始める前に必ず `git pull origin main` で最新にする(index.html は1ファイルなので、古いまま直すとぶつかる)。
- 大きな変更はブランチを切ってプルリクエストにし、もう1人に見てもらってから main に入れる。小さな修正は main に直接でもよい。
- ルール(firestore.rules)や管理者のメールアドレスを変えたら、Firebase に貼り直す人を決めて、相手にも伝える。

## 動作確認(試験)

`tests/` に、本番のFirebaseを使わない試験があります(Firebase の代わりに `tests/lib/fake-fb.js` を使う)。

    npm install playwright   # 初回だけ(Chromium も必要: npx playwright install chromium)
    node tests/run.js        # 全部
    node tests/run.js fill   # 名前に fill を含むものだけ

直したら、関係する試験と `ipad`(画面の幅)を動かしてから push する。新しい機能には `tests/cases/` に試験を足す。

夜間揚重(yoju/)を直したら `node tests/run.js yoju` を動かす。ルールや Firebase とのやりとりを変えたときは、Actions の `yoju-test`(プルリクエストで自動。手でも動かせる)で、本物のルールと部品での試験も通す。

保存や通信のしかた(index.html の openStore など Firebase とのやりとり)を変えたときは、`tests/e2e/`(本物の Firebase の部品とエミュレーターでの確認)も動かす。ルールを変えたときは `tests/rules/` も動かす。どちらも手順は各フォルダの README.md。
