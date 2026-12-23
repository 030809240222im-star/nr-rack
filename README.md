# nr-rack

NRボックス ラック調整(Web版)。業者が入力した階別のNRボックス保有・搬出希望を、回収日ごとの台数・時間・エレベーター集積に合わせて配分します。

- `index.html` — アプリ本体(GitHub Pagesで公開)
- `firestore.rules` — Firebase Firestore のセキュリティルール
- `公開手順.md` — Firebaseの準備と公開の手順

## スクラップ搬出版

同じ仕組みのスクラップ搬出アプリが `scrap/` にあります(URL の末尾に `/scrap/`)。
ログインは共通、データは Firebase の `scrap_` で始まるコレクションに分けて保存されます。

`scrap/index.html` は `tools/make-scrap.py` で `index.html` から作っています。
NRボックス版を直したら `python3 tools/make-scrap.py` を実行して作り直してください。

## お試し版

ログインなしで試せるお試し版が `demo/` にあります(URL の末尾に `/demo/`)。
Firebase にはつながず、サンプルデータ入りで始まり、データは開いた端末のブラウザだけに保存されます。

`demo/index.html` は `tools/make-demo.py` で `index.html` から作っています。
NRボックス版を直したら `python3 tools/make-demo.py` も実行して作り直してください。

## 盛替え業者用

盛替え業者用のページが `crew/`(スクラップ版は `scrap/crew/`)にあります。
盛替え業者はここから会社名を登録するとすぐ使え、当日の搬出の確認(揃っている・無い・不足)と戻しの完了を入力できます。管理者は「登録」タブで利用を停止・再開できます。
「無い」「不足」はその業者のアプリに表示されます。

`crew/index.html` と `scrap/crew/index.html` は `tools/make-crew.py` で作っています。
`index.html` を直したら `python3 tools/make-scrap.py && python3 tools/make-crew.py && python3 tools/make-demo.py` を実行してください。

## 夜間揚重 振り分け

夜の荷揚げ用のアプリが `yoju/` にあります(URL の末尾に `/yoju/`)。搬入業者が搬入材の総数と行き先(階・場所・数)を入れ、揚重業者が階ごとに置いた記録を付けます。業者ごとの揚重の回数と、階ごとの在庫・棚卸しも管理します。
使い方は `manuals/yoju.md` にあります。

`yoju/index.html` は1つのファイルで、`index.html` からは作っていません(直接直します)。
NRボックスと同じ Firebase を使い、データは `yoju_` で始まるコレクションに分けて保存されます。

## セキュリティルール

`firestore.rules` は `tools/make-rules.py` で作っています。管理者のメールアドレスもこのスクリプトに書きます。

## 毎朝の自動処理

`.github/workflows/daily.yml` が毎朝6:15(日本時間)に `server/daily.mjs` を動かし、自動確定・LINE通知・暗号化バックアップを行います。
設定のしかたは「毎朝の自動処理の設定.md」を見てください。振り分けの計算は index.html の最初の `<script>` をそのまま読み込んで使うので、index.html を直せば自動処理にも反映されます。
