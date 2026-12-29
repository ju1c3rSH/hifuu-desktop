'use strict';

function lastLog(state) {
  if (!state.logs.length) return null;
  const l = state.logs[state.logs.length - 1];
  return l.text.split('\n')[0].slice(0, 60);
}

function editedMemory(state) {
  const df = state.edits && state.edits.dont_forget;
  if (!df) return null;
  const lines = df.split('\n').map(s => s.trim()).filter(Boolean);
  return lines[lines.length - 1] ? lines[lines.length - 1].slice(0, 60) : null;
}

const PENCIL_APPENDIX = '\n\n（纸边有一行极淡的铅笔字，像很多年前写的：\n「燕石虽贱，枕之梦通；人亦如是，录之则存。」）';
const RESTORED_APPENDIX = '\n\n（回收站是空的。那三个文件回到原位置，修改日期仍是 2026/12/09 03:00。系统没有解释。）';
const HONESTY_APPENDIX = '\n\n（你的整本观测日志里，每一条落款都写着「无法判定」。最后一页，你在落款下面又补了一行：「但我记录了。」）';

const ENDINGS = {
  'E-BAD': {
    tier: 'BAD ENDING',
    title: '未登记的空白',
    epilogueMode: 'bad_empty',
    text(state) {
      if (state.ritual && state.ritual.choice === 'stay') {
        return `你在输入框里打完了那个名字，又按着退格键，一个字母一个字母地删干净。

窗口开的时候没有声音。你跨过去，像走进一间开着白日光灯的房间。回头的时候，原本的桌子上还亮着屏幕，上面有一封没寄出去的草稿。

这边的桌面是灰色的。没有壁纸，没有开始菜单，任务栏上只有一只时钟。

时钟停在 03:17。

你坐下来，新建一个空白记事本，想了很久，打下第一行：

「她存在。」

—— 这一次，换你留在没有人的那一侧。`;
      }
      if (state.ritual && (state.ritual.hat || state.ritual.name || state.ritual.holdMax > 0) && state.ritual.choice !== 'leave') {
        return `06:17。

窗口不是“关上”的，是“变淡”的。像一张纸被水泡过，字还在，墨已经散进纸纹里。

你按在石碑上的那只手，先感觉到的是冷。没有牵引，没有回声。她站在缝的对侧，隔着一条已经不再算缝的东西，对你做了一个口型。

你看懂了。她说的是“来不及了”。

上午，你独自坐早班电车回京都。路过部室门前时，门牌换成了「储物间」。你站在门口想了一会儿，想不起自己原本打算和谁一起推开这扇门。

系统提示：「磁盘清理已完成。释放空间 3.17 GB。」`;
      }
      return `你没有动手。

这不是一个决定。决定需要动作，而你只是坐在椅子上，看着任务栏时钟从 03:17 走到 06:17。

04:40 的时候，屏幕保护程序自己亮了一次。05:12 的时候，硬盘轻响了一声。
06:17，冬晨的灰光照进来，显示器玻璃上什么都照不出来。

系统提示：「磁盘清理已完成。释放空间 3.17 GB。」

桌面上只剩一个文件夹：秘封俱乐部。里面是空的。你点开「入部届.txt」，上面写着「構成員数：1」。你盯了那个数字三秒，关掉了窗口——这很合理，大学里本来就没有两个人的社团。`;
    },
    epilogue(state) {
      if (state.ritual && state.ritual.choice === 'stay') {
        return '2026/12/14 03:17。桌面已切换为经典灰白主题，无法更改。';
      }
      return '2026/12/14 06:40。桌面已整理。秘封俱乐部（空）。';
    }
  },

  'E-NORMAL': {
    tier: 'NORMAL ENDING',
    title: '完整地少一块',
    epilogueMode: 'normal',
    text(state) {
      const l = lastLog(state);
      return `03:17:03。

窗口闪了一下，像有人在门外把吸顶灯拉灭又拉亮。

你先感觉到的是重量。那顶白色荷叶帽从缝里滚出来，落在你脚边，丝带还是你系的那个结。接着是她——她抓住你的手腕跌回这一侧，膝盖撞在碎石地上，浑身透凉，像刚从深井里捞上来。

下山的早班电车上，天已经亮透了。她低头看自己握着窗框的手，又望向大楼与天空贴在一起的边际：

“没有线了。”她说，“世界严严实实的。”

你下意识抬头找天狼星，却在晴空里什么也没找见。你低头看了一眼表：“二十点——啊，原来已经早上了。”

她愣了一下，轻轻按住帽檐：“以后报时，看着我报。”

“……好。”

回到公寓，你开机，在地址栏里敲下 localhost:3170。

「无法显示网页。」

你又敲了一遍。还是一样。那份灰皮手稿，那行「献给那个我记不起名字的人」，你一页也没有存下来。另一边的那个人，会在哪个深夜对着一个消不掉的常数，独自皱眉呢。

你关掉浏览器。梅莉在你身后的床上睡着了，帽子盖在脸上。${l ? '\n（观测日志里的最后一行还留在那儿：' + l + '）' : ''}`;
    },
    epilogue() {
      return '2026/12/14 06:40。她回来了。只是回收站里那张坏掉的头像，变成了一片零字节的白。';
    }
  },

  'E-GOOD': {
    tier: 'GOOD ENDING',
    title: '没有做出选择的我',
    epilogueMode: 'good',
    text(state) {
      const l = lastLog(state);
      const mem = editedMemory(state);
      return `03:17:03。

裂缝张开的时候，你隔着三十厘米的光，看见了另一侧石室里的“你”。

白大褂，车钥匙，腋下夹着一份灰皮稿子，影子在地上黑实清晰。你忽然明白，没有梅莉的宇佐见并不是“更好”，只是没有做出选择。

“我这十三天什么都数过了。”你对着裂缝说，声音发抖，“刻痕，秒数，台阶，心跳……数到最后才发现，少一个人，怎么凑都凑不齐。”

对面站着另一个金色短发、几乎透明的身影。她把一本四百页的素描本抱在胸口，轻轻说：“你回去。我留下来。”

你们没有办法把她一起带回来，也找不到制度上的名录替她担保。她替你守住了那一侧的空房间，和那个记不起名字的人。

清晨六点四十分，早班电车穿过鸭川。梅莉的眼睛再也看不见天地间的接缝了。你看着表报错了时间——“二十点——啊，原来已经早上了。”

“以后报时，看着我报。”

“……好。”${l ? '\n（日志末行：' + l + '）' : ''}${mem ? '\n（你在「别忘.txt」末尾留下的那句话还在：' + mem + '）' : ''}`;
    },
    epilogue() {
      return '2026/12/14 06:40。两把椅子都在。抽屉里的帽子安静躺着。';
    }
  },

  'E-TRUTH': {
    tier: 'TRUTH ENDING',
    title: '在册：枕石之梦',
    epilogueMode: 'truth',
    text(state) {
      const l = lastLog(state);
      const mem = editedMemory(state);
      return `03:17:03。

你一个字一个字地敲下全名——「玛艾露贝莉·赫恩」。

窗口没有立刻打开。它先暗了一下，像有谁在很远的地方，把两本不同世界的账本摊在同一张桌上对数：

六道珍皇寺的深井里，浸过水的那顶帽子替她占下了莲台野名录末尾那个「留」字；
便利店微光下攒了四百页背影的素描本，末尾压着第一张笑起来的正脸；
还有那本不打算发表的灰皮手稿——在「献给那个我记不起名字的人」背面，多了一行铅笔小字：
「他日若能相见，请先自报姓名。——秘封俱乐部。」

物证、名录与题辞三处咬上了齿。世界依然不必记住她的名字，却再也不能在账上写下“从未存在”。

梅莉把一缕夜露缠在帽檐丝带上，抓紧你的左手腕跃回这一侧。

清晨八点四十二分的电车上，大楼与天空严严实实地贴在一起。她的边界视觉消失了，也许要过几个月，也许不会回来——可她低头看着你握住她手腕的手，嘴角轻轻弯起来。

你报错了表上的时间：“二十点——啊，原来已经早上了。”
“以后报时，看着我报。”
“……好。”

同一时刻的另一侧，时空悖论像退潮般抹平了违和的过往，唯独抽屉里的白帽、四百页素描本与那本灰皮手稿静静留存。深夜宇佐见重算基于宇宙学观测参数的边界闭合值，屏幕第一次跳出了干净的 0.000000——世界线已经收束了。手稿不再需要作为异常论文发表，却成了她与玛艾露贝莉结识、将其锚定在人间的唯一见证。

她合上电脑走向北门冬夜便利店门外，天狼星冷冽高悬。两人交换了姓名，此后顶楼那把空椅不再空着。寒风细雪的鸭川畔，玛艾露贝莉第一次觉得身边有了能稳稳傍依、互相支持的依靠。宇佐见停顿两秒，忽然轻轻问她：
“五个字念起来太绕口了。以后我叫你‘梅莉’，可以吗？”

“……好呀。那我以后，也叫你莲子吧。”

翌日晚间，宇佐见取出抽屉深处那顶白色荷叶帽戴在搭档头上，并在空置教室的社团登记表上端端正正填下五个字：「秘封俱乐部」。远处夜行列车隆隆掠过天际——也许在别的夜色与起雾的车窗后，仍有孤单的玛艾露贝莉或其他濒临消失的旅人等待回应。

一顶帽子，两个世界。对于宇佐见与她的梅莉而言，属于秘封俱乐部的冒险，才刚刚开始。${l ? '\n\n（你的观测日志末行：' + l + '）' : ''}${mem ? '\n（你改写过的记忆还留在纸上：' + mem + '）' : ''}`;
    },
    epilogue() {
      return '2026/12/14 06:40。晨光落在桌面。回收站里多了一枚安静的空白索引。';
    }
  }
};

