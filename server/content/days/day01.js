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
范围：2025/04/08 — 2026/11/29
导出时间：2026/12/01 00:12

[2025/04/08 18:20] 莲子：文化系馆三楼那张海报，是你贴的？
[2025/04/08 18:21] 梅莉：嗯。没有联系方式。我想，看得见的人自然会来。
[2025/04/08 18:21] 莲子：逻辑上讲，那不算招新。
[2025/04/08 18:22] 梅莉：那你还来。
[2025/04/08 18:22] 莲子：我路过。……好吧。我看了三遍那张海报。

[2025/04/15 21:03] 梅莉：今天在食堂，你把盐当糖放进咖啡了。
[2025/04/15 21:04] 莲子：我在想边界条件。
[2025/04/15 21:04] 梅莉：那杯咖啡也是边界条件吗？
[2025/04/15 21:05] 莲子：……是。它现在在垃圾桶里，离开了杯子的边界。

[2025/09/02 02:11] 梅莉：我又梦见那条缝了。
[2025/09/02 02:12] 莲子：缝在哪。
[2025/09/02 02:12] 梅莉：在墙和墙之间。像有人把两张纸叠在一起，又没对齐。
[2025/09/02 02:14] 莲子：醒了就好。醒了就还在这一侧。
[2025/09/02 02:15] 梅莉：莲子。
[2025/09/02 02:15] 莲子：在。
[2025/09/02 02:16] 梅莉：没什么。就是想确认一下打字的是你。

[2026/03/30 19:40] 莲子：燕石博物志卷三我读完了。
[2026/03/30 19:41] 梅莉：怎么样？
[2026/03/30 19:41] 莲子：不可证伪。但我承认它内部自洽。
[2026/03/30 19:42] 梅莉：这是你最高的评价。
[2026/03/30 19:43] 莲子：这是我最不像评价的评价。

[2026/11/29 22:03] 莲子：二十二点零七分到京都。……不对，是二十三点零七。我算错了。
[2026/11/29 22:05] 梅莉：你在车上还算时间呀。
[2026/11/29 22:06] 莲子：地下没有星。只能算。
[2026/11/29 22:09] 梅莉：我这边的窗外有猎户座的腰带。三颗，很直。
[2026/11/29 22:10] 莲子：参宿一、参宿二、参宿三。间隔不完全相等，人眼会把它看直。
[2026/11/29 22:11] 梅莉：你看，你也会看。
[2026/11/29 22:19] 梅莉：我梦见三条大桥了。地图折过来，最后一格。
[2026/11/29 22:24] 莲子：那是东海道的终点。你在做梦的时候走到了终点。
[2026/11/29 22:25] 梅莉：终点后面还有路呢。
[2026/11/29 22:41] 梅莉：明天见。
[2026/11/29 22:41] 莲子：明天见。六点四十，京都站。别迟到。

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
Date: Tue, 30 Nov 2026 22:58:41 +0900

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
  }
};
