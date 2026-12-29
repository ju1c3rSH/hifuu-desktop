/* shellConfig.js — Shell 层（Intro 序幕 / 主菜单 / 音乐室 / 说明）集中配置 */

export const SHELL_CONFIG = {
  version: 'ver 1.20a',
  copyright: '© 2026 秘封平行世界工程 · Touhou Project Fan Work',

  intro: {
    title: '秘封Project',
    subtitle: 'PARALLEL WORLD · 03:17 RESIDUE',
    disclaimer: '本游戏纯属虚构，登场的人物、团体等均已幻想入。',
    creditPrefix: 'Presented by',
    creditName: '秘封俱乐部桌面工程',
    prayerMain: '少女祈祷中',
    prayerSub: 'Now Loading...',
    minDurationMs: 2100
  },

  whiteboxSlots: {
    introBg: {
      label: 'INTRO_BG',
      spec: '1920×1080 (16:9)',
      path: 'public/img/ui/intro_bg.png'
    },
    titleBg: {
      label: 'TITLE_BG',
      spec: '1920×1080 (16:9)',
      path: 'public/img/ui/title_bg.png'
    },
    titleChar: {
      label: 'TITLE_CHAR',
      spec: '1024×1536 PNG Alpha',
      path: 'public/img/ui/title_char.png'
    },
    titleLogo: {
      label: 'TITLE_LOGO',
      spec: '840×320 PNG Alpha',
      path: 'public/img/ui/title_logo.png'
    }
  },

  menuItems: [
    { id: 'new',      en: 'Game Start',     zh: '开始新旅程' },
    { id: 'continue', en: 'Continue',       zh: '继续进度', requiresAutoSave: true },
    { id: 'chapters', en: 'Chapter Select', zh: '章节目录' },
    { id: 'load',     en: 'Load Data',      zh: '读取存档' },
    { id: 'desktop',  en: 'Desktop Mode',   zh: '经典桌面' },
    { id: 'music',    en: 'Music Room',     zh: '音乐鉴赏' },
    { id: 'settings', en: 'Option',         zh: '游戏设置' },
    { id: 'manual',   en: 'Manual',         zh: '操作说明' },
    { id: 'intro',    en: 'Replay Intro',   zh: '重播序幕' }
  ],

  BGM_CATALOG: [
    {
      id: 'gymnopedie1',
      num: '01',
      title: 'Gymnopedie No.1',
      zh: '标题与夜行列车',
      mood: '沉静 · 初遇 03:17 前夜',
      composer: 'Kevin MacLeod · CC-BY 4.0'
    },
    {
      id: 'gymnopedie2',
      num: '02',
      title: 'Gymnopedie No.2',
      zh: '午夜切换与过场',
      mood: '克制 · 十三日之间的静默',
      composer: 'Kevin MacLeod · CC-BY 4.0'
    },
    {
      id: 'dreamer',
      num: '03',
      title: 'Dreamer',
      zh: '平行边界与残像',
      mood: '飘忽 · 梦见与被梦见者',
      composer: 'Kevin MacLeod · CC-BY 4.0'
    },
    {
      id: 'heartbreaking',
      num: '04',
      title: 'Heartbreaking',
      zh: '消失与空白之页',
      mood: '低回 · 未能送达的讯息',
      composer: 'Kevin MacLeod · CC-BY 4.0'
    },
    {
      id: 'desolation',
      num: '05',
      title: 'Peaceful Desolation',
      zh: '石室深处与破晓',
      mood: '空旷 · 莲台野地下回响',
      composer: 'Kevin MacLeod · CC-BY 4.0'
    }
  ],

  MANUAL_SECTIONS: [
    {
      title: '主菜单 · Title Menu',
      items: [
        { keys: ['↑', '↓'], desc: '切换菜单项（自动跳过未解锁项）' },
        { keys: ['Z', 'Enter'], desc: '确认选择当前项目' },
        { keys: ['X', 'Esc'], desc: '跳至末项 / 关闭已打开的面板' },
        { keys: ['鼠标'], desc: '悬停高亮、左键确认；右上角可开关白模规格标尺' }
      ]
    },
    {
      title: '剧情舞台 · VN Stage',
      items: [
        { keys: ['左键'], desc: '立即显示完整台词 / 推进至下一句' },
        { keys: ['右键'], desc: '隐藏或恢复界面（纯净观景）' },
        { keys: ['滚轮上'], desc: '打开对话记录 Backlog' },
        { keys: ['滚轮下'], desc: '推进至下一句' }
      ]
    },
    {
      title: '嵌入式桌面 · USAMI-PC',
      items: [
        { keys: ['顶部任务板'], desc: '查看当前日期线索进度，可随时一键返回剧情' },
        { keys: ['Esc'], desc: '关闭最上层弹窗、右键菜单或浮层' },
        { keys: ['快捷栏'], desc: '任务栏左下直达邮件、秘封通信、浏览器与观测日志' }
      ]
    }
  ]
};

/**
 * 构建双层描边渐变文字 HTML（供 TH18 风格菜单、少女祈祷中、默认 Logo 共用）
 */
export function renderOutlinedHtml(text, variant = 'normal', extraClass = '') {
  const safe = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const cls = `th-outlined th-outlined--${variant}${extraClass ? ' ' + extraClass : ''}`;
  return `<span class="${cls}"><span class="th-outlined-stroke" aria-hidden="true">${safe}</span><span class="th-outlined-fill">${safe}</span></span>`;
}
