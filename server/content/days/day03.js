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
`一间没见过的屋子。墙皮发白，窗帘是浅灰色的，左边那一幅短了一寸。

吸顶灯是化验室那种冷白光，照得四壁没有阴影。桌上放着一盏台灯、一只单人份的玻璃杯，还有一支削得很短的铅笔。

客厅那只钟走得极慢。窗外是京都，可大楼与天空死死贴在一起，连一条多余的缝也没有。

（醒来时这一段已经在文件里了。不是我打的。）`
      }
    },
    {
      id: 'd03_note',
      path: 'C:/我的文档/秘封俱乐部/高雄/现场速记.txt',
      name: '现场速记.txt',
      kind: 'text',
      icon: 'text',
      day: 3,
      size: 742,
      mtime: '2026/12/03 22:10',
      content: {
        text:
`2026/12/03  22:10

昨天夜里又重返过一次高雄山腰。

废神社主屋塌掉的地板下面，那三十多级石阶还在。下去之后，手电扫过东壁——一整面平整的岩石，风化纹路自然，没有裂痕，没有光，没有门。

只有石室正中央那块石碑还在。我用手电照了碑面三分钟，上面那行字一个笔画都没变：

「入此门者，请先确认自己仍在被谁梦见。」

手机在地上捡回来的，照片都在。石壁本身，已经量不出第二次了。`
      }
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
  },
  ambience: 'rain',
  morningNote: '桌面上多了一个没见过的 txt，时间戳 04:12。我发誓昨晚关机前没有它。',
  interlude: {
    stamp: '03:04',
    lines: ['你醒着，等那个文件自己出现。', '它没有出现。直到你睡着。']
  }
};
