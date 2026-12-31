'use strict';
/* story_directing.js - 全 16 章 v3.0 精修小说无损转写导演表（DSL v8.0）
 *
 * 特点：
 *   - 29 个场景（彻底修复 takao_shrine 木构神社前景误绑，新增 takao_ruins_above / usami_room_b / usami_market_b / konbini_street_night_b）
 *   - 65 个立绘差分（55 个已落盘 + 10 个 v3.0 高光差分，未落盘前自动回退）
 *   - 13 张电影级关键事件 CG（保留 6 张已核准 + 新增 7 张，废弃穿帮旧 CG cg_16_four_in_chamber 与旧紫外魔法阵 prop_uv_blank_page）
 *   - 全部锚点严格匹配 f:\秘封平行世界\草稿\第01~16章 v3.0 定稿正文
 */

const SPEAKERS = [
  '旁白',     // 0
  '莲子',     // 1
  '梅莉',     // 2
  '宇佐见',     // 3
  '玛艾露贝莉', // 4 (v3.1：与原初侧「梅莉」天然分流，消除「梅莉（B）」标签)
  '店长',       // 5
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
      'BARS subtle',
      'CAM drift-r',
      'FX_PRESET train_night level=1',
      'CHAR maribel_a slot=right pose=turn expr=neutral motion=enter mood=calm flip=0',
      'CHAR renko_a slot=left pose=notebook expr=neutral motion=enter mood=focused flip=0'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '又在看那个', spk: 1 },
      { match: '天和地之间的界线', spk: 2 },
      { match: '就在那里，被一条线切开了', spk: 2 },
      { match: '地面光源叠加低层大气散射', spk: 1 },
      { match: '所以我才喜欢', spk: 2 },
      { match: '五十三分钟走五十三站', spk: 1 },
      { match: '说起来，莲子你这套守旧脾气', spk: 2 },
      { match: '卡顿证明硬盘盘片真的在转', spk: 1 },
      { match: '连坏掉的草稿也要留着', spk: 2 },
      { match: '离线，老实，不会趁我不注意', spk: 1 },
      { match: '宇佐见老师的古董方舟', spk: 2 },
      { match: '那是你上次没点安全弹出', spk: 1 },
      { match: '莲子。', spk: 2 },
      { match: '嗯？', spk: 1 },
      { match: '我昨晚做了个梦', spk: 2 },
      { match: '什么梦？', spk: 1 },
      { match: '一个没有你的世界', spk: 2 },
      { match: '没有灵异事件', spk: 1 },
      { match: '我也以为自己会高兴', spk: 2 },
      { match: '哭了？', spk: 1 },
      { match: '梦里我竟然不觉得奇怪', spk: 2 },
      { match: '最近睡太少了', spk: 1 },
      { match: '第三卷', spk: 2 },
      { match: '旧籍上的记载不能全信', spk: 1 },
      { match: '它才不是那种靠', spk: 2 },
      { match: '明天周一前两节正好没课', spk: 2 },
      { match: '只看半小时', spk: 1 },
      { match: '一言为定', spk: 2 },
      { match: '二十二点十一分', spk: 1 },
      { match: '在。', spk: 1 },
      { match: '要是那个梦是真的呢', spk: 2 },
      { match: '那我就去把你找回来', spk: 1 },
      { match: '……嗯，说好了', spk: 2 },
      { match: '怎么——', spk: 1 },
      { match: '刚才在隧道里，我看见交界了', spk: 2 }
    ],
    cues: [
      {
        before: '天和地之间的界线，今晚画得格外清楚',
        lines: ['CHAR maribel_a pose=window expr=lean mood=gentle flip=0']
      },
      {
        before: '地面光源叠加低层大气散射',
        lines: ['CHAR renko_a pose=talk expr=serious mood=focused flip=0']
      },
      {
        before: '所以我才喜欢',
        lines: ['CHAR maribel_a pose=turn expr=soft motion=nod mood=gentle flip=0']
      },
      {
        before: '说起来，莲子你这套守旧脾气',
        lines: [
          'CHAR maribel_a pose=idle expr=smile mood=gentle flip=0',
          'SHOW_PROP prop_crt_xp_desk img="img/vn/props/prop_crt_xp_desk.png" title="USAMI-PC · CRT 与 Windows XP" caption="莲子的断网旧主机：笨重、读盘响，却不会从后台悄悄归并或抹掉任何原件。" pos=center'
        ]
      },
      {
        before: '卡顿证明硬盘盘片真的在转',
        lines: ['CHAR renko_a pose=talk expr=serious mood=focused flip=0']
      },
      {
        before: '嘴上虽这样争辩，笔尖落回草稿纸时还是滞住了',
        lines: ['CG cg_cu_01_cosmological_317 img="img/vn/cg/cg_cu_01_cosmological_317.png" trans=fade title="残余常数 3.17" caption="圆起来的那个小数，是她卡了三天也消不掉的余量。"']
      },
      {
        before: '秘封俱乐部是京都大学最古怪的社团',
        lines: ['CG_HIDE trans=fade']
      },
      {
        after: '那是你上次没点安全弹出',
        lines: [
          'HIDE_PROP',
          'CHAR renko_a pose=notebook expr=worry mood=uneasy flip=0',
          'JUMP ch01_explore_hub',
          '@ch01_explore_hub:',
          'HOTSPOT hs_window x=74 y=34 w=14 h=18 label="起雾的车窗" -> ch01_hs_window once=1',
          'HOTSPOT hs_note   x=22 y=56 w=14 h=14 label="摊开的草稿本" -> ch01_hs_note once=1',
          'HOTSPOT hs_hat    x=58 y=60 w=14 h=14 label="白色荷叶帽" -> ch01_hs_hat once=1',
          'EXPLORE "检视车厢里的物件，或直接合上草稿本继续对话。" exitLabel="ch01_after_explore" exitText="合上草稿本 继续对话"',
          '@ch01_hs_window:',
          'SHOW_PROP prop_ticket_boat img="img/vn/props/prop_ticket_boat.png" title="折成小船的时刻表" caption="保永堂版《东海道五十三次》折页，终点是三条大桥。" pos=center',
          'TEXT 1 "车厢暖气开得太足了，玻璃上全是雾，擦完又起一层。"',
          'TEXT 2 "贴着凉玻璃反而清醒一点嘛。而且折成小船搁在这儿，看着很安心。"',
          'ADD bond 4',
          'HIDE_PROP',
          'JUMP ch01_explore_hub',
          '@ch01_hs_note:',
          'SHOW_PROP prop_manuscript_317 img="img/vn/props/prop_manuscript_317.png" title="页边被圈掉的数字" caption="超统一场论草稿，反复消不掉的常数 3.17。" pos=center',
          'TEXT 2 "莲子，这个数你今晚已经划掉第三次了。"',
          'TEXT 1 "模型漏了约束。等明天回京都，我再把第三步重新推一遍。"',
          'SET_FLAG saw_train_317',
          'ADD resolve 5',
          'HIDE_PROP',
          'JUMP ch01_explore_hub',
          '@ch01_hs_hat:',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="白色宽檐荷叶帽" caption="褪色的灰粉丝带沾着白天东京那场小雨的潮气。" pos=center',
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
        before: '我昨晚做了个梦',
        lines: ['CHAR maribel_a pose=idle expr=sad motion=lean mood=depressed flip=0', 'CHAR renko_a pose=notebook expr=neutral mood=calm flip=0']
      },
      {
        before: '只看半小时',
        lines: ['CHAR renko_a pose=talk expr=serious mood=focused flip=0']
      },
      {
        before: '二十二点十一分',
        lines: ['CHAR renko_a pose=talk expr=neutral mood=calm flip=0']
      },
      {
        after: '要是那个梦是真的呢',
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
          'CHAR renko_a pose=talk expr=resolve motion=nod mood=focused flip=0',
          'JUMP ch01_after_choice',
          '@ch01_opt_scold:',
          'ADD resolve 7',
          'ADD bond 4',
          'SET_FLAG scolded_softly',
          'CHAR renko_a pose=notebook expr=worry mood=uneasy flip=0',
          'TEXT 1 "先把书塞回包里，靠着睡半小时。困成这样，看见什么也不作数。"',
          'TEXT 2 "嘴硬。明明真丢了还是会来找我嘛。"',
          'JUMP ch01_after_choice',
          '@ch01_opt_hand:',
          'ADD bond 12',
          'SET_FLAG held_hand_train',
          'CHAR renko_a pose=reach expr=soft motion=lean mood=gentle flip=0',
          'TEXT 0 "莲子伸手把梅莉凉透的指尖握住，梅莉整个人轻颤了一下。"',
          'JUMP ch01_after_choice',
          '@ch01_after_choice:'
        ]
      },
      {
        before: '一声低闷的气流撞响，整列火车扎进隧道',
        lines: ['SFX train_tunnel', 'CHAR maribel_a pose=idle expr=surprised mood=agitated flip=0', 'CHAR renko_a pose=talk expr=surprised mood=agitated flip=0']
      },
      {
        before: '头顶行李架的阴影深处',
        lines: ['CG cg_01_train_dew img="img/vn/cg/cg_01_train_dew.png" trans=fade title="违背重力的水珠" caption="行李架上的白色荷叶帽，丝带上残留的一滴雨水悄然向顶灯飘去。"']
      },
      {
        after: '那粒水珠悄无声息地脱离布面',
        lines: ['CG_HIDE trans=fade']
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
      'SCENE takao_forest_fog trans=iris time="2026/11/30 07:02" place="高雄参道 · 晨雾石阶"',
      'BARS subtle',
      'CAM wide',
      'FX_PRESET takao_cave level=1',
      'CHAR renko_a slot=left pose=notebook expr=worry motion=enter mood=uneasy flip=0',
      'CHAR maribel_a slot=right pose=idle expr=neutral motion=enter mood=calm flip=0'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '我不喜欢这种表述', spk: 1 },
      { match: '可上次书里写的', spk: 2 },
      { match: '后来文物部门鉴定', spk: 1 },
      { match: '可井底确实刻着星图呀', spk: 2 },
      { match: '刻星星不能证明什么', spk: 1 },
      { match: '要是真叫我们撞见了呢', spk: 2 },
      { match: '那也不耽误午饭前回去上课', spk: 1 },
      { match: '耽误不了多少啦', spk: 2 },
      { match: '安静得过分了吗', spk: 2 },
      { match: '海拔三百米上下', spk: 1 },
      { match: '可我听着不像衰减', spk: 2 },
      { match: '我先下', spk: 1 },
      { match: '一块儿走', spk: 2 },
      { match: '什么意思？', spk: 1 },
      { match: '不像在吓唬人', spk: 2 },
      { match: '它们不归咱们这边管', spk: 2 },
      { match: '梅莉，往后退', spk: 1 },
      { match: '它在叫我', spk: 2 },
      { match: '别犯傻，回来', spk: 1 },
      { match: '……我一定会找到你', spk: 1 }
    ],
    cues: [
      {
        before: '废神社比预想的还要破败几分',
        lines: [
          'SCENE takao_ruins_above trans=fade time="2026/11/30 07:12" place="高雄废神社 · 塌陷主屋与窄石缝"',
          'CHAR renko_a slot=left pose=talk expr=serious mood=focused flip=0',
          'CHAR maribel_a slot=right pose=idle expr=surprised mood=agitated flip=0'
        ]
      },
      {
        before: '石阶湿滑冰凉，每级石心',
        lines: ['SCENE takao_shrine trans=fade time="2026/11/30 07:15" place="高雄废神社 · 地下石室"']
      },
      {
        before: '石室正中央孤零零立着一块矮小石碑',
        lines: ['SHOW_PROP prop_stone_stele img="img/vn/props/prop_stone_stele.png" title="地下石碑" caption="入此门者，请先确认自己仍在被谁梦见。" pos=center']
      },
      {
        before: '梅莉，往后退',
        lines: [
          'HIDE_PROP',
          'SFX pulse',
          'FX_TRIGGER pulse-ring x=0.5 y=0.46 color="#f0e2c4" duration=1200 level=0.85',
          'FX shake level=0.6',
          'CHAR renko_a pose=talk expr=serious mood=focused flip=0'
        ]
      },
      {
        before: '莲子话音未落，第十三秒的舒张',
        lines: [
          'CHAR maribel_a pose=reach expr=flustered motion=tremble mood=uneasy flip=0',
          'CHOICE_START prompt="石室的缝隙骤然张开了。"',
          '  OPT "扑过去，用全部力气扣向她的左手" -> ch02_opt_wrist tag="羁绊 +"',
          '  OPT "拽住那顶被气流掀起的白色荷叶帽" -> ch02_opt_hat tag="锚点"',
          '  OPT "扯开嗓子喊她的全名" -> ch02_opt_name tag="执念 +"',
          'CHOICE_END',
          '@ch02_opt_wrist:',
          'ADD bond 8',
          'SET_FLAG grabbed_wrist',
          'CHAR renko_a pose=reach expr=cry motion=step mood=depressed flip=0',
          'JUMP ch02_after_choice',
          '@ch02_opt_hat:',
          'ADD resolve 8',
          'SET_FLAG grabbed_hat_first',
          'CHAR renko_a pose=reach expr=resolve motion=step mood=focused flip=0',
          'JUMP ch02_after_choice',
          '@ch02_opt_name:',
          'ADD bond 6',
          'ADD resolve 6',
          'SET_FLAG called_fullname',
          'CHAR renko_a pose=reach expr=cry motion=step mood=depressed flip=0',
          'TEXT 1 "玛艾露贝莉——！"',
          'JUMP ch02_after_choice',
          '@ch02_after_choice:'
        ]
      },
      {
        before: '梅莉微凉的指尖顺着莲子颤抖的掌心',
        lines: [
          'SFX glitch',
          'FX flash level=1',
          'CHAR_HIDE all motion=fade',
          'CG cg_02_takao_slip img="img/vn/cg/cg_02_takao_slip.png" trans=split-world title="滑脱的指尖" caption="第十三秒，只扣到了左手的一截指尖。"'
        ]
      },
      {
        before: '坠落里没有上下之分',
        lines: [
          'AMB rain vol=0.35 fade=400',
          'CG_HIDE trans=fade',
          'CG cg_vortex_tunnel img="img/vn/cg/cg_vortex_tunnel.png" trans=iris title="坠入时空涡流" caption="紫黑与青白光带拧作无边漩涡，风将呼喊撕得粉碎。"',
          'FX_PRESET vortex_fall level=1',
          'FX shake level=0.55'
        ]
      },
      {
        before: '死寂像潮水灌回耳朵时',
        lines: [
          'AMB stop fade=500',
          'CG_HIDE trans=fade',
          'FX_PRESET takao_cave level=1',
          'CHAR renko_a slot=left pose=idle expr=hollow motion=enter mood=hollow flip=0',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="遗落的白色荷叶帽" caption="帽檐内衬里绣着梅莉亲手缝上去的五角小星。" pos=center'
        ]
      },
      {
        after: '莲子将脸埋进微凉的棉麻布面里',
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
      'SCENE merry_room_b trans=split-world time="2026/11/30 07:12" place="另一侧京都 · 陌生的房间"',
      'FX_PRESET world_b_cold level=1',
      'CHAR maribel_a slot=left pose=nohat expr=worry motion=enter mood=hollow flip=1'
    ],
    defaultSpeakers: { primary: 2, secondary: 3 },
    speakerOverrides: [
      { match: '您拨打的号码是空号', spk: 7 },
      { match: '……莲子？”', spk: 2 },
      { match: '原来不是梦', spk: 2 },
      { match: '莲子，是我呀', spk: 2 },
      { match: '……我们认识吗', spk: 3 }
    ],
    cues: [
      {
        before: '掀开被角坐上床沿',
        lines: ['SHOW_PROP prop_clinic_slip img="img/vn/props/prop_clinic_slip.png" title="玄关的精神科复诊单" caption="玛艾露贝莉·赫恩　11/30　08:30　精神科复诊。" pos=center']
      },
      {
        before: '踏出公寓面对早高峰街道',
        lines: [
          'HIDE_PROP',
          'SCENE kyoto_street_b trans=fade time="2026/11/30 08:15" place="京都冬日街头 · 鸭川畔"',
          'CHAR maribel_a slot=left pose=cardigan expr=chill mood=uneasy flip=1'
        ]
      },
      {
        before: '踏出公寓面对早高峰街道的一刻，梅莉的脚步缓缓僵住了',
        lines: ['CG cg_cu_03_seamless_eyes_ache img="img/vn/cg/cg_cu_03_seamless_eyes_ache.png" trans=fade title="严丝合缝的清晨" caption="楼宇与天空之间那层接缝，消失得无影无踪。"']
      },
      {
        before: '沿着熟悉的街巷快步走向京都大学',
        lines: [
          'CG_HIDE trans=fade',
          'SCENE clubroom_b trans=fade time="2026/11/30 09:20" place="文化系馆三楼 · 储物间"'
        ]
      },
      {
        before: '果然，推开纪念馆一楼玻璃门',
        lines: [
          'SCENE kyodai_corridor_b trans=fade time="2026/11/30 09:42" place="汤川纪念馆 · 长廊"',
          'CHAR maribel_a slot=left pose=reach expr=surprised motion=enter mood=agitated flip=1',
          'CHAR renko_b slot=right pose=hold expr=cold motion=enter mood=focused flip=0'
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
      'SCENE kyodai_corridor_b trans=fade time="2026/11/30 09:46" place="汤川纪念馆 · 长廊"',
      'FX_PRESET world_b_cold level=0.85',
      'CHAR maribel_a slot=left pose=cardigan expr=chill motion=enter mood=depressed flip=1',
      'CHAR renko_b slot=right pose=hold expr=cold mood=focused flip=0'
    ],
    defaultSpeakers: { primary: 2, secondary: 8 },
    speakerOverrides: [
      { match: '如果是学分或者名册上的事务', spk: 3 },
      { match: '玛艾露贝莉·赫恩，相对性精神学', spk: 8 },
      { match: '这条备注是什么时候添的', spk: 2 },
      { match: '大二上学期', spk: 8 },
      { match: '姑娘找活动室', spk: 6 },
      { match: '请问这间储物间', spk: 2 },
      { match: '堆杂物堆了四五年喽', spk: 6 },
      { match: '您听过', spk: 2 },
      { match: '大学登记册里从没立过', spk: 6 },
      { match: '《燕石博物志》？店里从没进过', spk: 11 },
      { match: '——然后？', spk: 3 },
      { match: '不要放弃', spk: 2 }
    ],
    cues: [
      {
        before: '二楼教务处暖气足得发闷',
        lines: [
          'CHAR_HIDE right motion=fade',
          'SCENE kyodai_office_b trans=fade time="2026/11/30 10:25" place="京大二楼 · 教务处"',
          'CHAR npc_teacher slot=right pose=npc expr=teacher alpha=0.88 motion=enter mood=calm flip=0'
        ]
      },
      {
        before: '重新折返文化系馆三楼时',
        lines: [
          'CHAR_HIDE right motion=fade',
          'SCENE clubroom_b trans=fade time="2026/11/30 13:15" place="文化系馆三楼 · 储物间"',
          'CHAR npc_caretaker slot=right pose=npc expr=caretaker alpha=0.88 motion=enter mood=calm flip=0'
        ]
      },
      {
        before: '午后从寺町通一路问到一乘寺',
        lines: [
          'CHAR_HIDE right motion=fade',
          'SCENE bookstore_b trans=fade time="2026/11/30 15:10" place="一乘寺 · 旧书店"'
        ]
      },
      {
        before: '橱窗外的街角立着一块高清电子宣传屏',
        lines: ['SHOW_PROP prop_kwaidan_poster img="img/vn/props/prop_kwaidan_poster.png" title="《怪谈》数字文献纪念展" caption="科学世纪体面地陈列祖先的怪谈，却把继承那双眼睛的活人写进电子病历。" pos=center']
      },
      {
        before: '傍晚沿着鸭川走回校内',
        lines: [
          'HIDE_PROP',
          'SCENE kyoto_street_b trans=fade time="2026/11/30 16:40" place="京都冬日街头 · 鸭川畔"'
        ]
      },
      {
        before: '四楼研究室里灯火通明',
        lines: [
          'SCENE lab_b trans=fade time="2026/11/30 18:40" place="汤川纪念馆 · 物理实验室"',
          'CHAR renko_b slot=right pose=notebook expr=cold motion=enter mood=focused flip=0',
          'CHAR maribel_a slot=left pose=idle expr=worry motion=enter mood=uneasy flip=1'
        ]
      },
      {
        before: '同一栋楼的顶层自习室空无一人',
        lines: [
          'SCENE empty_classroom_b trans=fade time="2026/11/30 23:05" place="汤川纪念馆 · 空自习室"',
          'CHAR renko_b slot=right pose=turn expr=hollow mood=hollow flip=0'
        ]
      },
      {
        after: '迈出楼门，梅莉认真地一步步踩实',
        lines: [
          'CHOICE_START prompt="走下楼梯前，她在心里记住什么？"',
          '  OPT "白板右下角那个被红笔圈住的 3.17" -> ch04_opt_317 tag="镜侧信赖 +"',
          '  OPT "对着空椅子问「然后」时的两秒停顿" -> ch04_opt_chair tag="羁绊 +"',
          '  OPT "对着楼梯间轻声再说一遍：不要放弃" -> ch04_opt_vow tag="决意 +"',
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
      'SCENE merry_room_b trans=fade time="2026/12/01 22:15" place="三〇二室 · 独居公寓"',
      'FX clear',
      'FX erasure level=0.45',
      'CHAR_HIDE all motion=fade',
      'CHAR maribel_a slot=right pose=nohat expr=worry motion=enter mood=depressed flip=0'
    ],
    defaultSpeakers: { primary: 4, secondary: 2 },
    speakerOverrides: [
      { match: '……今天连灯开着，也没散掉吗', spk: 4 }
    ],
    cues: [
      {
        before: '倒了半杯凉水却没碰',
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
          'ADD b_trust 5',
          'HIDE_PROP',
          'JUMP ch05_room_explore',
          '@ch05_hs_sketch:',
          'SHOW_PROP prop_sketchbook img="img/vn/props/prop_sketchbook.png" title="四百页素描本" caption="从第一页到第四百页，全是同一个金色短发的背影。" pos=center',
          'TEXT 0 "牛皮纸封面四角磨圆了，摊开足有两掌宽。"',
          'SET_FLAG saw_sketchbook',
          'ADD resolve 8',
          'HIDE_PROP',
          'JUMP ch05_room_explore',
          '@ch05_after_explore:'
        ]
      },
      {
        before: '桌面压着红印催缴电费单',
        lines: ['SHOW_PROP prop_disown_letter img="img/vn/props/prop_disown_letter.png" title="亲族断绝通知" caption="无日期，印章被水洇过，边角发硬。" pos=center']
      },
      {
        before: '重回床沿坐下没多久',
        lines: [
          'HIDE_PROP',
          'SFX footsteps',
          'CHAR maribel_b slot=left pose=coffee expr=hold alpha=0.68 motion=enter mood=hollow flip=0',
          'CHAR maribel_a slot=right pose=idle expr=surprised mood=agitated flip=0',
          'CG cg_05_two_maribels img="img/vn/cg/cg_05_two_maribels.png" trans=fade title="两张一模一样的脸" caption="……今天连灯开着，也没散掉吗？"'
        ]
      },
      {
        before: '矮桌塑料袋散着淡淡热气',
        lines: ['CG_HIDE trans=fade', 'CHAR maribel_b pose=sketch expr=soft alpha=0.60 mood=hollow flip=0']
      },
      {
        before: '轻手轻脚将牛皮纸素描本送回床底',
        lines: ['CG cg_cu_05_isolated_diagnosis img="img/vn/cg/cg_cu_05_isolated_diagnosis.png" trans=fade title="无人应答的素描本" caption="擦掉一半的光缝、没拆的信封、扣着的手机——没有一条消息会来。"']
      },
      {
        before: '梅莉心中微凛，却没敢在此刻多留',
        lines: ['CG_HIDE trans=fade']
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
      'CHAR renko_a slot=left pose=notebook expr=worry motion=enter mood=uneasy flip=0',
      'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="抽屉第三格的荷叶帽" caption="内衬左侧绣着五角小星，接缝处压着四毫米血点。" pos=center'
    ],
    defaultSpeakers: { primary: 1, secondary: 7 },
    speakerOverrides: [
      { match: '系统归档里只有您一位', spk: 15 },
      { match: '您拨打的号码是空号', spk: 7 },
      { match: '二十三点——', spk: 1 }
    ],
    cues: [
      {
        before: '自高雄脱险后，她在医院观察室',
        lines: ['HIDE_PROP', 'SCENE hospital_room_a trans=fade time="2026/12/01 07:10" place="京都 · 留观病房"']
      },
      {
        before: '直熬到第三天清早才回到左京区',
        lines: ['SCENE renko_room_a trans=fade time="2026/12/02 06:40" place="莲子公寓 · 书桌抽屉"']
      },
      {
        before: '午后翻到床底旧纸箱最底层',
        lines: ['SHOW_PROP prop_photo_bike_fade img="img/vn/props/prop_photo_bike_fade.png" title="哲学之道旧合照" caption="色彩比上月淡了一截，细节一点点输给相纸。" pos=center']
      },
      {
        before: '点击打印留档',
        lines: ['HIDE_PROP', 'SHOW_PROP prop_blank_printout img="img/vn/props/prop_blank_printout.png" title="吐出的白纸" caption="墨盒绿灯常亮，纸槽里却只有一张雪白 A4 纸。" pos=center']
      },
      {
        before: '死寂压在公寓里，莲子骤然转身按亮了',
        lines: [
          'HIDE_PROP',
          'CHAR renko_a pose=pc expr=focus mood=focused flip=0',
          'CG cg_06_crt_ark img="img/vn/cg/cg_06_crt_ark.png" trans=fade title="断网的证据方舟" caption="云端早已抹净，老式 CRT 与 Windows XP 磁盘仍替她咬住完好原图与七秒笑声。"'
        ]
      },
      {
        before: '窗外暮色沉透，公寓对面的写字楼',
        lines: ['CG_HIDE trans=fade']
      },
      {
        before: '尾音戛然卡死在喉间',
        lines: [
          'SFX glitch',
          'FX_TRIGGER glitch level=0.65 duration=280',
          'CHAR renko_a pose=idle expr=hollow motion=tremble mood=hollow flip=0'
        ]
      },
      {
        before: '心底一阵发冷，几乎喘不过气来',
        lines: [
          'SHOW_PROP prop_red_note img="img/vn/props/prop_red_note.png" title="第一张红笔便签" caption="她存在。贴在公寓墙上，四角被胶带一一按平。" pos=center',
          'CHAR renko_a pose=notebook expr=resolve mood=focused flip=0'
        ]
      },
      {
        after: '莲子伸手轻轻摸过桌角那顶白帽微卷的帽檐',
        lines: [
          'HIDE_PROP',
          'CHOICE_START prompt="要打开旧电脑核查退信与录音吗？"',
          '  OPT "打开 2003 年的旧电脑，查邮件、通信与刻痕" -> ch06_desktop tag="切入 XP 桌面"',
          '  OPT "先合上记录本，切回另一侧京都" -> ch06_skip_desktop tag="直接继续"',
          'CHOICE_END',
          '@ch06_desktop:',
          'DESKTOP day=3 goal="在电脑中核查退信、原始录音与便签记录（完成后点击右下角合上电脑）。" open="mail" returnLabel="ch06_after_desktop"',
          '@ch06_after_desktop:',
          'SCENE renko_room_a trans=crt-out time="2026/12/03 02:55" place="莲子公寓 · 深夜书桌"',
          'FX_PRESET clubroom_sunset level=0.72',
          'CHAR renko_a slot=left pose=pc expr=focus motion=enter mood=focused flip=0',
          'IF_FLAG ev_rec ch06_ev_rec',
          'JUMP ch06_ev_check4',
          '@ch06_ev_rec:',
          'ADD resolve 5',
          'TEXT 1 "录音里那几下低沉的余震还在，证明不是我自己幻听。"',
          '@ch06_ev_check4:',
          'IF_FLAG note_kept ch06_note_kept',
          'JUMP ch06_after_note',
          '@ch06_note_kept:',
          'ADD bond 5',
          'TEXT 1 "桌上的便签还在。写了总比什么也不留强。"',
          '@ch06_after_note:',
          'TEXT 0 "CRT 屏幕暗下去时，主机风扇仍低低转着，像在替她守住最后一份没被同步抹平的原件。"',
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
      'CHAR renko_b slot=right pose=notebook expr=cold motion=enter mood=focused flip=0'
    ],
    defaultSpeakers: { primary: 3, secondary: 2 },
    speakerOverrides: [
      { match: '宇佐见，我先走了', spk: 9 },
      { match: '辛苦。', spk: 3 },
      { match: '实验室夜间不对外开放', spk: 3 },
      { match: '还是那个数吗', spk: 2 },
      { match: '你怎么知道我在算什么', spk: 3 },
      { match: '但我看见过', spk: 2 },
      { match: '若要咨询学籍', spk: 3 },
      { match: '并非学籍之事', spk: 2 },
      { match: '该判断缺乏证据', spk: 3 },
      { match: '我知道。', spk: 2 },
      { match: '有无可复现数据', spk: 3 },
      { match: '没有你设想得那么严实', spk: 2 },
      { match: '看见什么？', spk: 3 },
      { match: '线。', spk: 2 },
      { match: '何种线？', spk: 3 },
      { match: '分隔万物与万物的线', spk: 2 },
      { match: '无法理解，且缺乏可检验内容', spk: 3 },
      { match: '即使记录仪', spk: 3 },
      { match: '即便成像设备出现未知光学盲区', spk: 3 },
      { match: '你算到卡住的时候', spk: 2 },
      { match: '并且你右手边那把椅子', spk: 2 },
      { match: '倘若，那个数字是因为我呢', spk: 2 },
      { match: '不是物理量', spk: 3 },
      { match: '我不懂那些方程', spk: 2 },
      { match: '姓名。', spk: 3 },
      { match: '玛艾露贝莉·赫恩', spk: 2 },
      { match: '赫恩小姐', spk: 3 },
      { match: '可以先记下来', spk: 2 },
      { match: '那本稿子，别扔', spk: 2 },
      { match: '凭何判定我会丢弃', spk: 3 }
    ],
    cues: [
      {
        before: '宇佐见，我先走了',
        lines: ['CHAR npc_colleague slot=left pose=npc expr=colleague alpha=0.88 motion=enter mood=calm flip=0']
      },
      {
        before: '进度条走完末段归零',
        lines: ['CHAR_HIDE left motion=fade']
      },
      {
        before: '灰色硬纸板封面的手稿静静躺在里面',
        lines: [
          'SHOW_PROP prop_manuscript_317 img="img/vn/props/prop_manuscript_317.png" title="未发表手稿" caption="《论非闭合边界项作为物理常数的可能性》——无法消除的 3.17。" pos=center'
        ]
      },
      {
        before: '玻璃门外蓦地驻足一道身影',
        lines: [
          'HIDE_PROP',
          'SFX footsteps',
          'CHAR maribel_a slot=left pose=idle expr=serious motion=enter mood=focused flip=1',
          'CHAR renko_b slot=right pose=hold expr=cold mood=focused flip=0'
        ]
      },
      {
        before: '莲子立刻松开门把，自门侧储物柜取出',
        lines: [
          'SFX camera_shutter',
          'CHAR renko_b pose=camera expr=aim mood=focused flip=0',
          'CG cg_07_glass_camera img="img/vn/cg/cg_07_glass_camera.png" trans=fade title="取景框里的空白" caption="走廊与消防栓一清二楚，唯独梅莉站立的位置是一片均匀空白。"'
        ]
      },
      {
        after: '即便成像设备出现未知光学盲区',
        lines: [
          'CHOICE_START prompt="隔着那道玻璃门，你怎么让她真正停下来？"',
          '  OPT "「可你把它剔除之后，它仍会自己回来，对不对？」" -> ch07_opt_emp tag="镜侧信赖 +"',
          '  OPT "「你对着空椅子说『然后』的时候，是在等谁？」" -> ch07_opt_chair tag="羁绊 +"',
          '  OPT "「既然相机拍不下来，就先记进你的记录本里吧。」" -> ch07_opt_cam tag="决意 +"',
          'CHOICE_END',
          '@ch07_opt_emp:',
          'ADD b_trust 18',
          'ADD resolve 6',
          'SET_FLAG b_opened_heart',
          'CHAR renko_b pose=turn expr=surprised motion=tremble mood=agitated flip=0',
          'JUMP ch07_after_choice',
          '@ch07_opt_chair:',
          'ADD b_trust 16',
          'ADD bond 6',
          'SET_FLAG b_opened_heart',
          'CHAR renko_b pose=turn expr=surprised motion=tremble mood=agitated flip=0',
          'JUMP ch07_after_choice',
          '@ch07_opt_cam:',
          'ADD resolve 12',
          'CHAR renko_b pose=notebook expr=cold mood=focused flip=0',
          'JUMP ch07_after_choice',
          '@ch07_after_choice:'
        ]
      },
      {
        before: '回到桌前重新点亮屏幕',
        lines: ['CG_HIDE trans=fade', 'CHAR_HIDE left motion=fade', 'CHAR renko_b pose=notebook expr=cold mood=focused flip=0']
      },
      {
        before: '凌晨一点整离开实验室前',
        lines: ['SHOW_PROP prop_obs_log_blue img="img/vn/props/prop_obs_log_blue.png" title="异常观察日记" caption="深蓝布脊，页码印好——宇佐见的记录本。" pos=center']
      },
      {
        after: '台灯光晕稳稳落在纸页上',
        lines: ['HIDE_PROP']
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
      'CHAR renko_a slot=left pose=talk expr=serious motion=enter mood=focused flip=0'
    ],
    defaultSpeakers: { primary: 1, secondary: 0 },
    speakerOverrides: [
      { match: '满涨。', spk: 1 },
      { match: '六点二十一分', spk: 1 },
      { match: '梅莉，你告诉我，你想回来吗', spk: 1 }
    ],
    cues: [
      {
        before: '石壁上层层嵌套的潮痕',
        lines: ['SHOW_PROP prop_wall_photos_ruler img="img/vn/props/prop_wall_photos_ruler.png" title="刻痕照片与三角尺" caption="十二张东壁刻痕照与高中透明三角比例尺。" pos=center']
      },
      {
        before: '更有分量的数据来自那段留在手机本地存储',
        lines: ['HIDE_PROP', 'CHAR renko_a pose=pc expr=focus mood=focused flip=0']
      },
      {
        before: '莲子伏在暖炉微弱的热圈里，试着对这组寒酸数据做了一次简单的粗略拟合',
        lines: ['CG cg_cu_08_rough_fit_graph img="img/vn/cg/cg_cu_08_rough_fit_graph.png" trans=fade title="粗略拟合 · 低可信度" caption="在严谨物理学眼里，这套拟合根本算不上证据。"']
      },
      {
        before: '笔尖定在纸页末端，脊背悄无声息渗出一层薄凉',
        lines: ['CG_HIDE trans=fade']
      },
      {
        before: '抓过黑色硬壳记录本翻过扉页',
        lines: ['SHOW_PROP prop_obs_log_black img="img/vn/props/prop_obs_log_black.png" title="黑色硬壳观测日志" caption="落款永远写着：可信度：无法判定。" pos=center']
      },
      {
        before: '撕下平整一页用胶纸紧贴在',
        lines: [
          'HIDE_PROP',
          'SCENE renko_room_a trans=fade time="2026/12/04 06:15" place="莲子公寓 · 便签墙"',
          'CHAR renko_a slot=left pose=watch expr=check mood=uneasy flip=0'
        ]
      },
      {
        before: '新的一天悄然升起',
        lines: ['CHAR renko_a pose=idle expr=sad mood=depressed flip=0']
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
      'CHAR maribel_b slot=left pose=coat expr=sad alpha=0.58 motion=enter mood=depressed flip=0'
    ],
    defaultSpeakers: { primary: 4, secondary: 3 },
    speakerOverrides: [
      { match: '今早真冷啊', spk: 16 },
      { match: '辛苦了，黑——赫恩', spk: 12 },
      { match: '进来可以', spk: 3 },
      { match: '米倒多了，放凉浪费', spk: 3 },
      { match: '你手稿里那个怎么也归不了零', spk: 2 },
      { match: '你手稿里那个消不掉的常数', spk: 2 },
      { match: '我来自另一个拥有秘封俱乐部', spk: 2 },
      { match: '在广重号上，莲子按宇宙学观测参数', spk: 2 },
      { match: '这两年我把它锁在抽屉里', spk: 3 },
      { match: '按你转述的粗糙拟合', spk: 3 },
      { match: '门落锁了便用这把', spk: 3 },
      { match: '早饭下次不必故意煮那么多', spk: 2 }
    ],
    cues: [
      {
        before: '回到北门外第三栋三楼的单人房',
        lines: ['SCENE apartment_mailbox_b trans=fade time="2026/12/04 05:25" place="北门外公寓 · 一楼信箱"']
      },
      {
        before: '同一个清晨，相距两条街',
        lines: [
          'SCENE usami_room_b trans=fade time="2026/12/04 06:20" place="北门旧楼五楼 · 宇佐见公寓"',
          'FX_PRESET world_b_cold level=0.8',
          'CHAR maribel_a slot=left pose=nohat expr=worry motion=enter mood=uneasy flip=1',
          'CHAR renko_b slot=right pose=notebook expr=cold motion=enter mood=focused flip=0'
        ]
      },
      {
        before: '次日午后一同前往超市采买',
        lines: ['SCENE usami_market_b trans=fade time="2026/12/05 14:20" place="北门超市 · 冷白货架通道"']
      },
      {
        before: '直到十二月四日入夜',
        lines: ['SCENE usami_room_b trans=fade time="2026/12/04 21:15" place="北门旧楼五楼 · 宇佐见公寓"']
      },
      {
        before: '话音落地，她并没有急着追加任何安慰',
        lines: [
          'CHAR renko_b pose=turn expr=soft mood=gentle flip=0',
          'CHAR maribel_a pose=nohat expr=smile mood=gentle flip=1',
          'SHOW_PROP prop_spare_key_cups img="img/vn/props/prop_spare_key_cups.png" title="黄铜备用钥匙与双人玻璃杯" caption="门落锁了便用这把。早晚对比照还得继续拍。" pos=center'
        ]
      },
      {
        after: '宇佐见步子顿了一顿',
        lines: ['HIDE_PROP']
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
      'CHAR renko_a slot=left pose=idle expr=worry motion=enter mood=uneasy flip=0'
    ],
    defaultSpeakers: { primary: 1, secondary: 4 },
    speakerOverrides: [
      { match: '表一直这么排的呀', spk: 5 },
      { match: '……不好意思，', spk: 13 },
      { match: '你是三〇二室的', spk: 13 },
      { match: '是的，每个月十号按时交租', spk: 4 }
    ],
    cues: [
      {
        before: '窗帘拉严后屋里暗下来',
        lines: [
          'SCENE renko_room_a trans=fade time="2026/12/09 15:10" place="莲子公寓 · 深夜书桌"',
          'CHAR renko_a slot=left pose=pc expr=focus mood=focused flip=0'
        ]
      },
      {
        before: '偏头却瞥见书桌角那只落了灰的实木相框',
        lines: ['SHOW_PROP prop_photo_bike_fade img="img/vn/props/prop_photo_bike_fade.png" title="缺少一只手的合照" caption="离线硬盘里原图完整无缺，相框里的右手却彻底蒸发。" pos=center']
      },
      {
        before: '一声清脆闷响，相框被莲子狠狠反扣',
        lines: ['HIDE_PROP', 'CHAR renko_a pose=frame expr=grip motion=tremble mood=agitated flip=0']
      },
      {
        before: '同一个十二月九日，另一侧的京都刚落完一场冷风',
        lines: [
          'SCENE konbini_b trans=split-world time="2026/12/09 12:20" place="京都深夜便利店"',
          'FX_PRESET konbini_erasure level=0.85',
          'CHAR_HIDE all motion=fade',
          'CHAR maribel_b slot=left pose=coat expr=sad alpha=0.52 motion=enter mood=depressed flip=0'
        ]
      },
      {
        before: '傍晚脱下围裙离开店门',
        lines: ['SCENE apartment_mailbox_b trans=fade time="2026/12/09 18:10" place="北门外公寓 · 三楼楼梯转角"']
      },
      {
        before: '推开三〇二室木门没有开大灯',
        lines: [
          'SCENE merry_room_b trans=fade time="2026/12/09 23:30" place="三〇二室 · 独居公寓"',
          'CHAR maribel_b slot=left pose=pencil expr=smile alpha=0.58 mood=hollow flip=0',
          'SHOW_PROP prop_sketch_front_face img="img/vn/props/prop_sketch_front_face.png" title="第一个正脸" caption="四百页背影之后，晚灯下的第一张微笑正面肖像。" pos=center'
        ]
      },
      {
        before: '同一个十二月九日的入夜',
        lines: [
          'HIDE_PROP',
          'CG cg_10_split_same_night img="img/vn/cg/cg_10_split_same_night.png" trans=split-world title="两个世界的同一夜" caption="左半是第八张鲜红便签与扣下的相框，右半是晚灯下第一张带笑的正脸。"'
        ]
      },
      {
        after: '拼命留住同一份快要消散的痕迹',
        lines: ['CG_HIDE trans=fade']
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
      'SCENE usami_room_b trans=fade time="2026/12/10 01:14" place="北门旧楼五楼 · 宇佐见公寓"',
      'FX_PRESET world_b_cold level=0.8',
      'CHAR_HIDE left motion=fade',
      'CHAR renko_b slot=right pose=notebook expr=cold motion=enter mood=hollow flip=0'
    ],
    defaultSpeakers: { primary: 3, secondary: 4 },
    speakerOverrides: [
      { match: '一点——', spk: 3 },
      { match: '玛艾露贝莉·赫恩小姐', spk: 3 },
      { match: '我住在前面旧楼五楼', spk: 3 },
      { match: '总得有人记着', spk: 3 }
    ],
    cues: [
      {
        before: '起身套上厚外套、换鞋、拾起钥匙',
        lines: [
          'SCENE rooftop_b trans=fade time="2026/12/10 01:32" place="北门公寓 · 七楼天台星空"',
          'FX_PRESET rooftop_geminids level=1',
          'CHAR renko_b slot=right pose=coat expr=rooftop mood=hollow flip=0'
        ]
      },
      {
        before: '沿着楼梯下至五楼之前',
        lines: [
          'SCENE apartment_mailbox_b trans=fade time="2026/12/10 01:55" place="北门第三栋 · 一楼信箱"',
          'FX_PRESET world_b_cold level=0.85'
        ]
      },
      {
        before: '刚打算收回手电离开，楼梯间上方忽然传来',
        lines: [
          'CHAR maribel_b slot=left pose=coat expr=sad alpha=0.45 motion=enter mood=depressed flip=0',
          'CHAR renko_b slot=right pose=camera expr=aim mood=agitated flip=0',
          'SFX camera_shutter',
          'CG cg_11_stairwell_encounter img="img/vn/cg/cg_11_stairwell_encounter.png" trans=fade title="声控灯下的空白楼梯" caption="地砖上没有影子，镜头里只有空荡荡的水泥台阶——孤立耗竭的她正在退场。"'
        ]
      },
      {
        before: '扭开防盗门锁，玄关竟留着一盏昏黄小灯',
        lines: [
          'CG_HIDE trans=fade',
          'SCENE usami_room_b trans=fade time="2026/12/10 02:18" place="北门旧楼五楼 · 宇佐见公寓"',
          'CHAR maribel_a slot=left pose=idle expr=soft motion=enter mood=gentle flip=1',
          'CHAR renko_b slot=right pose=turn expr=soft mood=gentle flip=0'
        ]
      },
      {
        after: '总得有人记着',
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
      'CHAR renko_a slot=left pose=notebook expr=worry motion=enter mood=uneasy flip=0',
      'SHOW_PROP prop_enseki_book img="img/vn/props/prop_enseki_book.png" title="蓝布四册《燕石博物志》" caption="卷三脉动石 · 卷四无题二十二页压痕补录。" pos=center'
    ],
    defaultSpeakers: { primary: 1, secondary: 10 },
    speakerOverrides: [
      { match: '先生。', spk: 1 },
      { match: '贱石之不贱，在有人识之。', spk: 1 },
      { match: '宇佐见同学打扰一下', spk: 10 },
      { match: '两个人。', spk: 1 },
      { match: '那另一位怎么从来没见露过面', spk: 10 },
      { match: '没事儿，兴许是交换留学去了', spk: 10 }
    ],
    cues: [
      {
        before: '深吸一口气，抽开最后那一册蓝布封皮',
        lines: ['HIDE_PROP', 'CHAR renko_a pose=notebook expr=resolve mood=focused flip=0']
      },
      {
        before: '一道道纤细严谨的硬笔压痕顿时在阴影里浮现出来',
        lines: ['SHOW_PROP prop_raking_blank_page img="img/vn/props/prop_raking_blank_page.png" title="低侧光下的卷四压痕" caption="关掉顶灯，手电贴纸面压出低角度侧光，二十二页无墨楷书悄然显影。" pos=center']
      },
      {
        before: '手指微微发颤，继续把低角度侧光移向后半册',
        lines: ['CG cg_cu_12_raking_eye_price img="img/vn/cg/cg_cu_12_raking_eye_price.png" trans=fade title="抽目中之隙" caption="纯物理的纸面阴影，把一行没有墨的古字逼了出来。"']
      },
      {
        before: '铝壳手电差一点从指间滑落',
        lines: ['CG_HIDE trans=fade']
      },
      {
        before: '擦干眼角合上旧抄本按下顶灯',
        lines: ['HIDE_PROP', 'CHAR renko_a pose=idle expr=sad mood=depressed flip=0']
      },
      {
        before: '宇佐见同学打扰一下',
        lines: ['CHAR npc_colleague slot=right pose=npc expr=colleague alpha=0.88 motion=enter mood=gentle flip=1']
      },
      {
        after: '说完便轻轻带上了门',
        lines: ['CHAR_HIDE right motion=fade']
      },
      {
        after: '旧教学楼走廊尽头传来一阵急促的关窗响动',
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
          'CHAR renko_a slot=left pose=pc expr=focus motion=enter mood=focused flip=0',
          'IF_FLAG met_b ch12_knew_3170',
          'JUMP ch12_check_blank',
          '@ch12_knew_3170:',
          'ADD b_trust 10',
          'ADD resolve 8',
          'TEXT 1 "localhost:3170 那头的手稿扉页，居然留着一模一样的献辞。"',
          '@ch12_check_blank:',
          'IF_FLAG read_blank ch12_got_blank',
          'JUMP ch12_check_extra',
          '@ch12_got_blank:',
          'ADD resolve 6',
          'TEXT 1 "低侧光照出的无墨压痕抄下了卷四那段古例，心里总算有了抓手。"',
          '@ch12_check_extra:',
          'IF_FLAG extrapolated ch12_got_extra',
          'JUMP ch12_check_roster',
          '@ch12_got_extra:',
          'ADD resolve 6',
          'TEXT 1 "结合录音波形和刻痕衰减曲线，窗口终于算稳了——十二月十四日凌晨三点十七分。"',
          '@ch12_check_roster:',
          'IF_FLAG cert_roster ch12_got_roster',
          'JUMP ch12_skip_desktop',
          '@ch12_got_roster:',
          'ADD bond 4',
          'TEXT 1 "名录页上那个「留」字，我也顺手记下了。"',
          '@ch12_check_bounce:',
          'IF_FLAG ev_bounce ch12_ev_bounce',
          'JUMP ch12_check_curve',
          '@ch12_ev_bounce:',
          'ADD resolve 6',
          'TEXT 1 "前两封还能收到退信回执，最后那封连对方服务器域都不认了。"',
          '@ch12_check_curve:',
          'IF_FLAG ev_curve ch12_ev_curve',
          'JUMP ch12_skip_desktop',
          '@ch12_ev_curve:',
          'ADD resolve 8',
          'TEXT 1 "刻痕间距收紧的规律量出来了，和卷三里那句十三日刚好对得上。"',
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
      'SCENE enmado_gate_a trans=fade time="2026/12/13 07:40" place="千本阎魔堂 · 古木山门"',
      'FX_PRESET world_b_cold level=0.65',
      'CHAR_HIDE right motion=fade',
      'CHAR renko_a slot=left pose=idle expr=worry motion=enter mood=uneasy flip=0'
    ],
    defaultSpeakers: { primary: 1, secondary: 14 },
    speakerOverrides: [
      { match: '傍晚回来取回', spk: 1 },
      { match: '傍晚。', spk: 14 },
      { match: '外人平日不得翻阅', spk: 14 },
      { match: '底下冷得很', spk: 1 },
      { match: '十八点零二分', spk: 1 }
    ],
    cues: [
      {
        before: '横穿京都的东向巴士',
        lines: ['SCENE rendaino_a trans=fade time="2026/12/13 09:00" place="六道珍皇寺 · 小野篁生井"']
      },
      {
        before: '莲子自背包取出白帽',
        lines: [
          'CHAR npc_monk slot=right pose=npc expr=monk alpha=0.90 motion=enter mood=calm flip=0',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="井边浸染的荷叶帽" caption="六道珍皇寺枯井，白天放入，傍晚取回。" pos=center'
        ]
      },
      {
        before: '随后僧人引她步入藏书院',
        lines: ['HIDE_PROP', 'SHOW_PROP prop_roster_liu img="img/vn/props/prop_roster_liu.png" title="名录末页「留。」" caption="最新一册最后一页空白，备注栏墨迹很新。" pos=center']
      },
      {
        after: '留给谁的呢',
        lines: [
          'HIDE_PROP',
          'CHOICE_START prompt="要在日志与名录的空白条目旁，记下她的名字吗？"',
          '  OPT "在观测日志末页照抄格式，填上「玛艾露贝莉·赫恩」" -> ch13_reg tag="在册关键"',
          '  OPT "保持空白的「留」字，怕写错任何一笔" -> ch13_skip_reg tag="留白"',
          'CHOICE_END',
          '@ch13_reg:',
          'SET_FLAG rendaino_registered',
          'ADD resolve 12',
          'ADD bond 8',
          'TEXT 0 "她没有动寺里的旧册，只在自己的观测日志末页照抄下那一格空白格式，端端正正填上了「玛艾露贝莉·赫恩」。"',
          'JUMP ch13_after_reg',
          '@ch13_skip_reg:',
          'TEXT 0 "她合上名录，决定把那个「留」字留给更确切的时刻。"',
          '@ch13_after_reg:'
        ]
      },
      {
        before: '午后沿寺后陡峭坂道徒步向南',
        lines: [
          'CHAR_HIDE right motion=fade',
          'SCENE toribeno_stele_a trans=fade time="2026/12/13 13:20" place="鸟边野 · 风葬地石碑"'
        ]
      },
      {
        before: '这一回的梦境不再碎裂成三秒残片',
        lines: [
          'SCENE chamber_seam trans=fade time="2026/12/13 15:10" place="长梦感通 · 高雄石室"',
          'FX_PRESET seam_0317 level=0.7',
          'CHAR renko_b slot=right pose=notebook expr=cold motion=enter mood=calm flip=0'
        ]
      },
      {
        before: '四点整回到枯井小室',
        lines: [
          'CHAR_HIDE right motion=fade',
          'SCENE rendaino_a trans=fade time="2026/12/13 16:00" place="六道珍皇寺 · 傍晚取帽"',
          'FX_PRESET world_b_cold level=0.65'
        ]
      },
      {
        before: '末班巴士抵高雄山麓已是五点二十分',
        lines: [
          'SCENE takao_forest_fog trans=fade time="2026/12/13 17:20" place="高雄参道 · 夜雾山路"',
          'FX_PRESET takao_cave level=1',
          'CHAR renko_a slot=left pose=talk expr=resolve mood=focused flip=0'
        ]
      },
      {
        before: '废神社山门早早落了铁链锈锁',
        lines: ['SCENE takao_ruins_above trans=fade time="2026/12/13 18:10" place="高雄废神社 · 夜翻矮墙"']
      },
      {
        before: '背靠东壁席地而坐',
        lines: ['SCENE takao_shrine trans=fade time="2026/12/13 18:18" place="高雄废神社 · 地下石室"']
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
      'SCENE apartment_mailbox_b trans=fade time="2026/12/13 23:45" place="北门第三栋 · 三〇二室外"',
      'FX_PRESET world_b_cold level=0.8',
      'CHAR maribel_b slot=left pose=sketch expr=hollow alpha=0.45 motion=enter mood=depressed flip=0',
      'CHAR renko_b slot=right pose=hold expr=serious motion=enter mood=focused flip=0'
    ],
    defaultSpeakers: { primary: 3, secondary: 2 },
    speakerOverrides: [
      { match: '三点零八分', spk: 3 },
      { match: '快了。', spk: 2 },
      { match: '……梅莉！', spk: 1 },
      { match: '……莲子。', spk: 2 },
      { match: '莲子！”', spk: 2 },
      { match: '等等！', spk: 3 },
      { match: '她早已经被孤立耗到了极限', spk: 3 },
      { match: '……莲子，我看见这一侧的你了', spk: 2 },
      { match: '那不是我！', spk: 1 },
      { match: '还有……那天早上在石室里', spk: 1 },
      { match: '去吧，你的搭档还在等', spk: 3 },
      { match: '那时候可别管什么逻辑', spk: 2 }
    ],
    cues: [
      {
        before: '此时下车吹进凛冽山风',
        lines: [
          'SCENE takao_ruins_above trans=fade time="2026/12/14 00:35" place="高雄废神社 · 双子座流星雨夜"',
          'FX_PRESET takao_cave level=1',
          'CHAR maribel_a slot=left pose=idle expr=serious motion=enter mood=focused flip=1'
        ]
      },
      {
        before: '钻过塌陷主屋后侧窄缝',
        lines: ['SCENE takao_shrine trans=fade time="2026/12/14 03:08" place="高雄废神社 · 地下石室"']
      },
      {
        before: '同一座地下石室的另一侧',
        lines: [
          'CHAR_HIDE all motion=fade',
          'CHAR renko_a slot=left pose=watch expr=check motion=enter mood=focused flip=0',
          'SHOW_PROP prop_watch_mechanical img="img/vn/props/prop_watch_mechanical.png" title="强磁下的机械腕表" caption="电筒耗尽，手机黑屏，唯有防磁游丝还在黑暗里走秒。" pos=center'
        ]
      },
      {
        before: '三点十七分整。',
        lines: [
          'HIDE_PROP',
          'BARS scope',
          'BGM stop fade=500',
          'AMB stop fade=350',
          'WAIT 1100',
          'SCENE chamber_seam trans=split-world time="2026/12/14 03:17" place="高雄石室 · 03:17 冻裂暗镜"',
          'CAM wide',
          'FX_PRESET seam_0317 level=1',
          'SFX pulse',
          'FX_TRIGGER pulse-ring x=0.5 y=0.45 color="#fff6e4" duration=1400 level=0.95',
          'CHAR renko_a slot=left pose=takao expr=mud motion=enter mood=focused flip=0',
          'CHAR maribel_a slot=right pose=idle expr=surprised motion=enter mood=agitated flip=0'
        ]
      },
      {
        before: '紧接着，那堵原本漆黑实心的花岗岩东壁竟骤然像广重号扎进暗夜隧道时的车窗玻璃一样变得半透半映',
        lines: ['CG cg_cu_14_dark_mirror_frost_crack img="img/vn/cg/cg_cu_14_dark_mirror_frost_crack.png" trans=split-world title="暗镜霜裂 · 03:17" caption="竖直窄缝化作一扇夜车窗，霜裂从一点放射开来。"']
      },
      {
        before: '弯腰拾起帽檐微卷的白帽',
        lines: [
          'CG_HIDE trans=fade',
          'CG cg_14_seam_hat_float img="img/vn/cg/cg_14_seam_hat_float.png" trans=fade title="渡界的白色荷叶帽" caption="浸过古井寒气的白帽飘过冻裂暗镜，两侧的学者隔着冰缝郑重颔首。"'
        ]
      },
      {
        before: '变故就在鞋尖刚刚抬起的瞬间猛烈爆发',
        lines: [
          'CG_HIDE trans=fade',
          'FX shake level=0.5',
          'CHAR maribel_b slot=left pose=kneel expr=fading alpha=0.35 motion=tremble mood=depressed flip=0',
          'CHAR renko_b slot=right pose=hold expr=serious motion=step mood=agitated flip=0'
        ]
      },
      {
        before: '重新转回脸面向暗镜深处的莲子',
        lines: [
          'CAM close',
          'CHAR renko_a slot=left pose=breakdown expr=cry motion=lean mood=agitated flip=0',
          'CHAR maribel_a slot=right pose=hold expr=cry motion=enter mood=depressed flip=0'
        ]
      },
      {
        before: '裂口对面，莲子缓缓伸出左手',
        lines: [
          'CHAR renko_a slot=left pose=reach expr=resolve mood=focused flip=0',
          'CHAR maribel_a slot=right pose=hold expr=sad mood=depressed flip=0'
        ]
      }
    ]
  },

  // ── 第 15 章：此前的消失者 ──
  {
    id: 'ch15',
    file: '第15章-此前的消失者.md',
    stageTitle: '第十五章 · 此前的消失者',
    world: 'SEAM',
    init: [
      'BGM ache vol=0.36',
      'STAGE ch15 "第十五章 · 此前的消失者"',
      'SCENE chamber_seam trans=fade time="2026/12/14 04:20" place="高雄石室 · 僵局与立据"',
      'BARS scope',
      'FX_PRESET seam_0317 level=1',
      'CHAR maribel_b slot=left pose=kneel expr=fading alpha=0.40 motion=enter mood=hollow flip=0',
      'CHAR maribel_a slot=right pose=hold expr=sad motion=enter mood=depressed flip=0'
    ],
    defaultSpeakers: { primary: 4, secondary: 2 },
    speakerOverrides: [
      { match: '你回去吧，我留下来', spk: 4 },
      { match: '不行！你留在一个没人接住你', spk: 2 },
      { match: '所以我得趁现在交给你呀', spk: 4 },
      { match: '这本子画了两年多', spk: 4 },
      { match: '抓紧她！', spk: 1 },
      { match: '别怕，我记着你', spk: 3 },
      { match: '六点零五分，要合拢了', spk: 3 },
      { match: '梅莉，抓紧我的手，别管那道线了', spk: 1 },
      { match: '不能再等啦', spk: 2 },
      { match: '梅莉，别——！', spk: 1 },
      { match: '以前总盯着世界的缝隙看', spk: 2 },
      { match: '走吧，回家。', spk: 2 },
      { match: '六点零九分。', spk: 3 }
    ],
    cues: [
      {
        before: '玛艾露贝莉轻声一笑',
        lines: ['SHOW_PROP prop_sketch_front_face img="img/vn/props/prop_sketch_front_face.png" title="第四百零一页 · 戴帽微笑正脸" caption="石墨早压进了纸纤维里，请替我收着。" pos=center']
      },
      {
        before: '抓紧她！',
        lines: [
          'HIDE_PROP',
          'CHAR renko_a slot=left pose=reach expr=resolve motion=enter mood=focused flip=0',
          'CHAR renko_b slot=right pose=pen expr=sign motion=enter mood=focused flip=0'
        ]
      },
      {
        before: '不需要任何古书口诀提醒。宇佐见抛下一切迟疑',
        lines: ['CG cg_cu_15_wrist_caught_full img="img/vn/cg/cg_cu_15_wrist_caught_full.png" trans=flash title="重归掌心" caption="从未有一只手抓得这样死，仿佛整座石室塌下来也不会先松开半分。"']
      },
      {
        before: '别怕，我记着你',
        lines: ['CG_HIDE trans=fade']
      },
      {
        before: '蹲下身把深蓝布脊观察本与灰色硬纸板手稿',
        lines: [
          'CG cg_15_usami_sign_name img="img/vn/cg/cg_15_usami_sign_name.png" trans=fade title="亲笔立据 · 玛艾露贝莉·赫恩" caption="两黑发两金发，宇佐见划去占位符，亲笔写下完整真名并署名见证。"'
        ]
      },
      {
        before: '墨尖在寂静里发出笃定清晰的刮纸声',
        lines: [
          'CG_HIDE trans=fade',
          'SHOW_PROP prop_signed_flyleaf img="img/vn/props/prop_signed_flyleaf.png" title="作为见证的扉页" caption="写下「玛艾露贝莉·赫恩」，背面添上：他日若能相见，请先问彼此的名字。" pos=center'
        ]
      },
      {
        before: '天地间万物褪去颜色',
        lines: [
          'HIDE_PROP',
          'SCENE world_fold_seam trans=split-world time="2026/12/14 06:06" place="双重曝光归位 · 3.17 秒纯白叠影"',
          'SFX pulse',
          'FX_TRIGGER pulse-ring x=0.5 y=0.45 color="#fff6e4" duration=1400 level=0.95',
          'CG cg_15_fold_portrait img="img/vn/cg/cg_15_fold_portrait.png" trans=iris title="抽目中之隙 · 锁死裂口" caption="梅莉抽出眼底那缕霜白细线系死在帽带上，两张错位底片彻底咬归于零。"'
        ]
      },
      {
        before: '低头瞥见袖口紧捏的白色荷叶帽',
        lines: [
          'CG_HIDE trans=fade',
          'SHOW_PROP prop_ribbon_frost_knot img="img/vn/props/prop_ribbon_frost_knot.png" title="霜白线头小结" caption="广重号那夜飘向顶灯的水珠化成的残丝，死死系回了灰粉丝带末端。" pos=center'
        ]
      },
      {
        before: '话音轻落，梅莉指尖轻轻拈向自己眉眼间那缕唯有自己能看见的霜白细丝',
        lines: ['CG cg_cu_15_draw_eye_thread img="img/vn/cg/cg_cu_15_draw_eye_thread.png" trans=fade title="也许不是今天" caption="最后一缕银紫微丝离开睫毛，她的眼瞳沉回温柔的人间色泽。"']
      },
      {
        before: '最后一道尖锐啸叫戛然而止',
        lines: ['CG_HIDE trans=fade']
      },
      {
        before: '如合拢一本厚重旧书',
        lines: [
          'HIDE_PROP',
          'SCENE chamber_seam trans=fade time="2026/12/14 06:09" place="高雄石室 · 止损合拢"',
          'CHAR maribel_b slot=left pose=coat expr=sad alpha=0.72 motion=enter mood=calm flip=0',
          'CHAR renko_b slot=right pose=turn expr=soft motion=enter mood=gentle flip=0'
        ]
      },
      {
        after: '不能再等啦。',
        lines: [
          '@climax_choice:',
          'CHOICE_START prompt="冰缝正在急剧收拢，窗口只剩最后几分钟。"',
          '  OPT "伸手握紧梅莉，带着两边的记录一起跨过白光" -> ch15_proceed_return tag="归返"',
          '  OPT "先在石室桌面亲手完成 03:17 归返仪式" -> climax_ritual_desktop tag="进入仪式桌面"',
          '  OPT "「既然两边都得有人守着——由我过去。」" -> ending_stay_eval tag="镜面交换"',
          'CHOICE_END',
          '@climax_ritual_desktop:',
          'DESKTOP day=13 goal="在高雄石室仪式窗口亲手放回帽子、写下全名并长按石碑 3.17 秒，完成后自动返回现场。" open="ritual" returnLabel="climax_ritual_return"',
          '@climax_ritual_return:',
          'SCENE chamber_seam trans=crt-out time="2026/12/14 06:05" place="高雄石室 · 03:17 裂缝"',
          'BARS scope',
          'FX_PRESET seam_0317 level=1',
          'CHAR renko_a slot=left pose=reach expr=resolve motion=enter mood=focused flip=0',
          'CHAR maribel_a slot=right pose=hold expr=sad motion=enter mood=depressed flip=0',
          'IF_FLAG ritual_choice_stay ending_stay_eval',
          'IF_FLAG ritual_choice_leave ending_fade',
          'IF_FLAG ritual_done climax_ritual_bonus',
          'JUMP ch15_proceed_return',
          '@climax_ritual_bonus:',
          'ADD bond 6',
          'ADD resolve 6',
          'TEXT 0 "帽檐与指温都留在了石头上。她听见石壁深处传来极轻的一声落锁。"',
          '@ch15_proceed_return:'
        ]
      },
      {
        after: '东壁最后一丝缝隙在沉闷声响中彻底闭合归寂',
        lines: [
          'WAIT 700',
          '@ending_eval:',
          'IF_FLAG rendaino_registered eval_truth_check_2',
          'IF_FLAG cert_roster eval_truth_check_2',
          'JUMP eval_good_check',
          '@eval_truth_check_2:',
          'CJUMP desktop_clues GE 3 eval_truth_check_3',
          'IF_FLAG saw_sketchbook eval_truth_check_3',
          'JUMP eval_good_check',
          '@eval_truth_check_3:',
          'CJUMP bond GE 55 eval_truth_check_4',
          'JUMP eval_good_check',
          '@eval_truth_check_4:',
          'CJUMP resolve GE 55 eval_truth_check_5',
          'JUMP eval_good_check',
          '@eval_truth_check_5:',
          'CJUMP b_trust GE 45 eval_truth_go',
          'JUMP eval_good_check',
          '@eval_truth_go:',
          'SET_FLAG ending_branch_truth',
          'JUMP ch16',
          '@eval_good_check:',
          'CJUMP bond GE 50 ending_good_route',
          'JUMP ending_normal',
          '@ending_good_route:',
          'SET_FLAG ending_branch_good',
          'JUMP ch16'
        ]
      }
    ]
  },

  // ── 第 16 章：归途 ──
  {
    id: 'ch16',
    file: '第16章-归途.md',
    stageTitle: '第十六章 · 归途',
    world: 'A',
    init: [
      'BGM tender vol=0.38',
      'STAGE ch16 "第十六章 · 归途"',
      'SCENE takao_shrine trans=iris time="2026/12/14 06:40" place="高雄石室 · 幽暗苏醒"',
      'FX_PRESET takao_cave level=0.75',
      'CHAR renko_a slot=left pose=takao expr=mud motion=enter mood=gentle flip=0',
      'CHAR maribel_a slot=right pose=idle expr=soft motion=enter mood=gentle flip=0',
      'SHOW_PROP prop_ribbon_frost_knot img="img/vn/props/prop_ribbon_frost_knot.png" title="凝霜的小结" caption="灰粉丝带末端紧系着广重号那夜的霜白残丝。" pos=center'
    ],
    defaultSpeakers: { primary: 1, secondary: 2 },
    speakerOverrides: [
      { match: '醒了？走吧', spk: 1 },
      { match: '八点四十二分', spk: 1 },
      { match: '白天哪有星星呀', spk: 2 },
      { match: '……好。', spk: 1 },
      { match: '莲子，你说……燕石', spk: 2 },
      { match: '石头哪有那么金贵', spk: 1 },
      { match: '——然后？', spk: 3 },
      { match: '晚上好。……你的全名', spk: 3 },
      { match: '玛艾露贝莉·赫恩。……你呢', spk: 4 },
      { match: '宇佐见莲子。', spk: 3 },
      { match: '听上去虽然没什么可复算的数据', spk: 3 },
      { match: '对了，我公寓抽屉最深处', spk: 3 },
      { match: '玛艾露——', spk: 3 },
      { match: '五个字念起来太绕口了', spk: 3 },
      { match: '……好呀。那我以后，也叫你莲子吧', spk: 4 },
      { match: '……好呀。', spk: 4 }
    ],
    cues: [
      {
        before: '相互搀扶着沿三十余级湿滑石阶',
        lines: [
          'HIDE_PROP',
          'SCENE takao_ruins_above trans=fade time="2026/12/14 06:56" place="高雄山腰 · 破晓金线"',
          'FX_PRESET morning_light level=0.85'
        ]
      },
      {
        before: '山脚头班巴士乘客寥寥',
        lines: [
          'SCENE train_morning trans=fade time="2026/12/14 08:42" place="归途 · 晨光列车"',
          'FX_PRESET morning_light level=1',
          'SFX wind_chime'
        ]
      },
      {
        before: '这副景象分明与初坠异境那天早晨如出一辙',
        lines: ['CG cg_18_morning_wrist img="img/vn/cg/cg_18_morning_wrist.png" trans=fade title="晨光与手腕" caption="世界严严实实，可腕骨上那只沾着铅笔灰的手是热的。"']
      },
      {
        before: '回到京都后的几日',
        lines: [
          'CG_HIDE trans=fade',
          'SCENE renko_room_a trans=fade time="2026/12/15 16:00" place="莲子公寓 · USAMI-PC 与便签墙"',
          'CHAR renko_a slot=left pose=pc expr=focus mood=gentle flip=0',
          'SHOW_PROP prop_notes_envelope img="img/vn/props/prop_notes_envelope.png" title="封存十二张便签的信封" caption="从最早那张「她存在。」算起，十二张便签一张也没扔。" pos=center'
        ]
      },
      {
        before: '午后并肩走过三条大桥',
        lines: [
          'HIDE_PROP',
          'SCENE sanjo_bridge_a trans=fade time="2026/12/16 14:20" place="三条大桥 · 冬日鸭川"',
          'IF_FLAG held_hand_train ch16_cb_hand',
          'IF_FLAG grabbed_wrist ch16_cb_wrist',
          'JUMP ch16_cb_done',
          '@ch16_cb_hand:',
          'TEXT 2 "夜车上你握着我手的时候，可比现在凉多了。"',
          'TEXT 1 "那是空调冷。……以后出门记得戴手套。"',
          'JUMP ch16_cb_done',
          '@ch16_cb_wrist:',
          'TEXT 2 "石室里你抓得我手腕都青了一圈。"',
          'TEXT 1 "……总比没抓到强。"',
          '@ch16_cb_done:'
        ]
      },
      {
        before: '入夜部室里电暖炉低声嗡鸣',
        lines: [
          'SCENE clubroom_a trans=fade time="2026/12/16 19:20" place="秘封俱乐部 · 部室"',
          'FX_PRESET clubroom_sunset level=0.8',
          'CHAR maribel_a slot=right pose=nohat expr=smile mood=gentle flip=0',
          'CHAR renko_a slot=left pose=idle expr=smile mood=gentle flip=0'
        ]
      },
      {
        after: '垂落的灰粉丝带刚好擦过微温的衣领',
        lines: ['IF_FLAG ending_branch_good ending_good_finish']
      },
      {
        before: '而在那场凌晨六点十七分的东壁合拢之后',
        lines: [
          'SCENE usami_room_b trans=split-world time="2026/12/14 21:15" place="北门旧楼五楼 · 宇佐见公寓"',
          'FX_PRESET world_b_cold level=0.72',
          'CHAR_HIDE all motion=fade',
          'CHAR renko_b slot=right pose=turn expr=soft motion=enter mood=gentle flip=0',
          'SHOW_PROP prop_signed_flyleaf img="img/vn/props/prop_signed_flyleaf.png" title="参数归零后的见证" caption="宇宙学边界余量归零，扉页却留着亲笔签名与背面那行圆润小字。" pos=center'
        ]
      },
      {
        before: '深夜九点过后，宇佐见照常启动终端重新核算那套基于宇宙学观测参数的私有模型',
        lines: ['CG cg_cu_16_zero_convergence_witness img="img/vn/cg/cg_cu_16_zero_convergence_witness.png" trans=fade title="归零与见证" caption="进度条尽头跳出的 0.000000，世界线彻底收束。"']
      },
      {
        before: '从纯粹物理意义上讲，这篇卡了两年多的手稿再无发表价值',
        lines: ['CG_HIDE trans=fade']
      },
      {
        before: '披上黑色大衣携带那本厚实素描本',
        lines: [
          'HIDE_PROP',
          'SCENE empty_classroom_b trans=fade time="2026/12/14 22:05" place="汤川纪念馆 · 空自习室"'
        ]
      },
      {
        before: '东山低空之上，天狼星冷冽耀眼',
        lines: [
          'SCENE konbini_street_night_b trans=fade time="2026/12/14 22:28" place="京大北门街角 · 冬夜便利店外"',
          'FX_PRESET rooftop_geminids level=0.7',
          'CHAR renko_b slot=right pose=sketchbook expr=offer motion=enter mood=gentle flip=0',
          'CHAR maribel_b slot=left pose=street expr=smile alpha=1 motion=enter mood=gentle flip=0'
        ]
      },
      {
        before: '宇佐见在两步开外稳稳刹住步子',
        lines: [
          'CG cg_16_north_gate_meet img="img/vn/cg/cg_16_north_gate_meet.png" trans=fade title="微光初遇 · 北门冬夜" caption="东山天狼星下，宇佐见递出旧素描本，两人第一次当面互报姓名。"'
        ]
      },
      {
        before: '从那晚以后，汤川纪念馆顶楼',
        lines: [
          'CG_HIDE trans=fade',
          'SCENE kyoto_street_b trans=fade time="2026/12/20 20:15" place="鸭川矮堤 · 初雪夜行"',
          'FX snow key=sn_end layer=front level=0.45 count=38 wind=0.2 color="#eef6ff"',
          'CHAR renko_b slot=right pose=turn expr=soft mood=gentle flip=0',
          'CHAR maribel_b slot=left pose=street expr=smile alpha=1 mood=gentle flip=0'
        ]
      },
      {
        before: '翌日晚间，宇佐见真把那顶留着褪色灰粉丝带',
        lines: [
          'FX_OFF sn_end fade=400',
          'SCENE usami_room_b trans=fade time="2026/12/21 21:00" place="北门旧楼五楼 · 白色荷叶帽与登记表"',
          'AMB stop fade=2200',
          'BGM finale vol=0.52 fade=4200 loop=1',
          'SHOW_PROP prop_hat_white img="img/vn/props/prop_hat_white.png" title="抽屉深处的白色荷叶帽" caption="与另一侧部室柜中那顶遥遥相望；社团登记表上落着「秘封俱乐部」。" pos=center'
        ]
      },
      {
        before: '远处高架上恰有一列夜行电车隆隆驶向暗沉天际',
        lines: ['CG cg_cu_16_snow_hat_new_hifuu img="img/vn/cg/cg_cu_16_snow_hat_new_hifuu.png" trans=fade title="新秘封俱乐部 · 启程" caption="属于她们的冒险，才刚刚开始。"']
      },
      {
        before: '同一顶白色荷叶帽',
        lines: [
          'CG_HIDE trans=fade',
          'HIDE_PROP',
          'CJUMP b_trust GE 58 ch16_b_high_trust',
          'JUMP ch16_b_normal_end',
          '@ch16_b_high_trust:',
          'SET_FLAG b_epilogue_bright',
          '@ch16_b_normal_end:',
          'SCENE clubroom_a trans=fade time="2026/12/21 23:52" place="秘封俱乐部 · 一静一动"',
          'AMB stop fade=1200',
          'FX_PRESET clubroom_sunset level=0.8',
          'CHAR renko_a slot=left pose=idle expr=smile motion=enter mood=gentle flip=0',
          'CHAR maribel_a slot=right pose=idle expr=soft motion=enter mood=gentle flip=0'
        ]
      }
    ]
  }
];

module.exports = { SPEAKERS, CHAPTERS };
