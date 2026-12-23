"""firestore.rules を作る。NRボックス版とスクラップ版(scrap_ で始まるコレクション)は同じ中身なので、1つのひな形から両方を書き出す。
夜間揚重 振り分け(yoju_ で始まるコレクション)のルールは、下の YOJU にそのまま書く。
    python3 tools/make-rules.py
管理者のメールアドレスは ADMINS と index.html の NR_CONFIG.adminEmails の両方に書きます。
"""
import pathlib

ADMINS = ["kowa0371@gmail.com", "030809240222im@gmail.com", "aiko.h@shimz.co.jp", "t.hiramatsu@shimz.co.jp", "janki.onimatu@gmail.com", "n.katou@shimz.co.jp", "a.takada@shimz.co.jp", "a-nagashima@shimz.co.jp", "advance3594@shimz.co.jp", "nakawatari.k@shimz.co.jp", "eito.semura@shimz.co.jp", "s.kitaoka0125@shimz.co.jp", "gotsu_y@shimz.co.jp", "t_oyamada@shimz.co.jp", "n_umesaka@shimz.co.jp", "kenta.egawa@shimz.co.jp", "naoki.takeshita@shimz.co.jp", "k.omori@shimz.co.jp", "e_fujita@shimz.co.jp", "tadashi0219@shimz.co.jp", "s.korenaga@shimz.co.jp", "katsuyama_k@shimz.co.jp", "k_miyawaki@shimz.co.jp", "yamakawa.t@shimz.co.jp", "akari.watanabe@shimz.co.jp"]

