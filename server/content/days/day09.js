// 第 9 天：2026/12/09
module.exports = {
  day: 9,
  date: '2026/12/09',
  weekday: '水',
  files: [
    {
      id: 'd09_icon',
      path: 'C:/我的文档/秘封俱乐部/图标/merry.png',
      name: 'merry.png',
      kind: 'image',
      icon: 'photo',
      day: 9,
      size: 24_118,
      mtime: '2026/12/09 03:00',
      inTrash: true,
      trashFrom: 'C:/我的文档/秘封俱乐部/图标',
      content: {
        kind: 'object',
        object: 'avatar',
        seed: 9001
      }
    },
    {
      id: 'd09_room3',
      path: 'C:/我的文档/秘封俱乐部/部室_03.jpg',
      name: '部室_03.jpg',
      kind: 'image',
      icon: 'photo',
      day: 9,
      size: 1_940_552,
      mtime: '2026/12/09 03:00',
      inTrash: true,
      trashFrom: 'C:/我的文档/秘封俱乐部',
      content: {
        kind: 'room',
        photo: 'gen/room_window.jpg',
        variant: 'corner',
        seed: 9002,
        caption: '2026/11/18 16:06'
      }
    },
    {
      id: 'd09_join',
      path: 'C:/我的文档/秘封俱乐部/入部届.txt',
      name: '入部届.txt',
      kind: 'text',
      icon: 'text',
      day: 9,
      size: 1_206,
      mtime: '2026/12/09 03:00',
      inTrash: true,
      trashFrom: 'C:/我的文档/秘封俱乐部',
      content: {
        text:
`京都大学 文化系サークル連合
部室使用・団体登録申請書

提出日：2025 年 4 月 10 日
団体名：秘封倶楽部
代表者：宇佐見 蓮子
構成員数：2
部室：北部構内 文化系館 3 階 305
活動内容：文献購読、野外観測
連絡先：なし（掲示板にて連絡）

構成員
1. 宇佐見 蓮子（理学部 超統一物理学 2 回生）
2. ＿＿＿＿（相対性精神学 2 回生）

備考：連絡先の記入は必須ではありません。本団体は連絡先を置かない方針です。

（受付印：2025.04.10  文化系サークル連合 事務局）`
      }
    }
  ],
  mails: [
    {
      id: 'm05',
      day: 9,
      kind: 'in',
      from: 'noreply@kyoto-u.example',
      to: 'usami@kyoto-u.example',
      subject: '学生名簿 定期点検のお知らせ',
      date: '2026/12/09 09:02',
      body:
`宇佐見 蓮子 様

京都大学 教務部 学籍掛です。

学生名簿の定期点検を実施した結果、貴殿の学籍記録に不一致が検出されましたので、お知らせします。

不一致の項目：所属学部・専攻の記録、および在籍期間の起算日
検出日：2026 年 12 月 9 日
記録番号：KU-GK-2026-1209-0417

つきましては、2026 年 12 月 14 日までに、学生証および本人確認書類を持参のうえ、教務部窓口までお越しください。本人確認が完了しない場合、諸手続きを受理することができません。

なお、本件の内容については窓口にてご説明します。メールおよび電話でのお問い合わせには回答いたしかねます。

京都大学 教務部 学籍掛
（本メールは送信専用です。返信は届きません。）`
    }
  ],
  onEnter: {
    title: '系统',
    text: '回收站中有 3 个来源不明的项目',
    sound: null
  },
  ambience: 'rain',
  morningNote: '回收站里莫名其妙多了三个文件，我绝对没删过。还有通信录……你自己点开看吧。',
  interlude: {
    stamp: '02:52',
    lines: ['通信录少了一行。', '你往下滚了三次，确认不是滚动条的问题。']
  }
};