function decideEnding(state) {
  const r = state.ritual || {};
  if (r.choice === 'stay' || r.choice === 'leave') return 'E-BAD';
  const ritualOk = !!(r.hat && r.name && r.name.trim().length > 0 && r.holdMax >= 3170);
  if (!ritualOk) return 'E-BAD';

  const f = state.flags || {};
  const full = /玛艾露贝莉[·・.]?赫恩/.test(r.name) && r.name.replace(/\s/g, '').length >= 5;
  const hasMirror = !!(f.ev_page3170 && f.cert_title);
  const noteKept = f.note_kept !== false;

  if (state.evCount >= 5 && f.cert_roster && f.cert_title && f.read_blank && full && noteKept) {
    return 'E-TRUTH';
  }
  if (hasMirror && state.evCount >= 4 && noteKept) {
    return 'E-GOOD';
  }
  return 'E-NORMAL';
}

function renderEnding(id, state) {
  const def = ENDINGS[id] || ENDINGS['E-BAD'];
  let text = def.text(state);
  if (state.flags.restored && (id === 'E-GOOD' || id === 'E-TRUTH')) text += RESTORED_APPENDIX;
  if (state.flags.all_logs_unknown && id !== 'E-BAD') text += HONESTY_APPENDIX;
  if (state.flags.read_blank && id !== 'E-BAD') text += PENCIL_APPENDIX;
  const sentCount = Array.isArray(state.imSent) ? state.imSent.length : 0;
  if (id !== 'E-BAD' && sentCount > 0) {
    const label = id === 'E-TRUTH' ? '已读' : '已送达';
    text += `\n\n（秘封通信里，你这十三天发出去的 ${sentCount} 条消息，状态从「未送达」变成了「${label}」。）`;
  }
  return {
    id,
    tier: def.tier,
    title: def.title,
    text,
    epilogue: def.epilogue(state),
    epilogueMode: state.ritual && state.ritual.choice === 'stay' ? 'bad_stay' : def.epilogueMode
  };
}

module.exports = { ENDINGS, decideEnding, renderEnding };
