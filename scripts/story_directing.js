'use strict';
/* story_directing.js - 全 18 章小说无损转写导演表（场景、立绘、FX、互动热点、分支选项与精准说话人归因）
 *
 * 约束：
 *   - 严格使用已有 15 个 @scene、4 个 @char、5 个 @bgm、8 个 FX_PRESET、7 张道具 PNG
 *   - 严格使用 docs/场景与立绘提示词集-v1.0.md 记录的 42 个差分立绘
 *   - 世界 A（莲左梅右）与世界 B（梅左宇右）站位镜像
 */

const SPEAKERS = [
  '旁白',     // 0
  '莲子',     // 1
  '梅莉',     // 2
  '宇佐见',   // 3
  '梅莉（B）', // 4
  '店长',     // 5
  '管理员',   // 6
  '系统',     // 7
  '教务老师', // 8
  '同僚',     // 9
  '同学',     // 10
  '店主',     // 11
  '田中前辈', // 12
  '房东',     // 13
  '僧人',     // 14
  '警员',     // 15
  '常客'      // 16
];

const CHAPTERS = [
  // ── 第 01 章：广重号 ──
  {
    id: 'ch01',
    file: '第01章-广重号.md',
    stageTitle: '第一章 · 广重号',
    world: 'A',
    init: [
      'BGM calm vol=0.34',
      'STAGE ch01 "第一章 · 广重号"',
      'SCENE train_night trans=fade time="2026/11/29 22:08" place="广重号 · 夜行列车"',
      'FX_PRESET train_night level=1',
      'CHAR maribel_a slot=right pose=turn expr=neutral motion=enter',
      'CHAR renko_a slot=left pose=notebook expr=neutral motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '又在看那个？', spk: 1 },
      { match: '地面光源，大气散射', spk: 1 },
      { match: '五十三分钟走五十三站', spk: 1 },
      { match: '莲子。', spk: 2 },
      { match: '嗯？', spk: 1 },
      { match: '我昨天晚上做了一个梦', spk: 2 },
      { match: '什么梦？', spk: 1 },
      { match: '一个没有你的世界', spk: 2 },
      { match: '没有灵异事件', spk: 1 },
      { match: '哭了？', spk: 1 },
      { match: '什么？', spk: 1 },
      { match: '在梦里，我并不觉得奇怪', spk: 2 },
      { match: '你最近睡得太少了', spk: 1 },
      { match: '第三卷。', spk: 2 },
      { match: '我不是说过，那本书上的东西', spk: 1 },
      { match: '它不是那种', spk: 2 },
      { match: '周一前两节正好没课', spk: 2 },
      { match: '只看半小时', spk: 1 },
      { match: '二十二点十一分', spk: 1 },
      { match: '嗯。', spk: 1, afterAnchor: '莲子。”梅莉又叫她' },
      { match: '如果那个梦是真的呢？', spk: 2 },
      { match: '那我就去把你找回来', spk: 1 },
      { match: '……嗯。', spk: 2 },
      { match: '又怎么——', spk: 1 },
      { match: '什么交界？', spk: 1 }
    ],
    cues: [
      {
        before: '地面光源，大气散射',
        lines: ['CHAR renko_a pose=talk expr=serious']
      },
      {
        before: '我知道。”梅莉说',
        lines: ['CHAR maribel_a pose=turn expr=soft motion=nod']
      },
      {
        after: '五十三分钟走五十三站',
        lines: [
          'CHAR maribel_a pose=idle expr=smile',
          'JUMP ch01_explore_hub',
          '@ch01_explore_hub:',
          'HOTSPOT hs_window x=74 y=34 w=14 h=18 label="起雾的车窗" -> ch01_hs_window once=1',
          'HOTSPOT hs_note   x=22 y=56 w=14 h=14 label="摊开的草稿本" -> ch01_hs_note once=1',
          'HOTSPOT hs_hat    x=58 y=60 w=14 h=14 label="白色荷叶帽" -> ch01_hs_hat once=1',
          'EXPLORE "点击车厢里的光点观察细节，或直接合上草稿本继续阅读。" exitLabel="ch01_after_explore" exitText="合上草稿本 · 继续对话"',
          '@ch01_hs_window:',
          'SHOW_PROP prop_ticket_boat img="img/vn/props/prop_ticket_boat.png" title="折成小船的时刻表" caption="保永堂版《东海道五十三次》折页，终点是三条大桥。" pos=center',
          'TEXT 2 "折页角落还贴着那张「广重三十六号」的小时刻表呢。"',
          'TEXT 1 "五十三站跑五十三分钟，广重知道大概要气得把画笔折了。"',
          'ADD bond 4',
          'HIDE_PROP',
          'JUMP ch01_explore_hub',
          '@ch01_hs_note:',
          'SHOW_PROP prop_manuscript_317 img="img/vn/props/prop_manuscript_317.png" title="页边被圈掉的数字" caption="超统一场论草稿，反复消不掉的常数 3.17。" pos=center',
          'TEXT 2 "莲子，这个数你今晚已经划掉第三次了。"',
          'TEXT 1 "逻辑上是模型漏了约束。等明天回京都，我再把第三步重新推一遍。"',
          'SET_FLAG saw_train_317',
          'ADD resolve 5',
          'HIDE_PROP',
          'JUMP ch01_explore_hub',
          '@ch01_hs_hat:',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="白色宽檐荷叶帽" caption="褪色的灰紫丝带沾着白天东京那场小雨的潮气。" pos=center',
          'TEXT 2 "去年冬天你帮我系的结。要是松了，还帮我重系吗？"',
          'TEXT 1 "别乱拽就不会松。……真松了，给我就是了。"',
          'SET_FLAG tied_ribbon_promise',
          'ADD bond 5',
          'HIDE_PROP',
          'JUMP ch01_explore_hub',
          '@ch01_after_explore:'
        ]
      },
      {
        before: '我昨天晚上做了一个梦',
        lines: ['CHAR maribel_a pose=idle expr=sad motion=lean', 'CHAR renko_a pose=notebook expr=neutral']
      },
      {
        before: '只看半小时',
        lines: ['CHAR renko_a pose=talk expr=serious']
      },
      {
        before: '二十二点十一分',
        lines: ['CHAR renko_a pose=talk expr=neutral']
      },
      {
        after: '如果那个梦是真的呢？',
        lines: [
          'CHOICE_START prompt="你要怎么回答她？"',
          '  OPT "「那我就去把你找回来。你看见的东西，我都信。」" -> ch01_opt_promise tag="羁绊 +"',
          '  OPT "「先把书合上睡一会儿。真有误差，我也会把你拽回来。」" -> ch01_opt_scold tag="克制"',
          '  OPT "什么也不说，伸手把她凉透的指尖握住。" -> ch01_opt_hand tag="温度 +"',
          'CHOICE_END',
          '@ch01_opt_promise:',
          'ADD bond 10',
          'ADD resolve 8',
          'SET_FLAG promised_return',
          'CHAR renko_a pose=talk expr=resolve motion=nod',
          'JUMP ch01_after_choice',
          '@ch01_opt_scold:',
          'ADD resolve 7',
          'ADD bond 4',
          'SET_FLAG scolded_softly',
          'CHAR renko_a pose=notebook expr=worry',
          'TEXT 1 "先把《燕石博物志》塞回包里。睡不够的人，梦没有采样价值。"',
          'TEXT 2 "嘴硬。明明真丢了还是会来找我嘛。"',
          'JUMP ch01_after_choice',
          '@ch01_opt_hand:',
          'ADD bond 12',
          'SET_FLAG held_hand_train',
          'CHAR renko_a pose=reach expr=soft motion=lean',
          'TEXT 0 "莲子伸手把梅莉凉透的指尖握住，梅莉整个人轻颤了一下。"',
          'JUMP ch01_after_choice',
          '@ch01_after_choice:'
        ]
      },
      {
        before: '列车钻进了隧道。',
        lines: ['SFX tick', 'CHAR maribel_a pose=idle expr=surprised', 'CHAR renko_a pose=talk expr=surprised']
      }
    ]
  },

  // ── 第 02 章：高雄的脉动 ──
  {
    id: 'ch02',
    file: '第02章-高雄的脉动.md',
    stageTitle: '第二章 · 高雄的脉动',
    world: 'A',
    init: [
      'BGM cold vol=0.3',
      'STAGE ch02 "第二章 · 高雄的脉动"',
      'SCENE takao_shrine trans=iris time="2026/11/30 10:15" place="高雄山麓 · 参道浓雾"',
      'FX_PRESET takao_cave level=1',
      'CHAR renko_a slot=left pose=notebook expr=worry motion=enter',
      'CHAR maribel_a slot=right pose=idle expr=neutral motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '我不喜欢这条记载', spk: 1 },
      { match: '可它上次说的', spk: 2 },
      { match: '那口井后来被鉴定', spk: 1 },
      { match: '但井底确实刻着星星', spk: 2 },
      { match: '刻星星不能证明什么', spk: 1 },
      { match: '那如果它是真的呢', spk: 2 },
      { match: '那也不影响我们回家', spk: 1 },
      { match: '影响。', spk: 2 },
      { match: '莲子。”梅莉停下脚步', spk: 2 },
      { match: '嗯？', spk: 1 },
      { match: '你不觉得……太安静了吗', spk: 2 },
      { match: '海拔三百米上下', spk: 1 },
      { match: '不是那种安静', spk: 2 },
      { match: '我下去。', spk: 1 },
      { match: '我跟你一起', spk: 2 },
      { match: '不。你留在上面', spk: 1 },
      { match: '如果出问题，你更需要我', spk: 2 },
      { match: '……什么意思？', spk: 1 },
      { match: '我不知道。”梅莉盯着', spk: 2 },
      { match: '那是在？', spk: 1 },
      { match: '在提醒我们', spk: 2 },
      { match: '莲子。”她的声音有些发颤', spk: 2 },
      { match: '别碰。', spk: 1 },
      { match: '因为它不在', spk: 2 },
      { match: '什么意思？', spk: 1 },
      { match: '我的意思是', spk: 2 },
      { match: '梅莉。”莲子的声音压得很低', spk: 1 },
      { match: '它在叫我', spk: 2 },
      { match: '什么？', spk: 1 },
      { match: '‘脉动’这个词不对', spk: 2 },
      { match: '梅莉！”', spk: 1 },
      { match: '梅莉。', spk: 1 },
      { match: '……我一定会找到你', spk: 1 }
    ],
    cues: [
      {
        before: '废神社比想象中还要破败。',
        lines: [
          'SCENE takao_shrine trans=fade time="2026/11/30 10:37" place="高雄废神社 · 石缝与地下石室"',
          'CHAR renko_a slot=left pose=talk expr=serious',
          'CHAR maribel_a slot=right pose=idle expr=surprised'
        ]
      },
      {
        before: '别碰。',
        lines: [
          'SFX pulse',
          'FX_TRIGGER pulse-ring x=0.5 y=0.46 color="#f0e2c4" duration=1200 level=0.85',
          'FX shake level=0.6',
          'CHAR renko_a pose=talk expr=serious'
        ]
      },
      {
        before: '莲子刚迈出半步',
        lines: [
          'CHAR maribel_a pose=reach expr=flustered motion=tremble',
          'CHOICE_START prompt="石室的缝隙骤然张开了。"',
          '  OPT "扑过去，用全部力气攥住她的手腕" -> ch02_opt_wrist tag="羁绊 +"',
          '  OPT "拽住那顶被气流掀起的白色荷叶帽" -> ch02_opt_hat tag="锚点"',
          '  OPT "扯开嗓子喊她的全名" -> ch02_opt_name tag="执念 +"',
          'CHOICE_END',
          '@ch02_opt_wrist:',
          'ADD bond 8',
          'SET_FLAG grabbed_wrist',
          'CHAR renko_a pose=reach expr=cry motion=step',
          'JUMP ch02_after_choice',
          '@ch02_opt_hat:',
          'ADD resolve 8',
          'SET_FLAG grabbed_hat_first',
          'CHAR renko_a pose=reach expr=resolve motion=step',
          'JUMP ch02_after_choice',
          '@ch02_opt_name:',
          'ADD bond 6',
          'ADD resolve 6',
          'SET_FLAG called_fullname',
          'CHAR renko_a pose=reach expr=cry motion=step',
          'TEXT 1 "玛艾露贝莉——！"',
          'JUMP ch02_after_choice',
          '@ch02_after_choice:'
        ]
      },
      {
        before: '梅莉的手从她的指尖滑了出去。',
        lines: ['SFX glitch', 'FX flash level=1', 'CHAR_HIDE all motion=fade']
      },
      {
        before: '莲子是在绝对的寂静中醒来的。',
        lines: [
          'CHAR renko_a slot=left pose=idle expr=hollow motion=enter',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="遗落的白色荷叶帽" caption="帽檐内侧绣着一颗小小的星星。" pos=center'
        ]
      },
      {
        after: '她把帽子贴在脸上。',
        lines: ['HIDE_PROP']
      }
    ]
  },

  // ── 第 03 章：不存在的莲子 ──
  {
    id: 'ch03',
    file: '第03章-不存在的莲子.md',
    stageTitle: '第三章 · 不存在的莲子',
    world: 'B',
    init: [
      'BGM ache vol=0.3',
      'STAGE ch03 "第三章 · 不存在的莲子"',
      'SCENE merry_room_b trans=split-world time="2026/11/30 07:12" place="镜之京都 · 陌生的房间"',
      'FX_PRESET world_b_cold level=1',
      'CHAR maribel_a slot=left pose=idle expr=hollow motion=enter'
    ],
    defaultSpeakers: { primary: 2, secondary: 3 },
    speakerOverrides: [
      { match: '您拨打的号码是空号', spk: 7 },
      { match: '……莲子？”', spk: 2 },
      { match: '原来不是梦', spk: 2 },
      { match: '莲子，是我，梅莉', spk: 2 },
      { match: '……我们认识吗？', spk: 3 }
    ],
    cues: [
      {
        before: '窗外是京都。',
        lines: ['SCENE kyoto_street_b trans=fade time="2026/11/30 08:15" place="京都冬日街头 · 鸭川畔"']
      },
      {
        before: '京都大学比梅莉记忆中要安静。',
        lines: ['SCENE clubroom_b trans=fade time="2026/11/30 09:20" place="文化系馆三楼 · 储物间"']
      },
      {
        before: '她在汤川纪念馆三楼的长廊里看见了莲子。',
        lines: [
          'SCENE kyodai_corridor_b trans=fade time="2026/11/30 09:42" place="京大理学部馆 · 长廊"',
          'CHAR maribel_a slot=left pose=reach expr=surprised motion=enter',
          'CHAR renko_b slot=right pose=hold expr=cold motion=enter'
        ]
      }
    ]
  },

  // ── 第 04 章：冷漠的物理学者 ──
  {
    id: 'ch04',
    file: '第04章-冷漠的物理学者.md',
    stageTitle: '第四章 · 冷漠的物理学者',
    world: 'B',
    init: [
      'BGM cold vol=0.28',
      'STAGE ch04 "第四章 · 冷漠的物理学者"',
      'SCENE kyodai_corridor_b trans=fade time="2026/11/30 09:46" place="京大理学部馆 · 长廊"',
      'FX_PRESET world_b_cold level=0.85',
      'CHAR maribel_a slot=left pose=idle expr=sad motion=enter',
      'CHAR renko_b slot=right pose=hold expr=cold'
    ],
    defaultSpeakers: { primary: 2, secondary: 8 },
    speakerOverrides: [
      { match: '如果有学分或者名册上的问题', spk: 3 },
      { match: '玛艾露贝莉·赫恩。”老师念', spk: 8 },
      { match: '这个备注是——', spk: 2 },
      { match: '入学第二年登记的', spk: 8 },
      { match: '找教室？今天周一', spk: 6 },
      { match: '请问，”梅莉指着那扇门', spk: 2 },
      { match: '储物间啊。堆了四五年了', spk: 6 },
      { match: '您记得……秘封俱乐部吗', spk: 2 },
      { match: '什么俱乐部？', spk: 6 },
      { match: '秘封。秘密的秘', spk: 2 },
      { match: '同学，”他很客气地说', spk: 6 },
      { match: '燕石博物志？”一乘寺那家店', spk: 11 },
      { match: '不是。”', spk: 2 },
      { match: '那没有了。”老板摆摆手', spk: 11 },
      { match: '——然后？', spk: 3 },
      { match: '莲子。”她对着空无一人', spk: 2 },
      { match: '不要放弃。”她又说了一句', spk: 2 },
      { match: '我要让你看见我', spk: 2 }
    ],
    cues: [
      {
        before: '教务处在二楼。',
        lines: ['CHAR_HIDE right motion=fade']
      },
      {
        before: '部室在文化系馆的三楼。',
        lines: ['SCENE clubroom_b trans=fade time="2026/11/30 13:15" place="文化系馆三楼 · 储物间"']
      },
      {
        before: '下午她去了旧书店。',
        lines: ['SCENE kyoto_street_b trans=fade time="2026/11/30 15:10" place="一乘寺旧书店 · 鸭川畔"']
      },
      {
        before: '汤川纪念馆的灯还亮着。',
        lines: [
          'SCENE lab_b trans=fade time="2026/11/30 18:40" place="汤川纪念馆 · 物理实验室"',
          'CHAR renko_b slot=right pose=notebook expr=cold motion=enter',
          'CHAR maribel_a slot=left pose=idle expr=worry motion=enter'
        ]
      },
      {
        before: '她刚要起身，忽然看见汤川纪念馆的顶楼又亮起了一层灯。',
        lines: ['CHAR renko_b pose=turn expr=hollow']
      },
      {
        after: '我要让你看见我。',
        lines: [
          'CHOICE_START prompt="走下楼梯前，她在心里记住什么？"',
          '  OPT "白板右下角那个被红笔圈住的 3.17" -> ch04_opt_317 tag="镜侧信赖 +"',
          '  OPT "对着空椅子问「然后」时的两秒停顿" -> ch04_opt_chair tag="羁绊 +"',
          '  OPT "对着楼梯间轻声再说一遍：我要让你看见我" -> ch04_opt_vow tag="决意 +"',
          'CHOICE_END',
          '@ch04_opt_317:',
          'ADD b_trust 10',
          'SET_FLAG hinted_b_317',
          'JUMP ch04_after_choice',
          '@ch04_opt_chair:',
          'ADD bond 6',
          'ADD b_trust 6',
          'JUMP ch04_after_choice',
          '@ch04_opt_vow:',
          'ADD resolve 8',
          'JUMP ch04_after_choice',
          '@ch04_after_choice:'
        ]
      }
    ]
  },

  // ── 第 05 章：四百页 ──
  {
    id: 'ch05',
    file: '第05章-四百页.md',
    stageTitle: '第五章 · 四百页',
    world: 'B',
    init: [
      'BGM ache vol=0.28',
      'STAGE ch05 "第五章 · 四百页"',
      'SCENE merry_room_b trans=fade time="2026/12/01 22:15" place="梅莉的独居公寓"',
      'FX clear',
      'FX erasure level=0.45',
      'CHAR_HIDE all motion=fade',
      'CHAR maribel_a slot=right pose=idle expr=sad motion=enter'
    ],
    defaultSpeakers: { primary: 4, secondary: 2 },
    speakerOverrides: [
      { match: '……今天连灯开着，也没散掉吗', spk: 4 }
    ],
    cues: [
      {
        before: '抽屉里没有药',
        lines: [
          'JUMP ch05_room_explore',
          '@ch05_room_explore:',
          'HOTSPOT hs_med    x=28 y=54 w=14 h=15 label="床头柜的药瓶" -> ch05_hs_med once=1',
          'HOTSPOT hs_sketch x=58 y=50 w=16 h=16 label="床底的素描本" -> ch05_hs_sketch once=1',
          'EXPLORE "查看这间屋子里的物证，至少查看一项后再继续。" exitLabel="ch05_after_explore" exitText="蹲下去 · 拉开床底抽屉" minVisited=1',
          '@ch05_hs_med:',
          'SHOW_PROP prop_medicine_bottle img="img/vn/props/prop_medicine_bottle.png" title="精神科处方药瓶" caption="标签朝着墙壁：解离性界线妄想。睡前一粒。" pos=center',
          'TEXT 0 "标签翘起了一角，贴在塑料瓶身上朝着墙壁。"',
          'SET_FLAG saw_med_bottle',
          'HIDE_PROP',
          'JUMP ch05_room_explore',
          '@ch05_hs_sketch:',
          'SHOW_PROP prop_sketchbook img="img/vn/props/prop_sketchbook.png" title="四百页素描本" caption="从第一页到第四百页，全是同一个金色短发的背影。" pos=center',
          'TEXT 0 "牛皮纸封面四角磨圆了，摊开比两个手掌还大。"',
          'SET_FLAG saw_sketchbook',
          'ADD resolve 8',
          'HIDE_PROP',
          'JUMP ch05_room_explore',
          '@ch05_after_explore:'
        ]
      },
      {
        before: '门外忽然有了脚步声。',
        lines: [
          'SFX tick',
          'CHAR maribel_b slot=left pose=sketch expr=hollow alpha=0.68 motion=enter',
          'CHAR maribel_a slot=right pose=idle expr=surprised'
        ]
      },
      {
        before: '她伸手把灯关了。',
        lines: ['CHAR maribel_b pose=sketch expr=soft alpha=0.60']
      }
    ]
  },

  // ── 第 06 章：抽屉里的荷叶帽 ──
  {
    id: 'ch06',
    file: '第06章-抽屉里的荷叶帽.md',
    stageTitle: '第六章 · 抽屉里的荷叶帽',
    world: 'A',
    init: [
      'BGM tender vol=0.3',
      'STAGE ch06 "第六章 · 抽屉里的荷叶帽"',
      'SCENE renko_room_a trans=split-world time="2026/12/02 06:40" place="莲子公寓 · 书桌抽屉"',
      'FX_PRESET clubroom_sunset level=0.75',
      'CHAR_HIDE right motion=fade',
      'CHAR renko_a slot=left pose=notebook expr=worry motion=enter',
      'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="抽屉第三格的荷叶帽" caption="内衬左侧绣着五角小星，接缝处压着干涸血点。" pos=center'
    ],
    defaultSpeakers: { primary: 1, secondary: 7 },
    speakerOverrides: [
      { match: '您拨打的号码是空号', spk: 7 },
      { match: '二十三点——', spk: 1 }
    ],
    cues: [
      {
        before: '她坐在床沿上',
        lines: ['HIDE_PROP']
      },
      {
        before: '二十三点——',
        lines: [
          'SFX glitch',
          'FX_TRIGGER glitch level=0.65 duration=280',
          'CHAR renko_a pose=idle expr=hollow motion=tremble'
        ]
      },
      {
        before: '两点半，她爬起来',
        lines: [
          'SHOW_PROP prop_red_note img="img/vn/props/prop_red_note.png" title="第一张红笔便签" caption="她存在。贴在公寓墙上，四个角一一压平。" pos=center',
          'CHAR renko_a pose=notebook expr=resolve'
        ]
      },
      {
        after: '中间空着的地方，还够贴很多张。',
        lines: [
          'HIDE_PROP',
          'CHOICE_START prompt="要打开旧电脑核查退信与录音吗？"',
          '  OPT "打开 2003 年的旧电脑，查邮件、通信与刻痕" -> ch06_desktop tag="切入 XP 桌面"',
          '  OPT "先合上记录本，切回镜之京都另一侧" -> ch06_skip_desktop tag="直接继续"',
          'CHOICE_END',
          '@ch06_desktop:',
          'DESKTOP day=5 goal="在电脑中查看退信、秘封通信与刻痕照（完成后点右下角回到场景）。" open="mail" returnLabel="ch06_after_desktop"',
          '@ch06_after_desktop:',
          'SCENE renko_room_a trans=crt-out time="2026/12/02 02:55" place="莲子公寓 · 深夜书桌"',
          'FX_PRESET clubroom_sunset level=0.72',
          'CHAR renko_a slot=left pose=notebook expr=resolve motion=enter',
          'IF_FLAG ev_bounce ch06_ev_bounce',
          'JUMP ch06_ev_check2',
          '@ch06_ev_bounce:',
          'ADD resolve 6',
          'TEXT 1 "三封退信的理由一级比一级冷——从「地址不存在」到「该域不存在」。"',
          'JUMP ch06_ev_check2',
          '@ch06_ev_check2:',
          'IF_FLAG ev_curve ch06_ev_curve',
          'JUMP ch06_skip_desktop',
          '@ch06_ev_curve:',
          'ADD resolve 8',
          'TEXT 1 "刻痕间距拍下了上一周期的弧线，正好能接着往下算。"',
          '@ch06_skip_desktop:'
        ]
      }
    ]
  },

  // ── 第 07 章：异常常数 ──
  {
    id: 'ch07',
    file: '第07章-异常常数.md',
    stageTitle: '第七章 · 异常常数',
    world: 'B',
    init: [
      'BGM cold vol=0.3',
      'STAGE ch07 "第七章 · 异常常数"',
      'SCENE lab_b trans=split-world time="2026/12/02 22:46" place="汤川纪念馆 · 物理实验室"',
      'FX clear',
      'CHAR_HIDE left motion=fade',
      'CHAR renko_b slot=right pose=notebook expr=cold motion=enter'
    ],
    defaultSpeakers: { primary: 3, secondary: 2 },
    speakerOverrides: [
      { match: '宇佐见，我先走了', spk: 9 },
      { match: '辛苦。', spk: 3 },
      { match: '实验室夜间不对外开放', spk: 3 },
      { match: '还是那个数吗', spk: 2 },
      { match: '你怎么知道我在算什么', spk: 3 },
      { match: '我不知道。”门外的人说', spk: 2 },
      { match: '如果你是来问学籍的事', spk: 3 },
      { match: '我不是来问学籍', spk: 2 },
      { match: '那么请你说明来意', spk: 3 },
      { match: '你算不掉', spk: 2 },
      { match: '这个判断需要证据', spk: 3 },
      { match: '我知道。”', spk: 2, afterAnchor: '这个判断需要证据' },
      { match: '你有数据？', spk: 3 },
      { match: '有观测记录？', spk: 3 },
      { match: '有可重复的实验？', spk: 3 },
      { match: '这个世界，”她又说', spk: 2 },
      { match: '你刚才说，你看见过', spk: 3 },
      { match: '线。”', spk: 2 },
      { match: '什么线？', spk: 3 },
      { match: '把东西和东西分开的线', spk: 2 },
      { match: '我理解不了', spk: 3 },
      { match: '我知道。”', spk: 2, afterAnchor: '我理解不了' },
      { match: '暂时理解不了', spk: 3 },
      { match: '嗯。”', spk: 2 },
      { match: '所以我没有办法继续这个对话', spk: 3 },
      { match: '即使记录仪出现未知的成像盲区', spk: 3 },
      { match: '……你算到卡住的时候', spk: 2 },
      { match: '还有，”对方说', spk: 2 },
      { match: '那……”她抬起眼', spk: 2 },
      { match: '‘我’不是物理量', spk: 3 },
      { match: '我不懂那些公式', spk: 2 },
      { match: '你叫什么？', spk: 3 },
      { match: '玛艾露贝莉·赫恩', spk: 2 },
      { match: '赫恩小姐', spk: 3 },
      { match: '我知道。”', spk: 2, afterAnchor: '赫恩小姐' },
      { match: '我也不能帮你', spk: 3 },
      { match: '我知道。”', spk: 2, afterAnchor: '我也不能帮你' },
      { match: '你可以记下来', spk: 2 },
      { match: '记什么？', spk: 3 },
      { match: '你看见的事', spk: 2 },
      { match: '没有结论的观察没有意义', spk: 3 },
      { match: '那就先别写结论', spk: 2 },
      { match: '别扔。”她说', spk: 2 },
      { match: '你为什么认为我会扔掉它', spk: 3 }
    ],
    cues: [
      {
        before: '抽屉最底层是一份手稿。',
        lines: [
          'SHOW_PROP prop_manuscript_317 img="img/vn/props/prop_manuscript_317.png" title="未发表手稿" caption="《论非闭合边界项作为物理常数的可能性》——无法消除的 3.17。" pos=center'
        ]
      },
      {
        before: '走廊里有人停下了脚步。',
        lines: [
          'HIDE_PROP',
          'SFX tick',
          'CHAR maribel_a slot=left pose=idle expr=serious motion=enter',
          'CHAR renko_b slot=right pose=hold expr=cold'
        ]
      },
      {
        after: '即使记录仪出现未知的成像盲区',
        lines: [
          'CHOICE_START prompt="隔着那道玻璃门，你怎么让她真正停下来？"',
          '  OPT "「可你把它去掉了，它又自己回来，对不对？」" -> ch07_opt_emp tag="镜侧信赖 +"',
          '  OPT "「你对着空椅子说『然后』的时候，是在等谁？」" -> ch07_opt_chair tag="羁绊 +"',
          '  OPT "「既然照片里没有我，就先记进你的观察日记里吧。」" -> ch07_opt_cam tag="决意 +"',
          'CHOICE_END',
          '@ch07_opt_emp:',
          'ADD b_trust 18',
          'ADD resolve 6',
          'SET_FLAG b_opened_heart',
          'CHAR renko_b pose=turn expr=surprised motion=tremble',
          'JUMP ch07_after_choice',
          '@ch07_opt_chair:',
          'ADD b_trust 16',
          'ADD bond 6',
          'SET_FLAG b_opened_heart',
          'CHAR renko_b pose=turn expr=surprised motion=tremble',
          'JUMP ch07_after_choice',
          '@ch07_opt_cam:',
          'ADD resolve 12',
          'CHAR renko_b pose=notebook expr=cold',
          'JUMP ch07_after_choice',
          '@ch07_after_choice:'
        ]
      },
      {
        before: '她回到座位上，重新点亮屏幕。',
        lines: ['CHAR_HIDE left motion=fade', 'CHAR renko_b pose=notebook expr=cold']
      }
    ]
  },

  // ── 第 08 章：13→3.17 ──
  {
    id: 'ch08',
    file: '第08章-13→3.17.md',
    stageTitle: '第八章 · 13→3.17',
    world: 'A',
    init: [
      'BGM tender vol=0.28',
      'STAGE ch08 "第八章 · 13→3.17"',
      'SCENE clubroom_a trans=split-world time="2026/12/04 02:43" place="秘封俱乐部 · 部室"',
      'FX_PRESET clubroom_sunset level=0.65',
      'CHAR_HIDE right motion=fade',
      'CHAR renko_a slot=left pose=talk expr=serious motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 0 },
    speakerOverrides: [
      { match: '六点二十一分', spk: 1 },
      { match: '梅莉，你告诉我。你想回来吗', spk: 1 }
    ],
    cues: [
      {
        before: '写完最后一行，她把这一页从本子上撕下来。',
        lines: [
          'SCENE renko_room_a trans=fade time="2026/12/04 06:15" place="莲子公寓 · 便签墙"',
          'CHAR renko_a slot=left pose=idle expr=worry'
        ]
      },
      {
        before: '她重新坐回桌前',
        lines: ['CHAR renko_a pose=idle expr=sad']
      }
    ]
  },

  // ── 第 09 章：消失 ──
  {
    id: 'ch09',
    file: '第09章-消失.md',
    stageTitle: '第九章 · 消失',
    world: 'B',
    init: [
      'BGM cold vol=0.3',
      'STAGE ch09 "第九章 · 消失"',
      'SCENE konbini_b trans=split-world time="2026/12/04 04:12" place="京都深夜便利店"',
      'FX_PRESET konbini_erasure level=1',
      'CHAR_HIDE right motion=fade',
      'CHAR maribel_b slot=left pose=coat expr=sad alpha=0.55 motion=enter'
    ],
    defaultSpeakers: { primary: 4, secondary: 3 },
    speakerOverrides: [
      { match: '辛苦了，黑——赫恩', spk: 12 },
      { match: '进可以。”宇佐见侧过身', spk: 3 },
      { match: '我查了京都大学学籍库', spk: 3 },
      { match: '京都市居民登记', spk: 3 },
      { match: '你从来没有出生过', spk: 3 },
      { match: '可我周一去教务处的时候', spk: 2 },
      { match: '有一个俱乐部。叫秘封俱乐部', spk: 2 },
      { match: '两个人。我，和一个叫莲子的人', spk: 2 },
      { match: '十一月二十九号晚上', spk: 2 },
      { match: '第二天，三十号早上', spk: 2 },
      { match: '我碰了墙壁上的一道裂缝', spk: 2 },
      { match: '这个世界。这个世界里没有秘封俱乐部', spk: 2 },
      { match: '我在这里走了三天', spk: 2 },
      { match: '你桌上那本手稿', spk: 2 },
      { match: '第九页还是第十页', spk: 2 },
      { match: '她也消不掉', spk: 2 },
      { match: '……什么数。', spk: 3 },
      { match: '三点一七。', spk: 2 },
      { match: '这行字，我写了两年', spk: 3 },
      { match: '她数的是十三。', spk: 2 },
      { match: '等衰减率下', spk: 3 },
      { match: '今天是十二月四号', spk: 3 },
      { match: '门锁了就敲窗户', spk: 3 }
    ],
    cues: [
      {
        before: '回到公寓要穿过两条街。',
        lines: ['SCENE merry_room_b trans=fade time="2026/12/04 05:25" place="梅莉的独居公寓"']
      },
      {
        before: '一个小时后。大学北门外',
        lines: [
          'SCENE lab_b trans=fade time="2026/12/04 06:20" place="北门外公寓 · 宇佐见住处"',
          'FX_PRESET world_b_cold level=0.8',
          'CHAR maribel_a slot=left pose=idle expr=serious motion=enter',
          'CHAR renko_b slot=right pose=hold expr=serious motion=enter'
        ]
      },
      {
        before: '然后她做了一件梅莉没有料到的事',
        lines: ['CHAR renko_b pose=turn expr=soft']
      }
    ]
  },

  // ── 第 10 章：两个世界的同一天 ──
  {
    id: 'ch10',
    file: '第10章-两个世界的同一天.md',
    stageTitle: '第十章 · 两个世界的同一天',
    world: 'A',
    init: [
      'BGM tender vol=0.28',
      'STAGE ch10 "第十章 · 两个世界的同一天"',
      'SCENE clubroom_a trans=fade time="2026/12/09 06:03" place="秘封俱乐部 · 部室"',
      'FX_PRESET clubroom_sunset level=0.7',
      'CHAR_HIDE right motion=fade',
      'CHAR renko_a slot=left pose=idle expr=worry motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 4 },
    speakerOverrides: [],
    cues: [
      {
        before: '下午，她回到公寓。',
        lines: ['SCENE renko_room_a trans=fade time="2026/12/09 15:10" place="莲子公寓 · 深夜书桌"']
      },
      {
        before: '同一天。同一时刻。',
        lines: [
          'SCENE konbini_b trans=split-world time="2026/12/09 22:00" place="京都深夜便利店"',
          'FX_PRESET konbini_erasure level=0.85',
          'CHAR_HIDE all motion=fade',
          'CHAR maribel_b slot=left pose=coat expr=sad alpha=0.52 motion=enter'
        ]
      },
      {
        before: '晚上，回到公寓，她把素描本从床底下抱出来',
        lines: [
          'SCENE merry_room_b trans=fade time="2026/12/09 23:30" place="梅莉的独居公寓"',
          'CHAR maribel_b slot=left pose=sketch expr=soft alpha=0.58',
          'SHOW_PROP prop_sketchbook img="img/vn/props/prop_sketchbook.png" title="第一个正脸" caption="四百页背影之后，晚灯下的第一张正面肖像。" pos=center'
        ]
      },
      {
        before: '同一个夜晚。两个世界。',
        lines: ['HIDE_PROP', 'SCENE renko_room_a trans=split-world time="2026/12/09 23:55" place="两个世界的同一夜"']
      }
    ]
  },

  // ── 第 11 章：看星 ──
  {
    id: 'ch11',
    file: '第11章-看星.md',
    stageTitle: '第十一章 · 看星',
    world: 'B',
    init: [
      'BGM night vol=0.3',
      'STAGE ch11 "第十一章 · 看星"',
      'SCENE rooftop_b trans=fade time="2026/12/10 01:14" place="理学部馆 · 天台星空"',
      'FX_PRESET rooftop_geminids level=1',
      'CHAR_HIDE left motion=fade',
      'CHAR renko_b slot=right pose=turn expr=hollow motion=enter'
    ],
    defaultSpeakers: { primary: 3, secondary: 13 },
    speakerOverrides: [
      { match: '一点——', spk: 3 },
      { match: '你是这间屋的', spk: 13 },
      { match: '是的。”宇佐见说', spk: 3 },
      { match: '总得有人记着', spk: 3 }
    ],
    cues: [
      {
        before: '她走下楼梯，回到五楼。',
        lines: [
          'SCENE merry_room_b trans=fade time="2026/12/10 01:58" place="北门外公寓 · 五楼"',
          'FX_PRESET world_b_cold level=0.75',
          'CHAR maribel_a slot=left pose=idle expr=soft motion=enter',
          'CHAR renko_b slot=right pose=turn expr=soft'
        ]
      },
      {
        after: '总得有人记着。',
        lines: ['ADD b_trust 8']
      }
    ]
  },

  // ── 第 12 章：空白之页 ──
  {
    id: 'ch12',
    file: '第12章-空白之页.md',
    stageTitle: '第十二章 · 空白之页',
    world: 'A',
    init: [
      'BGM ache vol=0.32',
      'STAGE ch12 "第十二章 · 空白之页"',
      'SCENE clubroom_a_single trans=split-world time="2026/12/11 14:00" place="部室 · 只剩一把椅子"',
      'FX_PRESET clubroom_sunset level=0.5',
      'CHAR_HIDE right motion=fade',
      'CHAR renko_a slot=left pose=notebook expr=worry motion=enter',
      'SHOW_PROP prop_enseki_book img="img/vn/props/prop_enseki_book.png" title="《燕石博物志》" caption="卷三脉动石 · 卷四无题空白页（紫外显影）。" pos=center'
    ],
    defaultSpeakers: { primary: 1, secondary: 10 },
    speakerOverrides: [
      { match: '先生。”', spk: 1 },
      { match: '贱石之不贱，在有人识之。”', spk: 1 },
      { match: '宇佐见同学，不好意思打扰了', spk: 10 },
      { match: '两个人。”', spk: 1 },
      { match: '那另一个——', spk: 10 },
      { match: '啊，没关系，我先填两个人吧', spk: 10 }
    ],
    cues: [
      {
        before: '她翻到卷四。',
        lines: ['HIDE_PROP', 'CHAR renko_a pose=notebook expr=resolve']
      },
      {
        before: '然后她听到走廊里有脚步声。',
        lines: ['CHAR renko_a pose=idle expr=sad']
      },
      {
        after: '阴影的边缘刚好碰到日志的边。',
        lines: [
          'CHOICE_START prompt="离双子座流星雨极大只剩最后一天。"',
          '  OPT "再打开一次电脑，检索 3170 与《燕石_卷四》" -> ch12_desktop tag="切入 XP 桌面"',
          '  OPT "合上书本，准备前往莲台野与六道珍皇寺" -> ch12_skip_desktop tag="前往莲台野"',
          'CHOICE_END',
          '@ch12_desktop:',
          'DESKTOP day=12 goal="查明 localhost:3170、燕石卷四与外推时间 03:17；完成后点返回。" open="log" returnLabel="ch12_after_desktop"',
          '@ch12_after_desktop:',
          'SCENE renko_room_a trans=crt-out time="2026/12/12 23:20" place="莲子公寓 · 深夜书桌"',
          'FX_PRESET clubroom_sunset level=0.6',
          'CHAR renko_a slot=left pose=notebook expr=resolve motion=enter',
          'IF_FLAG met_b ch12_knew_3170',
          'JUMP ch12_skip_desktop',
          '@ch12_knew_3170:',
          'ADD resolve 10',
          'TEXT 1 "localhost:3170 那头的手稿扉页，写着一模一样的停顿。"',
          '@ch12_skip_desktop:'
        ]
      }
    ]
  },

  // ── 第 13 章：十三天 ──
  {
    id: 'ch13',
    file: '第13章-十三天.md',
    stageTitle: '第十三章 · 十三天',
    world: 'A',
    init: [
      'BGM ache vol=0.3',
      'STAGE ch13 "第十三章 · 十三天"',
      'SCENE rendaino_a trans=fade time="2026/12/13 07:40" place="莲台野 · 千本阎魔堂"',
      'FX_PRESET world_b_cold level=0.65',
      'CHAR_HIDE right motion=fade',
      'CHAR renko_a slot=left pose=idle expr=worry motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 14 },
    speakerOverrides: [
      { match: '傍晚再来取', spk: 1 },
      { match: '傍晚。”僧人重复了一遍', spk: 14 },
      { match: '这些不给人看', spk: 14 },
      { match: '今晚要麻烦你了', spk: 1 },
      { match: '十八点零二分', spk: 1 }
    ],
    cues: [
      {
        before: '本堂右侧有一间小室',
        lines: [
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="井边浸染的荷叶帽" caption="六道珍皇寺枯井，白天放入，傍晚取回。" pos=center'
        ]
      },
      {
        after: '备注栏只有一行字',
        lines: [
          'HIDE_PROP',
          'CHOICE_START prompt="要在名录最后的空白条目旁，记下她的名字吗？"',
          '  OPT "在日志与名录之间，认真记下「玛艾露贝莉·赫恩」" -> ch13_reg tag="在册关键"',
          '  OPT "保持空白的「留」字，怕写错任何一笔" -> ch13_skip_reg tag="留白"',
          'CHOICE_END',
          '@ch13_reg:',
          'SET_FLAG rendaino_registered',
          'ADD resolve 12',
          'ADD bond 8',
          'TEXT 0 "墨迹干在冷硬的纸面上。那一个「留」字旁边，从此不再空着。"',
          'JUMP ch13_after_reg',
          '@ch13_skip_reg:',
          'TEXT 0 "她合上名录，决定把那个「留」字留给更确切的时刻。"',
          '@ch13_after_reg:'
        ]
      },
      {
        before: '末班公交到高雄山麓是五点二十分。',
        lines: [
          'SCENE takao_shrine trans=fade time="2026/12/13 17:20" place="高雄废神社 · 地下石室"',
          'FX_PRESET takao_cave level=1',
          'CHAR renko_a slot=left pose=talk expr=resolve'
        ]
      }
    ]
  },

  // ── 第 14 章：三点十七分 ──
  {
    id: 'ch14',
    file: '第14章-三点十七分.md',
    stageTitle: '第十四章 · 三点十七分',
    world: 'SEAM',
    init: [
      'BGM night vol=0.38',
      'STAGE ch14 "第十四章 · 三点十七分"',
      'SCENE takao_shrine trans=split-world time="2026/12/14 03:08" place="高雄废神社 · 双子座流星雨夜"',
      'FX_PRESET takao_cave level=1',
      'CHAR maribel_a slot=left pose=idle expr=serious motion=enter',
      'CHAR renko_b slot=right pose=hold expr=serious motion=enter'
    ],
    defaultSpeakers: { primary: 3, secondary: 2 },
    speakerOverrides: [
      { match: '你说的那个神社', spk: 3 },
      { match: '地图上标的是', spk: 2 },
      { match: '我走过。”梅莉说', spk: 2 },
      { match: '就是这里？', spk: 3 },
      { match: '是。”梅莉的声音', spk: 2 },
      { match: '三点零八分', spk: 3 },
      { match: '感觉到了吗？', spk: 3 },
      { match: '快了。”她说', spk: 2 },
      { match: '你还没有选', spk: 1 },
      { match: '我选了。”', spk: 2 },
      { match: '我只是……还不敢走', spk: 2 }
    ],
    cues: [
      {
        before: '莲子在黑暗中坐着。',
        lines: [
          'CHAR_HIDE all motion=fade',
          'CHAR renko_a slot=left pose=idle expr=hollow motion=enter'
        ]
      },
      {
        before: '三点十七分。',
        lines: [
          'SCENE chamber_seam trans=split-world time="2026/12/14 03:17" place="高雄石室 · 03:17 满涨裂缝"',
          'FX_PRESET seam_0317 level=1',
          'SFX pulse',
          'FX_TRIGGER pulse-ring x=0.5 y=0.45 color="#fff6e4" duration=1400 level=0.95',
          'CHAR renko_a slot=left pose=reach expr=resolve motion=enter'
        ]
      },
      {
        before: '梅莉的手悬在东壁前方。',
        lines: [
          'CHAR maribel_a slot=right pose=idle expr=surprised motion=enter',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="渡界的白色荷叶帽" caption="帽檐先穿过裂缝，落在梅莉脚边。" pos=center'
        ]
      },
      {
        before: '两个莲子隔着裂缝相望。',
        lines: ['HIDE_PROP', 'CHAR renko_a slot=left pose=reach expr=cry', 'CHAR maribel_a slot=right pose=hold expr=sad']
      }
    ]
  },

  // ── 第 15 章：隔着境界的对话 ──
  {
    id: 'ch15',
    file: '第15章-隔着境界的对话.md',
    stageTitle: '第十五章 · 隔着境界的对话',
    world: 'SEAM',
    init: [
      'BGM ache vol=0.35',
      'STAGE ch15 "第十五章 · 隔着境界的对话"',
      'SCENE chamber_seam trans=fade time="2026/12/14 03:34" place="高雄石室 · 03:17 裂缝"',
      'FX_PRESET seam_0317 level=1',
      'CHAR renko_a slot=left pose=reach expr=cry motion=enter',
      'CHAR maribel_a slot=right pose=hold expr=sad motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '你瘦了。”', spk: 2 },
      { match: '你也是。”', spk: 1 },
      { match: '十三天。”', spk: 2 },
      { match: '十三天。”莲子确认', spk: 1 },
      { match: '那个世界的我——', spk: 1 },
      { match: '她很好。”梅莉说', spk: 2 },
      { match: '可她的论文里', spk: 2 },
      { match: '……那不是我', spk: 1 },
      { match: '那只是一个没有做出选择', spk: 1 },
      { match: '体面。”莲子忽然抬高', spk: 1 },
      { match: '我不是怕', spk: 2 },
      { match: '我怕的是，没有我', spk: 2 },
      { match: '我这十三天什么都数过了', spk: 1 },
      { match: '去吧。”', spk: 3 },
      { match: '你的莲子还在等你', spk: 3 },
      { match: '如果有一天', spk: 3 },
      { match: '那你就抓住她', spk: 2 },
      { match: '别管什么逻辑', spk: 2 },
      { match: '梅莉。”', spk: 1 },
      { match: '我不是没抓你', spk: 1 },
      { match: '我是抓了一下。没抓全', spk: 1 },
      { match: '没抓全。”莲子说', spk: 1 },
      { match: '我现在确认了', spk: 2 },
      { match: '那边的宇佐见……也梦见她', spk: 2 }
    ],
    cues: [
      {
        before: '我这十三天什么都数过了',
        lines: ['CHAR renko_a pose=reach expr=resolve motion=lean']
      },
      {
        before: '宇佐见从北壁旁边走出来。',
        lines: ['CHAR renko_b slot=right pose=hold expr=serious motion=enter']
      },
      {
        before: '梅莉转回来，面对裂缝',
        lines: ['CHAR maribel_a slot=right pose=hold expr=cry motion=enter']
      }
    ]
  },

  // ── 第 16 章：滞留 ──
  {
    id: 'ch16',
    file: '第16章-滞留.md',
    stageTitle: '第十六章 · 滞留',
    world: 'SEAM',
    init: [
      'BGM ache vol=0.35',
      'STAGE ch16 "第十六章 · 滞留"',
      'SCENE chamber_seam trans=fade time="2026/12/14 05:08" place="高雄石室 · 滞留僵局"',
      'FX_PRESET seam_0317 level=1',
      'CHAR maribel_b slot=left pose=sketch expr=hollow alpha=0.46 motion=enter',
      'CHAR maribel_a slot=right pose=hold expr=sad motion=enter'
    ],
    defaultSpeakers: { primary: 2, secondary: 4 },
    speakerOverrides: [
      { match: '莲子。”', spk: 2 },
      { match: '谢谢你的世界', spk: 3 },
      { match: '把她养成了这样', spk: 3 },
      { match: '也谢谢你的世界', spk: 1 },
      { match: '替我看见了', spk: 1 },
      { match: '给我看看', spk: 2 },
      { match: '你回去。”', spk: 4 },
      { match: '我留下来。”', spk: 4 },
      { match: '你回去。”她重复了一遍', spk: 4 },
      { match: '别替我做决定', spk: 3 },
      { match: '不行。”梅莉向前迈了一步', spk: 2 },
      { match: '你不能留下', spk: 2 }
    ],
    cues: [
      {
        before: '宇佐见从北壁旁边走出来。\n\n她走到裂缝前面',
        lines: [
          'CHAR renko_a slot=left pose=reach expr=resolve motion=enter',
          'CHAR renko_b slot=right pose=hold expr=serious motion=enter'
        ]
      },
      {
        before: '梅莉把帽子换到左手。右手伸向抱着素描本的那个人。',
        lines: [
          'CHAR maribel_b slot=left pose=sketch expr=soft alpha=0.46 motion=enter',
          'CHAR maribel_a slot=right pose=hold expr=sad motion=enter',
          'SHOW_PROP prop_sketchbook img="img/vn/props/prop_sketchbook.png" title="第四百零一页" caption="素描本翻开新的一页，画下梅莉的正脸。" pos=center'
        ]
      },
      {
        before: '安静了一会儿。',
        lines: ['HIDE_PROP']
      },
      {
        before: '她走到抱着素描本的那个人身边。',
        lines: ['CHAR renko_b slot=right pose=turn expr=soft']
      }
    ]
  },

  // ── 第 17 章：此前的消失者 ──
  {
    id: 'ch17',
    file: '第17章-此前的消失者.md',
    stageTitle: '第十七章 · 此前的消失者',
    world: 'SEAM',
    init: [
      'BGM night vol=0.38',
      'STAGE ch17 "第十七章 · 此前的消失者"',
      'SCENE chamber_seam trans=split-world time="2026/12/14 06:08" place="世界折痕 · 此前的消失者"',
      'FX_PRESET seam_0317 level=1',
      'FX_TRIGGER pulse-ring x=0.5 y=0.45 color="#fff6e4" duration=1400 level=0.95',
      'CHAR renko_a slot=left pose=reach expr=resolve motion=enter',
      'CHAR maribel_a slot=right pose=hold expr=sad motion=enter'
    ],
    defaultSpeakers: { primary: 2, secondary: 1 },
    speakerOverrides: [
      { match: '我早上带它去了六道珍皇寺', spk: 1 },
      { match: '我现在确认了', spk: 2 },
      { match: '莲子梦见我', spk: 2 },
      { match: '那边的宇佐见……也梦见她', spk: 2 },
      { match: '四件事，最后一件', spk: 1 },
      { match: '六点零九分', spk: 3 }
    ],
    cues: [
      {
        before: '梅莉把一条境界的线头系在帽子上。',
        lines: [
          'SFX pulse',
          'FX_TRIGGER pulse-ring x=0.5 y=0.46 color="#e6d8b4" duration=1200 level=0.9'
        ]
      },
      {
        before: '像一本书被合上。',
        lines: [
          'CHAR maribel_b slot=left pose=sketch expr=soft alpha=0.68 motion=enter',
          'CHAR renko_b slot=right pose=turn expr=soft motion=enter'
        ]
      },
      {
        after: '裂缝还在，光很细，但没有合上。',
        lines: [
          'CHAR renko_a slot=left pose=reach expr=cry motion=enter',
          'CHAR maribel_a slot=right pose=hold expr=sad motion=enter',
          '@climax_choice:',
          'CHOICE_START prompt="东方天际已经泛白，窗口只剩最后几分钟。"',
          '  OPT "伸手握紧梅莉，一起跨越晨光归返" -> ending_eval tag="归返"',
          '  OPT "先打开 03:17 仪式桌面亲手长按石碑" -> climax_ritual_desktop tag="进入仪式桌面"',
          '  OPT "「她留不住的话——由我过去。」" -> ending_stay tag="镜面交换"',
          'CHOICE_END',
          '@climax_ritual_desktop:',
          'DESKTOP day=13 goal="在高雄石室仪式窗口亲手放回帽子、写下全名并长按石碑 3.17 秒，完成后返回结算。" open="ritual" returnLabel="ending_eval"',
          '@ending_eval:',
          'IF_FLAG rendaino_registered eval_truth_check_2',
          'IF_FLAG cert_roster eval_truth_check_2',
          'JUMP eval_good_check',
          '@eval_truth_check_2:',
          'CJUMP desktop_clues GE 3 eval_truth_check_3',
          'IF_FLAG saw_sketchbook eval_truth_check_3',
          'JUMP eval_good_check',
          '@eval_truth_check_3:',
          'CJUMP bond GE 55 ch18',
          'JUMP eval_good_check',
          '@eval_good_check:',
          'CJUMP bond GE 50 ending_good_route',
          'JUMP ending_normal',
          '@ending_good_route:',
          'SET_FLAG ending_branch_good',
          'JUMP ch18'
        ]
      }
    ]
  },

  // ── 第 18 章：归途 ──
  {
    id: 'ch18',
    file: '第18章-归途.md',
    stageTitle: '第十八章 · 归途',
    world: 'A',
    init: [
      'BGM tender vol=0.38',
      'STAGE ch18 "第十八章 · 归途"',
      'SCENE takao_shrine trans=iris time="2026/12/14 06:56" place="高雄石室 · 破晓"',
      'FX_PRESET morning_light level=0.85',
      'CHAR renko_a slot=left pose=idle expr=soft motion=enter',
      'CHAR maribel_a slot=right pose=idle expr=smile motion=enter'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '走吧。”莲子说', spk: 1 },
      { match: '莲子。”', spk: 2 },
      { match: '嗯。”', spk: 1, afterAnchor: '莲子。”' },
      { match: '那家便利店门口挂了个风铃', spk: 2 },
      { match: '嗯。”', spk: 1, afterAnchor: '风铃' },
      { match: '你以前一定会跟我解释', spk: 2 },
      { match: '风推着铜舌撞罩子', spk: 1 },
      { match: '今天不用解释了', spk: 2 },
      { match: '二十点——', spk: 1 },
      { match: '啊，原来已经早上了', spk: 1 },
      { match: '以后报时——', spk: 2 },
      { match: '看着我报', spk: 2 },
      { match: '……好。”', spk: 1 },
      { match: '天狼星在哪儿', spk: 1 },
      { match: '白天没有星星', spk: 2 },
      { match: '我知道。我就是', spk: 1 },
      { match: '它在。只是你看不见', spk: 2 },
      { match: '燕石是我们吗', spk: 2 },
      { match: '是我们枕着它做的梦', spk: 1 },
      { match: '——然后？', spk: 3 },
      { match: '不，没有然后', spk: 3 },
      { match: '到此为止了', spk: 3 }
    ],
    cues: [
      {
        before: '她们坐早班公交下山',
        lines: [
          'SCENE train_morning trans=fade time="2026/12/14 08:42" place="归途 · 晨光列车"',
          'FX_PRESET morning_light level=1'
        ]
      },
      {
        before: '莲子翻开《燕石博物志》。',
        lines: [
          'SCENE clubroom_a trans=fade time="2026/12/14 19:20" place="秘封俱乐部 · 部室"',
          'FX_PRESET clubroom_sunset level=0.8'
        ]
      },
      {
        after: '窗外，十二月十四日的夜色已经沉透，京都的灯火在山脚下铺开。',
        lines: ['IF_FLAG ending_branch_good ending_good_finish']
      },
      {
        before: '六点十七分，东壁合上了。',
        lines: [
          'SCENE lab_b trans=split-world time="2026/12/14 23:40" place="镜之京都 · 宇佐见住处"',
          'FX_PRESET world_b_cold level=0.8',
          'CHAR_HIDE all motion=fade',
          'CHAR renko_b slot=right pose=turn expr=soft motion=enter'
        ]
      },
      {
        before: '十二月十四日的晚上，部室的台灯亮到很晚。',
        lines: [
          'SCENE clubroom_a trans=fade time="2026/12/14 23:52" place="秘封俱乐部 · 部室"',
          'FX_PRESET clubroom_sunset level=0.8',
          'CHAR renko_a slot=left pose=idle expr=smile motion=enter',
          'CHAR maribel_a slot=right pose=idle expr=soft motion=enter'
        ]
      }
    ]
  }
];

module.exports = { SPEAKERS, CHAPTERS };
