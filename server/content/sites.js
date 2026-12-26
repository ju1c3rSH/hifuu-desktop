// 所有虚构网页。视觉统一为 2000 年代中期日式/中式的表格排版站。
// 站内跳转：<a href="#" data-href="完整URL">文字</a>
module.exports = {
  sites: [
    // ── 1. 京都大学 文化系サークル連合（day 2）─────────────────────────
    {
      url: 'http://www.kyoto-u.ac.jp/clubs',
      title: '京都大学 文化系サークル連合',
      day: 2,
      flag: null,
      html: `<html><head><meta charset="utf-8"><title>京都大学 文化系サークル連合</title>
<style>
body{background:#ffffff;color:#000000;font-family:"MS PGothic","Osaka",sans-serif;font-size:12px;margin:0;}
a:link{color:#0000cc;text-decoration:underline;}
a:visited{color:#660099;}
td{font-size:12px;line-height:1.6;}
.s10{font-size:10px;}
.s11{font-size:11px;}
.hdr{font-size:15px;font-weight:bold;color:#ffffff;letter-spacing:2px;}
.nav{font-size:11px;}
.nav a{margin-right:8px;}
.tbl{border:1px solid #9fb4c7;border-collapse:collapse;width:100%;}
.tbl th{background:#dce6ef;border:1px solid #9fb4c7;font-weight:bold;padding:3px 5px;text-align:left;font-size:11px;}
.tbl td{border:1px solid #c9d6e2;padding:3px 5px;}
</style></head>
<body>
<table width="740" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td bgcolor="#0b3d6b" height="48" style="padding:6px 12px;">
<span class="hdr">京都大学　文化系サークル連合</span><br>
<span class="s10" style="color:#c9dcee;">Kyoto University Cultural Circle Federation</span>
</td></tr>
<tr><td bgcolor="#e9eff5" style="padding:4px 12px;border-bottom:1px solid #9fb4c7;" class="nav">
<a href="#">ホーム</a><a href="#">加盟団体一覧</a><a href="#">行事予定</a><a href="#">新入生の方へ</a><a href="#">部室棟について</a><a href="#">お問い合わせ</a>
</td></tr>
</table>
<table width="740" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td width="520" valign="top" style="padding:10px 12px 30px 12px;">
<p>本連合は、京都大学における文化系サークル相互の連絡調整を目的として、昭和二十八年に設立された任意団体です。現在の加盟団体数は 41 団体。以下は団体名の五十音順です。加盟届のない団体、一年以上活動の報告がない団体は掲載されません。掲載希望の団体は、学生部課外活動係まで用紙を提出してください。</p>
<p class="s11" style="color:#444444;">※ 「部室」欄が「－」の団体は、共用スペースを使用しています。</p>
<table class="tbl" cellpadding="0" cellspacing="0">
<tr><th width="200">団体名</th><th width="110">分野</th><th width="80">活動日</th><th>部室</th></tr>
<tr><td>アコースティックギター部</td><td>音楽</td><td>火・金</td><td>部室棟 2F-4</td></tr>
<tr><td>映画研究会</td><td>映像</td><td>木</td><td>部室棟 3F-1</td></tr>
<tr><td>演劇研究会</td><td>演劇</td><td>月・木</td><td>部室棟 3F-5</td></tr>
<tr><td>音楽研究会</td><td>音楽</td><td>土</td><td>部室棟 2F-7</td></tr>
<tr><td>華道部</td><td>芸道</td><td>木</td><td>部室棟 1F-6</td></tr>
<tr><td>軽音楽部</td><td>音楽</td><td>水・土</td><td>部室棟 B1-1</td></tr>
<tr><td>考古学研究会</td><td>学術</td><td>水</td><td>－</td></tr>
<tr><td>茶道部</td><td>芸道</td><td>火・木</td><td>部室棟 1F-5</td></tr>
<tr><td>写真部</td><td>映像</td><td>金</td><td>部室棟 2F-2</td></tr>
<tr><td>将棋部</td><td>棋類</td><td>月・水</td><td>部室棟 1F-1</td></tr>
<tr><td>児童文学研究会</td><td>文学</td><td>木</td><td>－</td></tr>
<tr><td>鉄道研究会</td><td>学術</td><td>水</td><td>部室棟 2F-6</td></tr>
<tr><td>天文同好会</td><td>学術</td><td>金（観望会は随時）</td><td>部室棟 2F-9</td></tr>
<tr><td>文学研究会</td><td>文学</td><td>火</td><td>部室棟 3F-3</td></tr>
<tr><td>邦楽部</td><td>音楽</td><td>土</td><td>部室棟 1F-8</td></tr>
<tr><td>放送研究会</td><td>映像</td><td>木</td><td>部室棟 3F-8</td></tr>
<tr><td>漫画研究会</td><td>出版</td><td>金</td><td>部室棟 3F-4</td></tr>
<tr><td>マンドリンクラブ</td><td>音楽</td><td>火・土</td><td>部室棟 2F-3</td></tr>
<tr><td>民俗学研究会</td><td>学術</td><td>木</td><td>－</td></tr>
<tr><td>落語研究会</td><td>演芸</td><td>水・土</td><td>部室棟 3F-6</td></tr>
<tr><td>歴史研究会</td><td>学術</td><td>月</td><td>部室棟 2F-8</td></tr>
</table>
<p class="s11" style="margin-top:14px;border-left:4px solid #9fb4c7;padding-left:8px;">
【お知らせ】2026 年度の一覧に更新しました（4/1）。<br>
部室棟の使用申請は 4/10 までに学生部へ。
</p>
</td>
<td width="220" valign="top" style="padding:10px 12px 30px 8px;background:#f7f7f2;border-left:1px solid #dddddd;">
<div style="border:1px solid #999999;background:#ffffff;padding:6px;">
<div class="s11" style="font-weight:bold;margin-bottom:4px;">団体名で検索</div>
<form action="#" onsubmit="return false;">
<input type="text" value="秘封" size="12" style="font-size:12px;border:1px solid #999999;">
<input type="button" value="検索" style="font-size:11px;">
</form>
<div class="s10" style="color:#990000;margin-top:4px;">該当する団体はありません。</div>
</div>
<div class="s11" style="margin-top:12px;line-height:1.8;">
加盟団体数　41<br>
非加盟（申請中）　2<br>
部室空き　3 室<br>
<a href="#">部室棟 配置図</a><br>
</div>
<div style="margin-top:14px;border:1px solid #cccccc;background:#ffffff;padding:6px;" class="s11">
<b>新入生説明会</b><br>
4/12（水）16:30〜<br>
吉田南 共同学舎 2F
</div>
</td></tr>
</table>
<table width="740" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="border-top:1px solid #9fb4c7;padding:8px 12px 24px 12px;" class="s10">
最終更新 2026/04/01　学生部課外活動係<br>
Copyright (C) 2004-2026 京都大学 文化系サークル連合 All Rights Reserved.
</td></tr>
</table>
</body></html>`
    },

    // ── 2. 怪談 BBS スレッド 1130（day 3）────────────────────────────
    {
      url: 'http://www.kyoto-occult.net/bbs/thread/1130',
      title: '京都 怪談・心霊 掲示板｜スレッド 1130',
      day: 3,
      flag: null,
      html: `<html><head><meta charset="utf-8"><title>北山で白い帽子の女の子を見た人いますか</title>
<style>
body{background:#e8e8e8;color:#000000;font-family:"MS PGothic","Osaka",sans-serif;font-size:12px;margin:0;}
a:link{color:#0000cc;}
a:visited{color:#660099;}
td{font-size:12px;line-height:1.7;}
.s10{font-size:10px;}
.win{background:#ffffff;border:1px solid #808080;}
.hd{background:#000066;color:#ffffff;font-size:12px;font-weight:bold;padding:3px 6px;}
.tb{border-collapse:collapse;width:100%;}
.tb th{background:#dedede;border:1px solid #b0b0b0;font-size:11px;padding:2px 4px;text-align:left;}
.tb td{border:1px solid #b0b0b0;padding:3px 5px;vertical-align:top;}
.cnt{display:inline-block;border:1px solid #666666;background:#000000;color:#33ff33;font-family:monospace;font-size:11px;padding:0 3px;margin-left:1px;}
</style></head>
<body>
<table width="760" align="center" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;">
<tr><td>
<div class="win">
<div class="hd">京都 怪談・心霊 掲示板　―　北山・上賀茂板</div>
<table width="100%" cellpadding="6" cellspacing="0" border="0"><tr>
<td class="s10" style="color:#333333;">京都とその周辺で見たもの、聞いたもの。断定はしない。名前も書かない。<br>
訪問者数 <span class="cnt">0</span><span class="cnt">0</span><span class="cnt">1</span><span class="cnt">1</span><span class="cnt">3</span><span class="cnt">0</span></td>
<td align="right" class="s10"><a href="#">板のトップ</a> ｜ <a href="#">過去ログ</a> ｜ <a href="#">削除依頼</a></td>
</tr></table>
</div>
</td></tr>
</table>

<table width="760" align="center" cellpadding="0" cellspacing="0" border="0">
<tr>
<td width="560" valign="top" style="padding:8px 6px 0 0;">
<div class="win">
<div style="background:#eeeeee;border-bottom:1px solid #b0b0b0;padding:5px 8px;">
<span style="font-size:13px;font-weight:bold;">北山で白い帽子の女の子を見た人いますか</span><br>
<span class="s10" style="color:#555555;">スレッド番号 1130　作成 2026/11/30 22:14　投稿者 usami_r</span>
</div>
<table class="tb" cellpadding="0" cellspacing="0">
<tr><th width="150">1 名前：usami_r</th><th>投稿日：2026/11/30(月) 22:14</th></tr>
<tr><td colspan="2" style="padding:8px 10px;">
<p>はじめて書きます。読みにくい文ですみません。</p>
<p>十一月の、日が落ちて十分ほどのころです。北山の、植物園の西側の道を歩いていました。電灯の下に、白い帽子をかぶった女の子が立っていました。つばの広い、夏の帽子でした。十一月に、あの帽子をかぶっている人を、ほかに見たことがありません。</p>
<p>背は、私より低かったと思います。顔は見ていません。見ないほうがいいと思ったからではなく、見る前に目が滑った気がします。私が近づいても、動きませんでした。</p>
<p>「こんばんは」と言いました。返事はあったのか、なかったのか、覚えていません。帽子のつばが、少しだけ動いた気はします。</p>
<p>気がついたら、来た方向へ戻っていました。時計を見たら、二十分以上経っていました。歩いた覚えはありません。</p>
<p>その日から、同じ道は通っていません。怖いからではありません。通ると、また会ってしまいそうで、会ったあとに何を言えばいいのか決めていないからです。</p>
<p>返信は要りません。ただ、いたなら、いたと書いてください。</p>
</td></tr>
</table>
<div style="border-top:1px solid #b0b0b0;background:#f4f4f4;padding:6px 8px;" class="s11">
このスレッドは 0 件の返信があります。<br>
<span class="s10" style="color:#777777;">※ 新規投稿の受付は 2026/12/01 00:00 に終了しました。</span><br>
<span style="display:inline-block;margin-top:4px;border:1px solid #aaaaaa;background:#d0d0d0;color:#888888;padding:1px 10px;">返信する</span>
</div>
</div>
</td>
<td width="200" valign="top" style="padding:8px 0 0 6px;">
<div class="win">
<div style="background:#dedede;border-bottom:1px solid #b0b0b0;padding:3px 6px;font-size:11px;font-weight:bold;">最近の投稿</div>
<table width="100%" cellpadding="4" cellspacing="0" border="0" class="s10">
<tr><td><a href="#">四条大橋の下で名前を呼ばれた</a><br><span style="color:#777777;">12/03　4 件</span></td></tr>
<tr><td><a href="#">下鴨の古い家の、二階の窓</a><br><span style="color:#777777;">12/02　7 件</span></td></tr>
<tr><td><a href="#">蓮台野で写真を撮った</a><br><span style="color:#777777;">12/02　3 件</span></td></tr>
<tr><td><a href="#">百万遍の交差点、夜中の信号</a><br><span style="color:#777777;">12/01　5 件</span></td></tr>
</table>
</div>

</td>
</tr>
</table>
<div style="width:760px;margin:14px auto 24px auto;border-top:1px solid #999999;padding-top:6px;" class="s10">
最終更新 2026/12/03　京都 怪談・心霊 掲示板　管理人<br>
Copyright (C) 1999-2026 kyoto-occult.net　無断転載を禁じます。
</div>
</body></html>`
    },

    // ── 3. 古書 山猫堂 検索結果（day 4）─────────────────────────────
    {
      url: 'http://www.furuhon-kyoto.jp/search?q=燕石博物志',
      title: '検索結果｜古書 山猫堂',
      day: 4,
      flag: null,
      html: `<html><head><meta charset="utf-8"><title>検索結果｜古書 山猫堂</title>
<style>
body{background:#ffffff;color:#222222;font-family:"MS PGothic","Osaka",sans-serif;font-size:12px;margin:0;}
a:link{color:#0000cc;}
a:visited{color:#660099;}
td{font-size:12px;line-height:1.75;}
.s10{font-size:10px;}
.s11{font-size:11px;}
h2{font-size:13px;margin:0 0 6px 0;padding:2px 6px;background:#efe6d2;border-left:5px solid #7a5c33;}
</style></head>
<body>
<table width="720" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="padding:12px 0 4px 0;">
<table width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td bgcolor="#3a2a18" height="52" style="padding:0 12px;">
<span style="font-size:19px;color:#f2e8d5;letter-spacing:6px;">古書　山猫堂</span><br>
<span class="s10" style="color:#c9b48f;letter-spacing:2px;">FURUHON YAMANEKO-DO ・ KYOTO ・ since 1951</span>
</td>
<td bgcolor="#3a2a18" align="right" style="padding:0 12px;" class="s10">
<span style="color:#e8dcc2;">京都市上京区　寺町通今出川上ル<br>営業 10:00-18:00　水曜休</span>
</td></tr>
</table>
</td></tr>
<tr><td bgcolor="#efe6d2" style="padding:3px 8px;border-bottom:1px solid #b8a382;" class="s11">
<a href="#">新入荷</a> ｜ <a href="#">和書目録</a> ｜ <a href="#">洋書目録</a> ｜ <a href="#">買取</a> ｜ <a href="#">店舗案内</a> ｜ <a href="#">注文方法</a>
</td></tr>
</table>

<table width="720" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="padding:14px 10px 10px 10px;">
<form action="#" onsubmit="return false;" style="margin-bottom:12px;">
<span class="s11">書名・著者名で検索</span>
<input type="text" value="燕石博物志" size="26" style="font-size:12px;border:1px solid #8a7350;">
<input type="button" value=" 検索 " style="font-size:11px;">
<span class="s10" style="color:#666666;margin-left:10px;">（目録未登録の在庫は、お問い合わせください）</span>
</form>

<h2>検索結果</h2>
<p class="s11" style="margin:0 0 8px 0;">検索語：<b>燕石博物志</b>　／　検索対象：書名・著者名・出版事項　／　該当 0 件</p>
<div style="border:1px solid #cccccc;background:#fafafa;padding:12px;margin:10px 0;">
<p style="margin:0 0 6px 0;"><b>該当する商品はありませんでした。</b></p>
<p class="s11" style="margin:0;color:#555555;">入力された語を含む商品は、現在の目録に登録されておりません。表記の揺れ（旧字・略字・かな書き）によって検索されない場合もございます。</p>
</div>

<h2>お探しの商品が見つからない場合</h2>
<table width="100%" cellpadding="0" cellspacing="0" border="0" class="s11">
<tr><td width="18" valign="top">一、</td><td style="padding-bottom:8px;"><b>手紙にて</b>　書名・著者名・出版年・装幀のうち、お分かりになる範囲をお書きください。目録に載せていない在庫もございます。返信には一週間ほどいただきます。</td></tr>
<tr><td valign="top">二、</td><td style="padding-bottom:8px;"><b>電話にて</b>　営業時間内（午前十時より午後六時まで）。水曜は終日、店を閉めております。</td></tr>
<tr><td valign="top">三、</td><td style="padding-bottom:8px;"><b>店頭にて</b>　水曜と土曜の午後は、店主が店に居ります。目録にない本の話をするには、これが一番早うございます。寺町を上がって、暖簾をくぐってください。</td></tr>
</table>

<div style="margin:16px 0 8px 0;border:1px solid #999999;background:repeating-linear-gradient(45deg,#e8c34a 0 8px,#2a2a2a 8px 16px);padding:2px;">
<div style="background:#ffffff;text-align:center;font-size:11px;padding:3px;">通信販売のページは準備中です。</div>
</div>

<h2>店舗案内</h2>
<table cellpadding="4" cellspacing="0" border="0" class="s11" style="border:1px solid #d8cbb4;">
<tr><td bgcolor="#f6f0e4" width="90">所在地</td><td>京都市上京区寺町通今出川上ル鶴山町 412</td></tr>
<tr><td bgcolor="#f6f0e4">電話</td><td>075-231-xxxx（午前十時〜午後六時）</td></tr>
<tr><td bgcolor="#f6f0e4">創業</td><td>昭和二十六年（1951）四月</td></tr>
<tr><td bgcolor="#f6f0e4">取扱</td><td>和書・洋書・古地図・金石文拓本</td></tr>
<tr><td bgcolor="#f6f0e4">休業</td><td>水曜・年末年始</td></tr>
</table>
</td></tr>
</table>

<table width="720" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="border-top:1px solid #b8a382;padding:10px 10px 26px 10px;">
<p style="margin:0 0 8px 0;font-size:11px;color:#3a2a18;line-height:1.9;">
当店は昭和二十六年から同じ場所で商いをしております。扱ったことのない本は、扱ったことがないと申し上げることにしております。
</p>
<span class="s10">最終更新 2026/05/22　古書 山猫堂<br>
Copyright (C) 2001-2026 古書 山猫堂　当サイトの文章・目録の転載を禁じます。</span>
</td></tr>
</table>
</body></html>`
    },

    // ── 4. merry.hifuu.example（day 9, 404）─────────────────────────
    {
      url: 'http://merry.hifuu.example/',
      title: '404 Not Found',
      day: 9,
      flag: null,
      html: `<html><head><meta charset="utf-8"><title>404 Not Found</title>
<style>
body{background:#ffffff;color:#000000;font-family:"Times New Roman",serif;font-size:14px;margin:20px 24px;}
h1{font-size:20px;font-weight:normal;margin:0 0 10px 0;}
hr{border:0;border-top:1px solid #999999;margin:14px 0;}
address{font-style:italic;}
</style></head>
<body>
<h1>Not Found</h1>
<p>The requested URL / was not found on this server.</p>
<hr>
<address>Apache/1.3.27 Server at merry.hifuu.example Port 80</address>
<div style="margin-top:48px;padding-top:8px;border-top:1px dashed #bbbbbb;font-family:'MS Gothic',monospace;font-size:11px;color:#555555;">
<p style="margin:0 0 6px 0;">以下是缓存的旧版本片段（最后一次成功取回：2026-11-30 04:02，此后该主机不再应答）：</p>
<pre style="margin:0;font-family:'MS Gothic',monospace;font-size:11px;color:#333333;">&lt;!-- last edited 2026-11-29 21:12 --&gt;
&lt;!-- 明天回来再写 --&gt;</pre>
</div>
<!-- last edited 2026-11-29 21:12 -->
<!-- 明天回来再写 -->
</body></html>`
    },

    // ── 5. localhost:3170 手稿 p1（day 7）───────────────────────────
    {
      url: 'http://localhost:3170/',
      title: '論「非閉合境界項」の物理定数としての可能性',
      day: 7,
      discoverOnly: true,
      flag: 'ev_page3170',
      html: `<html><head><meta charset="utf-8"><title>論「非閉合境界項」の物理定数としての可能性</title>
<style>
body{background:#ffffff;color:#1a1a1a;font-family:"MS Gothic",monospace;font-size:13px;line-height:1.85;margin:0;}
p{margin:0 0 1em 0;}
a:link{color:#0000cc;}
h1{font-size:16px;font-weight:normal;line-height:1.5;margin:0 0 8px 0;letter-spacing:0.5px;}
h2{font-size:13px;font-weight:normal;margin:1.6em 0 0.4em 0;letter-spacing:2px;}
.meta{font-size:11px;color:#666666;line-height:1.7;}
hr{border:0;border-top:1px solid #cccccc;margin:16px 0;}
.wrap{position:relative;max-width:640px;margin:44px auto 64px auto;padding:0 10px;}
.intra{position:absolute;right:0;top:-28px;border:1px solid #b0b0b0;padding:1px 5px;font-size:9px;letter-spacing:3px;color:#888888;}
</style></head>
<body>
<div class="wrap">
<div class="intra">intra</div>
<p class="meta">京都大学 理学研究科　学内共有領域／私設ディレクトリ　3170</p>
<h1>論「非閉合境界項」の物理定数としての可能性</h1>
<p class="meta">宇佐見 蓮子（京都大学 理学研究科 超統一物理学）</p>
<hr>
<p class="meta">未公開草稿 / 最終更新 2024-11-30 03:17 / 参照禁止</p>
<h2>要旨</h2>
<p>本稿は、有効作用に一点だけ加えられる非閉合境界項が、繰り込みの処方に依存しない無次元定数 ξ として現れる可能性を検討する。摂動の各次数において ξ は発散項と結合し、通常の相殺項では吸収しきれない残余を残す。三次元格子による数値評価と、次元正則化による解析の双方で、残余は同じ値に収束した。</p>
<p>ξ = 3.170（有効数字四位。最後の桁の誤差は ±2）。この値は、結合定数、質量、格子間隔、カットオフのいずれを変えても動かない。動かないという事実だけが、現時点で唯一の根拠である。ξ をゼロに固定する対称性は、まだ見つかっていない。</p>
<p>この項は模型の欠陥ではない、と私は考えている。しかし、それが何の痕跡なのかは、まだ書けない。</p>
<p class="meta">キーワード：非閉合境界項、繰り込み、無次元定数、ξ、残余</p>
<hr>
<p class="meta">本稿は公開を目的としない。引用・参照・言及を禁ずる。</p>
<p style="text-align:right;margin-top:26px;"><a href="#" data-href="http://localhost:3170/p2.html">次頁 →</a></p>
</div>
</body></html>`
    },

    // ── 6. localhost:3170 手稿 p2（day 8）──────────────────────────
    {
      url: 'http://localhost:3170/p2.html',
      title: '§0 この草稿について',
      day: 8,
      discoverOnly: true,
      flag: 'cert_title',
      html: `<html><head><meta charset="utf-8"><title>§0 この草稿について</title>
<style>
body{background:#ffffff;color:#1a1a1a;font-family:"MS Gothic",monospace;font-size:13px;line-height:1.85;margin:0;}
p{margin:0 0 1em 0;}
a:link{color:#0000cc;}
h1{font-family:"SimSun","MS Mincho",serif;font-size:16px;font-weight:bold;text-align:center;margin:0 0 6px 0;letter-spacing:2px;}
h2{font-size:13px;font-weight:normal;margin:1.8em 0 0.4em 0;letter-spacing:2px;}
.meta{font-size:11px;color:#666666;line-height:1.7;}
hr{border:0;border-top:1px solid #cccccc;margin:14px 0;}
.wrap{position:relative;max-width:640px;margin:44px auto 64px auto;padding:0 10px;}
.intra{position:absolute;right:0;top:-28px;border:1px solid #b0b0b0;padding:1px 5px;font-size:9px;letter-spacing:3px;color:#888888;}
</style></head>
<body>
<div class="wrap">
<div class="intra">intra</div>
<h1>献给那个我记不起名字的人。</h1>
<p class="meta" style="text-align:right;">p.2 / 2</p>
<hr>
<h2>§0　この草稿について</h2>
<p>この草稿は、発表しない。投稿もしない。指導教官にも、共同研究者にも、同僚にも見せていない。ここに書いているのは、昼の計算から漏れ続けるものの始末である。どの処方でも消えない定数、根拠のない直感、説明のつかない半秒の遅れ。それらをこの稿へ移して、蓋をする。蓋のできた状態を、私は勤務時間の秩序と呼んでいる。中身を読む者は想定していない。私自身も、読み返すつもりはない。</p>
<p>一昨年の冬の夜、また ξ は消えなかった。また、誰もいない部屋に向って、文の後半だけを言った。そのあとで、私はこの誤差に名前を与えた。数学が未知数に文字を割り当てるのと同じ手続きである。異常を認めたのではない。名を与えれば、式の一箇所に閉じ込められる。閉じ込めたまま、二年が経った。二年のあいだ、この頁を開いたのは、私だけである。</p>
<h2>§0.1</h2>
<p>空いている椅子に向って、文の後半を言ってしまう癖がある。<br>
聞いていた人間がいた形跡は、どこにもない。</p>
<hr>
<p class="meta">未公開草稿 / 最終更新 2024-11-30 03:17 / 参照禁止</p>
<p class="meta">本稿は公開を目的としない。引用・参照・言及を禁ずる。</p>
<p style="margin-top:26px;"><a href="#" data-href="http://localhost:3170/">← 前頁</a></p>
</div>
</body></html>`
    },

    // ── 7. 蓮台野 無縁墓 名称録（day 10）──────────────────────────
    {
      url: 'http://www.kyoto-u.ac.jp/~rendaino/meibo',
      title: '蓮台野 無縁墓 名称録（試案）',
      day: 10,
      flag: 'cert_roster',
      html: `<html><head><meta charset="utf-8"><title>蓮台野 無縁墓 名称録（試案）</title>
<style>
body{background:#ffffff;color:#000000;font-family:"MS PGothic","Osaka",sans-serif;font-size:12px;margin:0;}
a:link{color:#0000cc;}
a:visited{color:#660099;}
td{font-size:12px;line-height:1.8;}
.s10{font-size:10px;}
.s11{font-size:11px;}
h1{font-size:15px;margin:0 0 4px 0;}
h2{font-size:13px;margin:22px 0 6px 0;padding:2px 0 2px 8px;border-left:5px solid #556655;background:#eef1ee;}
.tb{border-collapse:collapse;width:100%;}
.tb th{background:#e6e9e6;border:1px solid #9aa59a;font-size:11px;padding:3px 5px;text-align:left;}
.tb td{border:1px solid #c2cbc2;padding:4px 6px;vertical-align:top;}
</style></head>
<body>
<table width="720" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="padding:10px 0 0 0;" class="s10">
<a href="#">京都大学</a> &gt; <a href="#">文学研究科</a> &gt; <a href="#">民俗学研究室</a> &gt; 資料
</td></tr>
<tr><td bgcolor="#556655" style="padding:5px 10px;" class="s11">
<span style="color:#ffffff;font-weight:bold;">京都大学大学院 文学研究科　民俗学研究室</span>
<span style="color:#cdd8cd;margin-left:14px;">資料公開ページ</span>
</td></tr>
<tr><td style="padding:16px 10px 8px 10px;">
<h1>蓮台野 無縁墓 名称録（試案）</h1>
<p class="s10" style="color:#555555;margin:0;">平成二十九年四月 起稿／令和八年三月 現在</p>
</td></tr>
<tr><td style="padding:6px 10px 0 10px;">
<p>蓮台野は、京都東山の北に連なる古い葬地である。平安後期には刑場が置かれ、以後、都の内外から無縁の死者がこの地に運ばれた。近世に入っても、墓を建てる者のない死者を葬る習慣は続いた。本表は、江戸期から昭和期にかけて、諸家の文書・過去帳・寺社の控えに名のみを見いだし、墓石の現存しないものを輯録したものである。年代は文書に記された年を、名は判読できた範囲をそのまま掲げた。判読できない一字は○で示し、名そのものが伝わらない場合は「某」とした。本表は試案であり、同定にはなお検討を要する。</p>
<h2>一覧</h2>
<table class="tb" cellpadding="0" cellspacing="0">
<tr><th width="130">年代</th><th width="220">名</th><th>備考</th></tr>
<tr><td>寛文年間</td><td>女、名は伝わらず</td><td>西光寺過去帳にのみ見える。戒名なし。</td></tr>
<tr><td>元禄三年</td><td>某</td><td>墓石なし。位牌のみ現存。</td></tr>
<tr><td>享保十二年</td><td>某、○之助</td><td>紙背の墨が流れ、下の一字は読めない。</td></tr>
<tr><td>宝暦の頃</td><td>童、名は伝わらず</td><td>飢饉の年。同じ欄に三人分の墨跡。</td></tr>
<tr><td>文政年間</td><td>某、行商</td><td>行方不明。届けなし。</td></tr>
<tr><td>天保七年</td><td>女、○</td><td>寺の控えに「預り置く」とある。</td></tr>
<tr><td>明治五年</td><td>某</td><td>壬申戸籍より除かれる。除籍の理由は記されていない。</td></tr>
<tr><td>昭和二十六年</td><td>女</td><td>身元不明のまま。所持品は帽子一つのみ。</td></tr>
<tr><td>&nbsp;</td><td>&nbsp;</td><td>記載を待つ。</td></tr>
</table>
<p class="s10" style="color:#555555;margin-top:8px;">※ 本表の配列は年代順であり、同定の確度を示すものではない。※ 空欄は欠落ではなく、未記載である。</p>
<h2>凡例</h2>
<p class="s11" style="margin-top:0;">「某」は名が伝わらないもの、「○」は一字が判読できないものを示す。年代の記載がない文書については、紙質と墨色からおおよその時期を推定し、括弧を付さずに掲げた。出典は備考欄に略記した。原本の閲覧は、事前に研究室までご連絡ください。</p>
</td></tr>
</table>
<table width="720" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="border-top:1px solid #9aa59a;padding:8px 10px 26px 10px;" class="s10">
本表は試案であり、加筆修正を受け付ける。連絡先：文学研究科 民俗学研究室<br>
最終更新 2026/03/18　京都大学大学院文学研究科 民俗学研究室<br>
Copyright (C) 2017-2026 京都大学 文学研究科　無断転載を禁じます。
</td></tr>
</table>
</body></html>`
    },

    // ── 8. 気象庁 京都府 予報（day 10）─────────────────────────────
    {
      url: 'http://www.jma.go.jp/forecast/kyoto/1213',
      title: '京都府の天気予報｜気象庁',
      day: 10,
      flag: null,
      html: `<html><head><meta charset="utf-8"><title>京都府の天気予報｜気象庁</title>
<style>
body{background:#ffffff;color:#000000;font-family:"MS PGothic","Osaka",sans-serif;font-size:12px;margin:0;}
a:link{color:#0000cc;}
a:visited{color:#660099;}
td{font-size:12px;line-height:1.7;}
.s10{font-size:10px;}
.s11{font-size:11px;}
h1{font-size:14px;margin:0 0 6px 0;}
h2{font-size:12px;margin:18px 0 5px 0;padding:3px 6px;background:#e4ecf5;border-left:4px solid #1d4f8f;}
.tb{border-collapse:collapse;width:100%;}
.tb th{background:#eef2f7;border:1px solid #8ea6c0;font-size:11px;padding:3px 4px;}
.tb td{border:1px solid #b9c9da;padding:4px 5px;text-align:center;}
.ic{width:34px;height:34px;border:1px solid #999999;background:#ffffff;position:relative;margin:0 auto;}
</style></head>
<body>
<table width="740" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td bgcolor="#1d4f8f" style="padding:6px 12px;">
<span style="color:#ffffff;font-size:15px;font-weight:bold;letter-spacing:3px;">気　象　庁</span>
<span style="color:#c6d8ec;font-size:10px;margin-left:16px;">Japan Meteorological Agency</span>
</td></tr>
<tr><td bgcolor="#e4ecf5" style="padding:3px 10px;border-bottom:1px solid #8ea6c0;" class="s11">
<a href="#">ホーム</a> ｜ <a href="#">防災情報</a> ｜ <a href="#">天気予報</a> ｜ <a href="#">観測データ</a> ｜ <a href="#">季節情報</a> ｜ <a href="#">統計・資料</a>
</td></tr>
</table>

<table width="740" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="padding:12px 12px 6px 12px;">
<h1>京都府の天気予報</h1>
<p class="s10" style="color:#555555;margin:0;">発表：京都地方気象台　2026年12月10日 05:00</p>

<h2>12月13日（日）の予報</h2>
<table class="tb" cellpadding="0" cellspacing="0">
<tr><th width="110">日付</th><th width="90">天気</th><th width="70">最高</th><th width="70">最低</th><th width="90">降水確率</th><th>備考</th></tr>
<tr>
<td>12月13日（日）</td>
<td style="text-align:left;">晴れ時々曇り</td>
<td>11℃</td><td>3℃</td><td>10%</td>
<td style="text-align:left;font-size:11px;">朝晩は冷え込む。南部では霜。</td>
</tr>
</table>

<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;">
<tr>
<td align="center" width="33%" class="s10">
<div class="ic"><div style="position:absolute;left:9px;top:9px;width:14px;height:14px;border-radius:50%;background:#e8a100;"></div></div>
<div style="margin-top:3px;">晴れ</div>
</td>
<td align="center" width="33%" class="s10">
<div class="ic"><div style="position:absolute;left:6px;top:13px;width:22px;height:9px;border-radius:6px;background:#b9b9b9;"></div></div>
<div style="margin-top:3px;">曇り</div>
</td>
<td align="center" width="33%" class="s10">
<div class="ic" style="background:#1b2a44;"><div style="position:absolute;left:7px;top:8px;width:13px;height:13px;border-radius:50%;background:#f2e7c4;"></div><div style="position:absolute;left:12px;top:6px;width:12px;height:12px;border-radius:50%;background:#1b2a44;"></div></div>
<div style="margin-top:3px;">夜（晴れ）</div>
</td>
</tr>
</table>

<h2>時間帯別</h2>
<table class="tb" cellpadding="0" cellspacing="0">
<tr><th width="120">時間帯</th><th width="180">天気</th><th width="110">気温</th><th width="110">降水確率</th><th>風</th></tr>
<tr><td>00-06</td><td>晴れ</td><td>3℃</td><td>0%</td><td>弱い</td></tr>
<tr><td>06-12</td><td>晴れ</td><td>5℃</td><td>0%</td><td>弱い</td></tr>
<tr><td>12-18</td><td>晴れ時々曇り</td><td>11℃</td><td>10%</td><td>北の風 2m</td></tr>
<tr><td>18-24</td><td>晴れ</td><td>6℃</td><td>0%</td><td>弱い</td></tr>
</table>

<h2>天文情報</h2>
<p style="margin:0;">ふたご座流星群が極大。月齢 4.6、深夜の観測条件は良好。</p>
<p class="s11" style="color:#555555;">月の入りは 22時ごろ。市街地でも一時間に十個程度は見られる見込み。府北部の山間部では、路面の凍結に注意。</p>

<h2>注意報・警報</h2>
<p class="s11" style="margin:0;">現在、京都府に発表されている注意報・警報はありません。乾燥注意報は 12月11日 まで継続の見込みです。</p>

<h2>週間予報（京都）</h2>
<table class="tb" cellpadding="0" cellspacing="0">
<tr><th width="110">日付</th><th>天気</th><th width="80">最高</th><th width="80">最低</th><th width="90">降水確率</th></tr>
<tr><td>12/13（日）</td><td>晴れ時々曇り</td><td>11℃</td><td>3℃</td><td>10%</td></tr>
<tr><td>12/14（月）</td><td>晴れ</td><td>12℃</td><td>2℃</td><td>0%</td></tr>
<tr><td>12/15（火）</td><td>曇り</td><td>10℃</td><td>4℃</td><td>30%</td></tr>
<tr><td>12/16（水）</td><td>曇り時々晴れ</td><td>9℃</td><td>3℃</td><td>20%</td></tr>
</table>
</td></tr>
</table>

<table width="740" align="center" cellpadding="0" cellspacing="0" border="0">
<tr><td style="border-top:1px solid #8ea6c0;padding:8px 12px 26px 12px;" class="s10">
気象庁 京都地方気象台 / 本ページは 2026年12月10日 05:00 に更新されました<br>
Copyright (C) 2026 Japan Meteorological Agency. 無断転載を禁じます。
</td></tr>
</table>
</body></html>`
    }
  ]
};
