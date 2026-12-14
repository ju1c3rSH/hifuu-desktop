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

C:\\>ipconfig /all

Windows IP Configuration

        Host Name . . . . . . . . . . . . : USAMI
        Physical Address. . . . . . . . . : 00-0C-29-3B-17-A2
        IP Address. . . . . . . . . . . . : 192.168.0.4
        Default Gateway . . . . . . . . . : 192.168.0.1
        DNS Servers . . . . . . . . . . . : 192.168.0.1

C:\\>ping 127.0.0.1

Reply from 127.0.0.1: bytes=32 time=3.17ms TTL=128

本机回环是 0.03ms。这不合理。

C:\\>dir C:\\WINDOWS\\Temp

 Volume in drive C has no label.
 Directory of C:\\WINDOWS\\Temp

2026/12/07  02:41    <DIR>          .
2026/12/07  02:41    <DIR>          ..
2026/12/06  23:44               284 ~DF4A2C.tmp
               1 File(s)            284 bytes

C:\\>

（又打了三次。三次都是这个数。我把窗口关掉，再打开，再打。还是一样。）`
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
  }
};