BLOCK = """
    // ===== {title} =====
    function isApproved{S}() {{
      return signedIn() && exists(/databases/$(database)/documents/{P}approved/$(request.auth.uid));
    }}
    // 会社のメンバー: 会社IDが本人のID(最初に登録した人)か、利用許可(approved)に入っている会社ID(vid)と同じ
    function isMember{S}(id) {{
      return signedIn() && (request.auth.uid == id
        || (exists(/databases/$(database)/documents/{P}approved/$(request.auth.uid))
            && get(/databases/$(database)/documents/{P}approved/$(request.auth.uid)).data.get('vid', request.auth.uid) == id));
    }}
    // 揚重(盛替え)業者: 申請して利用許可(crews)がある人。搬出予定を見て、搬出確認と戻しの✅だけ付けられる
    function isCrew{S}() {{
      return signedIn() && exists(/databases/$(database)/documents/{P}crews/$(request.auth.uid));
    }}

    // 回収日・設定: 管理者・利用中の業者・盛替え業者が読む。書けるのは管理者だけ
    match /{P}config/{{id}} {{
      allow read: if isAdmin() || isApproved{S}() || isCrew{S}();
      allow write: if isAdmin();
    }}
    match /{P}days/{{id}} {{
      allow read: if isAdmin() || isApproved{S}() || isCrew{S}();
      allow write: if isAdmin();
    }}
    // 業者による確定後の変更: 回収日の12:00(日本時間 = 3:00 UTC)まで、自社の行(vr の自社の分)だけ変えられる。履歴(hist)は足すだけ
    function vEdit{S}(id) {{
      let me = get(/databases/$(database)/documents/{P}approved/$(request.auth.uid)).data.get('vid', request.auth.uid);
      let p = id.split('-');
      let d = request.resource.data;
      return isApproved{S}()
        && d.diff(resource.data).affectedKeys().hasOnly(['vr', 'at', 'hist'])
        && d.vr.diff(resource.data.get('vr', {{}})).affectedKeys().hasOnly([me])
        && d.vr[me].rows is list && d.vr[me].rows.size() <= 20
        && d.get('hist', []).hasAll(resource.data.get('hist', []))
        && (!('vids' in resource.data) || me in resource.data.vids)
        && request.time < timestamp.date(int(p[0]), int(p[1]), int(p[2])) + duration.value(3, 'h');
    }}
    // 確定した回収: 行(rows)は管理者だけ。盛替え業者は行ごとの搬出確認・戻し(st)と履歴(hist)だけ書き換えられる。業者は当日12:00まで自社の行を変えられる(vEdit)
    match /{P}confirmed/{{id}} {{
      allow read: if isAdmin() || isApproved{S}() || isCrew{S}();
      allow write: if isAdmin();
      allow update: if isCrew{S}() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['st', 'at', 'hist']);
      allow update: if vEdit{S}(id);
    }}

    // 業者の入力: 本人(利用中)と管理者。盛替え業者は戻したときの台数(floors)だけ書き換えられる
    match /{P}vendors/{{id}} {{
      allow read: if isAdmin() || isMember{S}(id) || isCrew{S}();
      allow write: if isAdmin() || (isMember{S}(id) && isApproved{S}());
      allow update: if isCrew{S}() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['floors', 'updated']);
    }}

    // 業者の登録内容: 本人が出し、管理者が見る
    match /{P}members/{{id}} {{
      allow read: if isAdmin() || isSelf(id);
      allow delete: if isAdmin();
      allow create, update: if isAdmin() || (isSelf(id)
        && request.resource.data.keys().hasOnly(['company', 'contact', 'email', 'at'])
        && request.resource.data.company is string && request.resource.data.company.size() <= 100
        && request.resource.data.email is string && request.resource.data.email.size() <= 200);
    }}

    // 利用許可: 業者は登録と同時に自分の分を作れる(利用停止された人は作れない)。変更・削除は管理者だけ(本人は参加コードでの会社の入り直しだけできる)
    // 会社ID(vid)は、新しい会社なら本人のID、参加コードで入るならそのコードの会社ID
    match /{P}approved/{{id}} {{
      allow read: if isAdmin() || isSelf(id);
      allow create: if isAdmin() || (isSelf(id)
        && !exists(/databases/$(database)/documents/{P}blocked/$(id))
        && request.resource.data.keys().hasOnly(['company', 'email', 'at', 'vid', 'code', 'name'])
        && (request.resource.data.get('vid', id) == id
            || (request.resource.data.code is string
                && get(/databases/$(database)/documents/{P}codes/$(request.resource.data.code)).data.vid == request.resource.data.vid))
        && request.resource.data.company is string && request.resource.data.company.size() <= 100
        && request.resource.data.email is string && request.resource.data.email.size() <= 200);
      allow update, delete: if isAdmin();
      // 登録した後でも、参加コードで別の会社に入り直せる(会社ID・コード・会社名だけ。コードの会社IDと一致するときだけ)
      allow update: if isSelf(id)
        && !exists(/databases/$(database)/documents/{P}blocked/$(id))
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['vid', 'code', 'company'])
        && request.resource.data.code is string
        && get(/databases/$(database)/documents/{P}codes/$(request.resource.data.code)).data.vid == request.resource.data.vid
        && request.resource.data.company is string && request.resource.data.company.size() <= 100;
    }}
    // 利用停止: 管理者だけが付け外しできる
    match /{P}blocked/{{id}} {{
      allow read: if isAdmin() || isSelf(id);
      allow write: if isAdmin();
    }}
    // 追加した台数の記録: 会社のメンバーは読むだけ。書けるのは管理者だけ
    match /{P}plans/{{id}} {{
      allow read: if isAdmin() || isMember{S}(id);
      allow write: if isAdmin();
      // 盛替え業者が「入れた」を付けたときの記録(logs)だけ足せる
      allow create, update: if isCrew{S}() && request.resource.data.keys().hasOnly(['logs', 'at']);
      // 業者は、自分の会社の記録に「返却」を1件ずつ足せる(前の記録は消せない・変えられない)
      allow create, update: if isMember{S}(id) && isApproved{S}()
        && request.resource.data.keys().hasOnly(['logs', 'at'])
        && request.resource.data.logs is list
        && request.resource.data.logs.hasAll(resource == null ? [] : resource.data.get('logs', []))
        && request.resource.data.logs.size() == (resource == null ? 0 : resource.data.get('logs', []).size()) + 1;
    }}
    // 追加注文: 業者が自分の分を出し、管理者が手配と上げた日を書き込む
    match /{P}orders/{{id}} {{
      allow read: if isAdmin() || isMember{S}(id) || isCrew{S}();
      allow write: if isAdmin() || (isMember{S}(id) && isApproved{S}());
      // 盛替え業者は、手配済みの注文に「入れた」を付けられる
      allow update: if isCrew{S}() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['items', 'at']);
    }}

    // 業者から送る連絡: 利用中の業者は、連絡を1件ずつ足すことだけができる(last = 足した連絡のID、fv = 差出人の会社 = 自分の会社)
    function msgAdd{S}() {{
      let d = request.resource.data;
      let k = d.get('last', '');
      let me = get(/databases/$(database)/documents/{P}approved/$(request.auth.uid)).data;
      return k is string && k.size() > 0 && k.size() <= 40
        && d.items is map && k in d.items
        && d.items[k].keys().hasOnly(['d', 'kind', 'msg', 'at', 'by', 'fv', 'fn'])
        && d.items[k].kind == 'msg' && d.items[k].fv == me.get('vid', request.auth.uid)
        && d.items[k].msg is string && d.items[k].msg.size() <= 300
        && (resource == null
            ? d.keys().hasOnly(['items', 'last']) && d.items.keys().hasOnly([k])
            : d.diff(resource.data).affectedKeys().hasOnly(['items', 'last'])
              && d.items.diff(resource.data.get('items', {{}})).affectedKeys().hasOnly([k])
              && !(k in resource.data.get('items', {{}})));
    }}
    // 業者へのお知らせ: 管理者が出し、業者本人は「確認した」(ack)だけ書ける。ほかの業者は連絡を1件ずつ足せる
    match /{P}notices/{{id}} {{
      allow read: if isAdmin() || isMember{S}(id);
      allow write: if isAdmin();
      allow update: if isMember{S}(id) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['ack']);
      allow create, update: if isApproved{S}() && msgAdd{S}();
    }}
    // 業者から管理者・盛替え業者への連絡(admin・crew の2つだけ)。盛替え業者は「見ました」(ack)だけ書ける
    match /{P}inbox/{{id}} {{
      allow read: if isAdmin() || (id == 'crew' && isCrew{S}());
      allow write: if isAdmin();
      allow update: if id == 'crew' && isCrew{S}() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['ack']);
      allow create, update: if id in ['admin', 'crew'] && isApproved{S}() && msgAdd{S}();
    }}
    // 業者が送った連絡の控え: その会社のメンバーが書く。受け取った人は「見ました」(seen)だけ書ける
    match /{P}sent/{{id}} {{
      allow read: if isAdmin() || isMember{S}(id);
      allow write: if isAdmin() || (isMember{S}(id) && isApproved{S}());
      allow update: if (isApproved{S}() || isCrew{S}()) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['seen']);
    }}
    // 参加コード: コードを知っている人だけが1件ずつ読める(一覧は管理者だけ)。会社のメンバーと管理者が作る
    match /{P}codes/{{code}} {{
      allow get: if signedIn();
      allow list: if isAdmin();
      allow create: if isAdmin() || (isApproved{S}() && isMember{S}(request.resource.data.vid)
        && request.resource.data.keys().hasOnly(['vid', 'company', 'at']));
      allow update, delete: if isAdmin();
    }}

    // 盛替え業者の登録内容: 本人が出し、管理者が見る
    match /{P}crewreq/{{id}} {{
      allow read: if isAdmin() || isSelf(id);
      allow delete: if isAdmin();
      allow create, update: if isAdmin() || (isSelf(id)
        && request.resource.data.keys().hasOnly(['company', 'contact', 'email', 'at'])
        && request.resource.data.company is string && request.resource.data.company.size() <= 100
        && request.resource.data.email is string && request.resource.data.email.size() <= 200);
    }}
    // 盛替え業者の利用許可: 本人は申請と同時に自分の分を作れる(利用停止された人は作れない)。変更・削除は管理者だけ
    match /{P}crews/{{id}} {{
      allow read: if isAdmin() || isSelf(id);
      allow create: if isAdmin() || (isSelf(id)
        && !exists(/databases/$(database)/documents/{P}crewblocked/$(id))
        && request.resource.data.keys().hasOnly(['company', 'email', 'at', 'name'])
        && request.resource.data.company is string && request.resource.data.company.size() <= 100
        && request.resource.data.email is string && request.resource.data.email.size() <= 200);
      allow update, delete: if isAdmin();
    }}
    // 盛替え業者の利用停止: 管理者だけが付け外しできる
    match /{P}crewblocked/{{id}} {{
      allow read: if isAdmin() || isSelf(id);
      allow write: if isAdmin();
    }}
    // 最終ログイン: 本人が開いた時刻だけを書き、管理者が読む
    match /{P}seen/{{id}} {{
      allow read, delete: if isAdmin();
      allow create, update: if isSelf(id)
        && request.resource.data.keys().hasOnly(['at', 'email', 'kind', 'w', 'wd'])
        && request.resource.data.at is string && request.resource.data.at.size() <= 40
        && request.resource.data.email is string && request.resource.data.email.size() <= 200
        && request.resource.data.kind in ['admin', 'vendor', 'crew']
        // w: この端末が今日(17時から)サーバーに書いた回数と量(1日の上限を何が使っているかを調べるため)
        && (!('w' in request.resource.data) || (request.resource.data.w is map && request.resource.data.w.size() <= 12))
        // wd: 同じことを端末ごとに(端末の記号 → 量)。10台まで
        && (!('wd' in request.resource.data) || (request.resource.data.wd is map && request.resource.data.wd.size() <= 10));
    }}
    // プッシュ通知の登録: 本人が自分の端末を登録・削除する。送るのは GitHub Actions(サーバー)
    match /{P}push/{{id}} {{
      allow read, delete: if isSelf(id) || isAdmin();
      allow create, update: if isSelf(id)
        && request.resource.data.keys().hasOnly(['subs', 'kind', 'at'])
        && request.resource.data.subs is map && request.resource.data.subs.size() <= 10
        && request.resource.data.kind in ['admin', 'vendor', 'crew']
        && request.resource.data.at is string && request.resource.data.at.size() <= 40;
    }}
    // メールの送信待ち: アプリが入れ、GitHub Actions(サーバー)が送って消す。業者・盛替え業者へのお知らせは管理者(と搬出確認の盛替え業者)だけが入れられる
    match /{P}outbox/{{id}} {{
      allow read, delete: if isAdmin();
      allow create, update: if signedIn()
        && request.resource.data.keys().hasOnly(['to', 'vid', 'd', 'msg', 'at', 'uid'])
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.msg is string && request.resource.data.msg.size() <= 600
        && (isAdmin()
            || request.resource.data.to == 'admin'
            || request.resource.data.to == 'me'
            || (request.resource.data.to == 'vendor' && isCrew{S}())
            || (request.resource.data.to in ['vendor', 'crew'] && isApproved{S}()));
    }}
"""

