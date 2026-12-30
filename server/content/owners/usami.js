'use strict';

/* B 侧（usami）第一人称桌面起始内容骨架，与 renko 的 days/day00..13 解耦，便于后续逐日扩充 */
module.exports = {
  owner: 'usami',
  days: [
    {
      day: 0,
      date: '2026/11/30',
      weekday: '一',
      morningNote: '理学部馆 3F 实验室终端。仅保留与观测相关的本地副本。',
      interlude: {
        stamp: '23:55',
        lines: ['关掉了实验室显示器。']
      },
      ambience: null,
      files: [
        {
          id: 'usami_memo_00',
          path: '桌面/复核备忘.txt',
          name: '复核备忘.txt',
          kind: 'text',
          icon: 'text',
          day: 0,
          size: 412,
          mtime: '2026/11/30 09:12',
          content: {
            text: 'KYODAI-PHYS-04 · 宇佐见 个人工作台\n\n1. 11/30 教务处登记表已提交，成员数：1。\n2. 储物间钥匙归还记录待核。\n3. 此桌面为 usami 第一人称视角的数据结构预留模板，后续可按 days/day00..13 相同结构继续扩充内容。\n'
          }
        }
      ],
      mails: [
        {
          id: 'um01',
          kind: 'inbox',
          day: 0,
          from: '教务处 <office@kyoto-u.example>',
          to: 'usami.lab@kyoto-u.example',
          subject: '关于文化系团体年度登记复核',
          date: '2026/11/30 09:05',
          body: '宇佐见同学：\n\n您提交的文化系活动室使用申请已收到。目前登记名册中仅有您一名成员。\n如有补交变更，请于本月底前联系教务处。\n\n京都大学教务处'
        }
      ]
    }
  ],
  sites: [
    {
      url: 'http://www.kyoto-u.ac.jp/phys-lab',
      title: '理学部馆 实验室终端索引',
      day: 0,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        body{background:#f3f5f8;color:#1e293b;font:13px/1.7 "宋体",serif;margin:0}
        .wrap{max-width:680px;margin:28px auto;padding:0 16px}
        h1{font:normal 20px/1.4 "宋体";border-bottom:1px solid #64748b;padding-bottom:6px;color:#0f172a}
        p{margin:10px 0}
      </style></head><body><div class="wrap">
        <h1>理学部馆 · KYODAI-PHYS-04</h1>
        <p>本地归档目录：待接入。</p>
      </div></body></html>`
    }
  ],
  im: {
    contacts: {
      r: { id: 'r', name: '宇佐见' },
      m: { id: 'm', name: '玛艾露贝莉' }
    },
    segments: []
  }
};
