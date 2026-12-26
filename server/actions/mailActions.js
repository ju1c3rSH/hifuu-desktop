'use strict';

module.exports = {
  'mail.read'(ctx) {
    ctx.state.read[ctx.payload.id] = true;
    return {};
  },

  'mail.send'(ctx) {
    const n = ctx.state.sentMails.length + 1;
    const to = String(ctx.payload.to || '').trim() || 'merry@hifuu.example';
    const subject = String(ctx.payload.subject || '').trim() || '(无主题)';
    const body = String(ctx.payload.body || '').slice(0, 4000);
    const shouldBounce = /merry|hifuu\.example/i.test(to);

    // 无论收件人是谁，均写入已发送备份，使「已发送邮件」文件夹可用
    ctx.state.sentMails.unshift({
      id: 'sent_out_' + n,
      day: ctx.state.day,
      kind: 'sent',
      from: 'usami@kyoto-u.example',
      to,
      subject,
      date: ctx.state.clock,
      body,
      read: true
    });

    if (!shouldBounce) {
      return { result: { bounced: false, delivered: true } };
    }

    const reasons = [
      '550 5.1.1 <merry@hifuu.example>: Recipient address rejected: User unknown',
      '550 5.1.1 <merry@hifuu.example>: Recipient address rejected: unknown user',
      '550 5.1.1 <merry@hifuu.example>: DNS Error: 8 DNS type \'mx\' lookup of hifuu.example responded with code NXDOMAIN'
    ];
    ctx.state.sentMails.unshift({
      id: 'sent' + n,
      day: ctx.state.day,
      kind: 'bounce',
      from: 'Mail Delivery Subsystem <MAILER-DAEMON@hifuu.example>',
      to: 'usami@kyoto-u.example',
      subject: '未送达: ' + subject,
      date: ctx.state.clock,
      body: 'This is the mail system at host hifuu.example.\n\n' +
        'I\'m sorry to have to inform you that your message could not\nbe delivered to one or more recipients.\n\n' +
        `<${to}>: host mx.hifuu.example said:\n    ` +
        reasons[Math.min(n - 1, 2)] + '\n\n--- Below this line is a copy of the message.\n\n' +
        'From: usami@kyoto-u.example\nTo: ' + to + '\nSubject: ' + subject +
        '\nDate: ' + ctx.state.clock + '\n\n' + body
    });
    return { result: { bounced: true, delivered: false } };
  }
};