# 夜間揚重 振り分け(yoju/)のルール。NRボックスと同じ Firebase(nr-rack)に置くので、firestore.rules だけに入れる(scraps-9ccca には要らない)
YOJU = """
    // ===== 夜間揚重 振り分け(yoju_ で始まるコレクション) =====
    // 登録(yoju_people)がある人だけが使える。役割は 搬入業者(vendor)と揚重業者(crew)。管理者は yoju_blocked で利用を止められる
    function yjPerson() {
      return get(/databases/$(database)/documents/yoju_people/$(request.auth.uid)).data;
    }
    function yjOk() {
      return signedIn()
        && exists(/databases/$(database)/documents/yoju_people/$(request.auth.uid))
        && !exists(/databases/$(database)/documents/yoju_blocked/$(request.auth.uid));
    }
    function yjCrew() { return yjOk() && yjPerson().role == 'crew'; }
    function yjVendor(vid) { return yjOk() && yjPerson().role == 'vendor' && yjPerson().vid == vid; }
    function yjText(v, n) { return v is string && v.size() <= n; }
    // 文書のIDと、中の項目の記号は、英数字と _ - だけ。ほかの人の画面で部品として動くような文字を、入れさせない
    function yjId(id) { return id.matches('[0-9]{4}-[0-9]{2}-[0-9]{2}_[A-Za-z0-9_-]{1,60}'); }
    function yjKeys(m) { return m is map && m.keys().join('').matches('[A-Za-z0-9_-]*'); }
    // まだ締めていない夜か。文書のIDは 日付_記号。2日後の朝に締める(1日の始まりの設定が最大12時なので、日本時間の2日後の正午 = 51時間後まで)
    function yjOpen(id) {
      let p = id.split('_')[0].split('-');
      return request.time < timestamp.date(int(p[0]), int(p[1]), int(p[2])) + duration.value(51, 'h');
    }

    // 管理者かどうかをアプリが確かめる場所(中身は使わない)
    match /yoju_admin/{id} {
      allow read: if isAdmin();
    }
    // 設定(階・エレベーター・場所・単位)と、夜ごとの案内: 登録した人が読む。書けるのは管理者だけ
    match /yoju_config/{id} {
      allow read: if isAdmin() || yjOk();
      allow write: if isAdmin();
    }
    match /yoju_nights/{id} {
      allow read: if isAdmin() || yjOk();
      allow write: if isAdmin();
    }
    // 登録した人: 本人は自分の分を1回だけ作れる(利用を止められた人は作れない)。変更・削除は管理者だけ
    // 会社ID(vid)は、新しい会社なら本人のID、参加コードで入るならそのコードの会社ID。揚重業者は空
    match /yoju_people/{id} {
      allow read: if isAdmin() || isSelf(id);
      allow update, delete: if isAdmin();
      allow create: if isAdmin() || (isSelf(id)
        && !exists(/databases/$(database)/documents/yoju_blocked/$(id))
        && request.resource.data.keys().hasOnly(['role', 'vid', 'company', 'name', 'email', 'at', 'code'])
        && yjText(request.resource.data.company, 100)
        && yjText(request.resource.data.name, 100)
        && yjText(request.resource.data.email, 200)
        && ((request.resource.data.role == 'crew' && request.resource.data.vid == '')
          || (request.resource.data.role == 'vendor'
            && (request.resource.data.vid == id
              || (request.resource.data.code is string
                && get(/databases/$(database)/documents/yoju_codes/$(request.resource.data.code)).data.vid == request.resource.data.vid)))));
    }
    // 利用停止: 管理者だけが付け外しできる
    match /yoju_blocked/{id} {
      allow read: if isAdmin() || isSelf(id);
      allow write: if isAdmin();
    }
    // 参加コード: コードを知っている人だけが1件ずつ読める(一覧は管理者だけ)
    match /yoju_codes/{code} {
      allow get: if signedIn();
      allow list: if isAdmin();
      allow create: if isAdmin() || (yjVendor(request.resource.data.vid) && code.matches('[A-Z0-9]{4,10}')
        && request.resource.data.keys().hasOnly(['vid', 'company', 'at']) && yjText(request.resource.data.company, 100));
      allow update, delete: if isAdmin();
    }
    // 搬入業者の会社: 揚重業者は電話番号を見るために読む。会社の人が変えられるのは、電話番号(tel)と最後の棚卸しの日(tana)だけ
    match /yoju_vendors/{id} {
      allow read: if isAdmin() || yjCrew() || yjVendor(id);
      allow delete: if isAdmin();
      allow create: if isAdmin() || (yjVendor(id) && isSelf(id)
        && request.resource.data.keys().hasOnly(['name', 'tel', 'code', 'at'])
        && yjText(request.resource.data.name, 100) && yjText(request.resource.data.tel, 30) && yjText(request.resource.data.code, 10));
      allow update: if isAdmin() || (yjVendor(id)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['tel', 'tana'])
        && yjText(request.resource.data.tel, 30) && yjText(request.resource.data.get('tana', ''), 10));
    }
    // 搬入(トラック1台分)の内容: 搬入業者は自分の会社の分だけを読み書きする。揚重業者は読むだけ。締めた夜は変えられない
    // 揚重業者の記録は、別の文書(yoju_marks)に書く
    function yjLoad(d) {
      return yjKeys(d.items) && d.items.size() <= 100 && yjKeys(d.parts) && d.parts.size() <= 1000
        && yjText(d.vn, 100) && yjText(d.at, 10) && yjText(d.car, 100);
    }
    function yjTouched(id) {
      let m = get(/databases/$(database)/documents/yoju_marks/$(id)).data;
      return m.get('st', {}).size() > 0 || m.get('rc', {}).size() > 0;
    }
    match /yoju_loads/{id} {
      allow read: if isAdmin() || yjCrew() || yjVendor(resource.data.vid);
      allow create: if isAdmin() || (yjVendor(request.resource.data.vid) && yjId(id) && yjOpen(id)
        && request.resource.data.keys().hasOnly(['d', 'vid', 'vn', 'made', 'at', 'car', 'items', 'parts'])
        && request.resource.data.d == id.split('_')[0]
        && yjLoad(request.resource.data));
      allow update: if isAdmin() || (yjVendor(resource.data.vid) && yjOpen(id)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['vn', 'at', 'car', 'items', 'parts', 'log', 'ack'])
        && yjLoad(request.resource.data));
      // 揚重業者が作業を始めた搬入は、搬入業者は消せない
      allow delete: if isAdmin() || (yjVendor(resource.data.vid) && yjOpen(id)
        && (!exists(/databases/$(database)/documents/yoju_marks/$(id)) || !yjTouched(id)));
    }
    // 揚重業者の記録(置いた st・荷受け rc・変更の確認 cack・だれ w): 揚重業者が書く。搬入業者は自分の会社の分を読むだけ
    function yjMark(d) { return yjKeys(d.get('st', {})) && yjKeys(d.get('rc', {})) && yjKeys(d.get('w', {})); }
    match /yoju_marks/{id} {
      allow read: if isAdmin() || yjCrew() || yjVendor(resource.data.vid);
      allow create: if isAdmin() || (yjCrew() && yjOpen(id)
        && request.resource.data.keys().hasOnly(['d', 'vid', 'st', 'rc', 'cack', 'w'])
        && request.resource.data.vid == get(/databases/$(database)/documents/yoju_loads/$(id)).data.vid
        && yjMark(request.resource.data));
      allow update: if isAdmin() || (yjCrew() && yjOpen(id)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['st', 'rc', 'cack', 'w'])
        && yjMark(request.resource.data));
      allow delete: if isAdmin() || (yjVendor(resource.data.vid) && yjOpen(id)
        && resource.data.get('st', {}).size() == 0 && resource.data.get('rc', {}).size() == 0);
    }
    // 締めた夜の細かい記録(会社ごと): 1件ずつ読む。書くのは管理者だけ
    match /yoju_old/{id} {
      allow get: if isAdmin() || yjCrew() || yjVendor(resource.data.vid);
      allow list: if isAdmin();
      allow write: if isAdmin();
    }
    // 夜ごとの揚重の回数(月ごとの文書)と、最後に締めた夜: 揚重業者はカレンダーに出すために読む。書くのは管理者だけ
    match /yoju_rolls/{id} {
      allow read: if isAdmin() || yjCrew();
      allow write: if isAdmin();
    }
    // 置いてある材料と棚卸しの記録・お知らせ: 管理者と、その会社の人。会社の人が書けるのは、棚卸しと「見ました」(nw)だけ
    match /yoju_stock/{id} {
      allow read: if isAdmin() || yjVendor(id);
      allow delete: if isAdmin();
      allow create: if isAdmin() || (yjVendor(id)
        && request.resource.data.keys().hasOnly(['f', 'logs', 'last', 'df']));
      allow update: if isAdmin() || (yjVendor(id)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['f', 'logs', 'last', 'df', 'nw']));
    }
"""

