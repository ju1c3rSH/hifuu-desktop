// 第 3 天：2026/12/03
module.exports = {
  day: 3,
  date: '2026/12/03',
  weekday: '木',
  files: [
    {
      id: 'dream1203',
      path: '桌面/梦_1203.txt',
      name: '梦_1203.txt',
      kind: 'text',
      icon: 'note',
      day: 3,
      size: 1_096,
      mtime: '2026/12/03 04:12',
      content: {
        text:
`一个房间。不是我住过的任何一间。

窗帘是浅灰色的，左边那一幅短了一寸，吊在那里，透进来的光落在桌角。
窗台上摆着一只剪开的塑料瓶，里面插着一支已经干了的东西，看不出是什么。

墙上挂着一块白板。白板上是排班表，格子用尺子划过，很直。
夜班那一列有五个名字。第三个被擦过，擦得很轻，擦完又补了别人的名字。
补上去的字比原来的深。

床头柜上有一只药瓶。标签朝墙。

我数了一下窗。两扇。第二扇外面是别人的阳台，晾着一件洗到发白的衬衫，袖子垂着。

客厅有一只钟，走得很慢。

（醒来时这一段已经在文件里了。不是我打的。）`
      }
    },
    {
      id: 'd03_folder',
      path: 'C:/我的文档/秘封俱乐部/高雄',
      name: '高雄',
      kind: 'folder',
      icon: 'folder',
      day: 3,
      size: 0,
      mtime: '2026/12/03 22:10',
      content: null
    }
  ],
  mails: [
    {
      id: 'm02',
      day: 3,
      kind: 'bounce',
      from: 'Mail Delivery Subsystem <MAILER-DAEMON@hifuu.example>',
      to: 'usami@kyoto-u.example',
      subject: '未送达: 你的帽子在我这里',
      date: '2026/12/03 02:47',
      evidence: 'bounce',
      body:
`This is the mail system at host hifuu.example.

Your message could not be delivered to one or more recipients.
No further information is available.

<merry@hifuu.example>: host mx.hifuu.example said:
    550 5.1.1 <merry@hifuu.example>: Recipient address rejected:
    unknown user

Reporting-MTA: dns; hifuu.example
X-Postfix-Queue-ID: 7B93E0
Arrival-Date: Thu, 03 Dec 2026 02:47:12 +0900

--- Below this line is a copy of the message.

From: usami@kyoto-u.example
To: merry@hifuu.example
Subject: 你的帽子在我这里
Date: Thu, 03 Dec 2026 02:31:09 +0900

梅莉。

换个办法。我不问你在哪，我写你。写下来的东西，世界没法赖掉。

二十岁上下。金色短发，剪得不齐，左边比右边长一点。总穿那条紫色连衣裙，冬天也穿，说里面加了羊毛。走路先落脚跟，声音很轻，像怕吵到地板。开口之前会先低头，不是害羞，是在挑词。

帽檐上有一条丝带。

丝带是什么颜色。

我写了三遍，三遍都不一样。第一遍写白，第二遍写灰，第三遍我盯着"褪"这个字看了很久，落不下去。

就先这样发出去。如果退回来，说明连这个地址都不认了。

莲子`
    }
  ],
  onEnter: {
    title: '新邮件',
    text: '1 封未送达报告',
    sound: 'notify'
  }
};
