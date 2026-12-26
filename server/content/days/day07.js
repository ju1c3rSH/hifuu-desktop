// 第 7 天：2026/12/07
module.exports = {
  day: 7,
  date: '2026/12/07',
  weekday: '月',
  files: [
    {
      id: 'd07_note',
      path: '桌面/命令行.txt',
      name: '命令行.txt',
      kind: 'text',
      icon: 'note',
      day: 7,
      size: 2_118,
      mtime: '2026/12/07 02:56',
      content: {
        text:
`2026/12/07  02:56

在命令行里打。打出来的东西不会骗人。

C:\\>ipconfig

Windows IP Configuration

        Connection-specific DNS Suffix  . : kyoto-u.example
        IP Address. . . . . . . . . . . . : 10.0.3.17
        Default Gateway . . . . . . . . . : 10.0.3.1

C:\\>ping 127.0.0.1

Reply from 127.0.0.1: bytes=32 time=3.17ms TTL=128

本机回环本来应该是 <1ms。这不合理。

刚才顺手跑了一次 netstat，本机多出一个在 3170 端口监听的匿名页面——我自己的电脑上并没有开过任何本地服务。待会去命令提示符里再确认一遍端口，或者直接在浏览器打开那个本地地址看看。`
      }
    }
  ],
  mails: [
    {
      id: 'm04',
      day: 7,
      kind: 'bounce',
      from: 'Mail Delivery Subsystem <MAILER-DAEMON@hifuu.example>',
      to: 'usami@kyoto-u.example',
      subject: '未送达: 第三天',
      date: '2026/12/07 02:41',
      evidence: 'bounce',
      body:
`This is the mail system at host hifuu.example.

I'm sorry to have to inform you that your message could not
be delivered to one or more recipients.

<merry@hifuu.example>: host mx.hifuu.example said:
    DNS Error: 8 DNS type 'mx' lookup of hifuu.example
    responded with code NXDOMAIN

Reporting-MTA: dns; hifuu.example
X-Postfix-Queue-ID: 7B0E41
Arrival-Date: Mon, 07 Dec 2026 02:40:58 +0900

--- Below this line is a copy of the message.

From: usami@kyoto-u.example
To: merry@hifuu.example
Subject: 第三天
Date: Mon, 07 Dec 2026 02:39:12 +0900

……也不再问你在哪了。

我这边一切都还是原来的样子，除了没有人回话。这句话我删了四次才留下。

莲子`
    }
  ],
  onEnter: {
    title: '新邮件',
    text: '1 封未送达报告',
    sound: 'notify'
  },
  morningNote: 'ping 127.0.0.1 的延迟不对劲。详见桌面「命令行.txt」，先去命令提示符里再测一遍。',
  interlude: {
    stamp: '03:09',
    lines: ['本机上有一个页面，句子的语气和你一模一样。', '关机前，你又 ping 了一次。']
  }
};