HEAD = """rules_version = '2';
// NRボックス ラック調整 と スクラップ搬出 調整 のセキュリティルール
// このファイルは tools/make-rules.py で作っています。直すときはスクリプトを直して作り直してください。
service cloud.firestore {{
  match /databases/{{database}}/documents {{
    function adminEmails() {{ return [{admins}]; }}

    function signedIn() {{ return request.auth != null; }}
    function isAdmin() {{
      return signedIn()
        && request.auth.token.email_verified == true
        && request.auth.token.email.lower() in adminEmails();
    }}
    function isSelf(id) {{ return signedIn() && request.auth.uid == id; }}
"""

out = HEAD.format(admins=", ".join("'%s'" % a for a in ADMINS))
out += BLOCK.format(title="NRボックス", S="", P="")
out += BLOCK.format(title="スクラップ搬出(scrap_ で始まるコレクション)", S="Scrap", P="scrap_")
out += YOJU
out += "  }\n}\n"
root = pathlib.Path(__file__).resolve().parent.parent
(root / "firestore.rules").write_text(out, encoding="utf-8")
print("wrote firestore.rules")
# スクラップ搬出を別の Firebase プロジェクトに分けたとき、そのプロジェクトに貼るルール(スクラップの部分だけ)
sc = HEAD.format(admins=", ".join("'%s'" % a for a in ADMINS))
sc += BLOCK.format(title="スクラップ搬出(scrap_ で始まるコレクション)", S="Scrap", P="scrap_")
sc += "  }\n}\n"
(root / "firestore-scrap.rules").write_text(sc, encoding="utf-8")
print("wrote firestore-scrap.rules")
