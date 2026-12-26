// 第 1 天：2026/12/01
module.exports = {
  day: 1,
  date: '2026/12/01',
  weekday: '火',
  files: [
    {
      id: 'chat_log',
      path: 'C:/我的文档/秘封俱乐部/聊天记录.txt',
      name: '聊天记录.txt',
      kind: 'text',
      icon: 'text',
      day: 1,
      size: 34_902,
      mtime: '2026/12/01 00:12',
      content: {
        text:
`秘封通信系统 v1.0 —— 本地记录导出
范围：2026/11/29
导出时间：2026/12/01 00:12
警告：2025/04/08 — 2026/11/28 的 1,204 条记录校验失败，未能导出。
　　　秘封通信将在后台逐段尝试恢复。

[2026/11/29 22:03] 莲子：二十二点零七分到京都。……不对，是二十三点零七。我算错了 (-_-;)
[2026/11/29 22:05] 梅莉：噗，连大名鼎鼎的宇佐见小姐也会在电车上算错时间呀 (￣▽￣;)
[2026/11/29 22:06] 莲子：少得意。地下哪有星星给我看，只能靠心算。
[2026/11/29 22:09] 梅莉：好好好～我这边的窗外倒是能看见猎户座的腰带哦，三颗，排得可直啦 (´∀｀*)
[2026/11/29 22:10] 莲子：参宿一、参宿二、参宿三。其实间隔不完全相等，只是人眼脑补看直了而已。
[2026/11/29 22:11] 梅莉：是是是，莲子老师最严谨啦，你这不也在抬头看嘛 (´・ω・\`)
[2026/11/29 22:19] 梅莉：对了，我刚在车上眯了一会儿，梦见三条大桥了。像把地图折过来一样，最后一格。
[2026/11/29 22:24] 莲子：那是东海道的终点。……你做个梦都能顺脚走完东海道？
[2026/11/29 22:25] 梅莉：嘿嘿，可我觉得终点后面还有路呢。
[2026/11/29 22:41] 梅莉：早点睡吧，明天见 (っ´▽\`)っ
[2026/11/29 22:41] 莲子：明天见。六点四十，京都站。不许迟到，我可不帮你买早餐。

（记录到此为止。没有更晚的条目。）`
      }
    },
    {
      id: 'room01',
      path: 'C:/我的文档/秘封俱乐部/部室_01.jpg',
      name: '部室_01.jpg',
      kind: 'image',
      icon: 'photo',
      day: 1,
      size: 2_104_338,
      mtime: '2026/12/01 20:47',
      content: {
        kind: 'room',
        photo: 'gen/room_chairs.jpg',
        variant: 'chairs',
        seed: 1201,
        caption: '2026/11/18 16:02  北部構内·文化系馆三层',
        note: '拍的时候没开灯'
      }
    },
    {
      id: 'room02',
      path: 'C:/我的文档/秘封俱乐部/部室_02.jpg',
      name: '部室_02.jpg',
      kind: 'image',
      icon: 'photo',
      day: 1,
      size: 1_887_201,
      mtime: '2026/12/01 20:48',
      content: {
        kind: 'room',
        photo: 'gen/room_window.jpg',
        variant: 'window',
        seed: 2214,
        caption: '2026/11/18 16:04  北部構内·文化系馆三层',
        note: '窗朝西'
      }
    }
  ],
  mails: [
    {
      id: 'm01',
      day: 1,
      kind: 'bounce',
      from: 'Mail Delivery Subsystem <MAILER-DAEMON@hifuu.example>',
      to: 'usami@kyoto-u.example',
      subject: '未送达: 你回去了吗',
      date: '2026/12/01 01:12',
      evidence: 'bounce',
      body:
`This is the mail system at host hifuu.example.

I'm sorry to have to inform you that your message could not
be delivered to one or more recipients.

<merry@hifuu.example>: host mx.hifuu.example said:
    550 5.1.1 <merry@hifuu.example>: Recipient address rejected:
    User unknown

Reporting-MTA: dns; hifuu.example
X-Postfix-Queue-ID: 4F2A1C
Arrival-Date: Tue, 01 Dec 2026 01:11:58 +0900

--- Below this line is a copy of the message.

From: usami@kyoto-u.example
To: merry@hifuu.example
Subject: 你回去了吗
Date: Mon, 30 Nov 2026 22:58:41 +0900

梅莉。

我不知道该问什么。

高雄的公交末班是 20:40，我坐上了。你不在车上。
我在京都站坐到终点又坐回来，来回两趟。

如果你先回去了，回一句就好。一个字也行。
如果你没有回去——

那我不该问"你回去了吗"。我应该问"你在哪"。

莲子`
    }
  ],
  onEnter: {
    title: '新邮件',
    text: '1 封未送达报告',
    sound: 'notify'
  },
  morningNote: '08:10。昨晚的信又退回来了。聊天记录只导出了一天，在「秘封俱乐部」里，部室照片也在。……别急，先把东西看一遍。',
  interlude: {
    stamp: '23:10',
    lines: ['退信没有回音。退信本来就不会有回音。', '你关掉显示器，黑屏里映出一个人。']
  }
};
