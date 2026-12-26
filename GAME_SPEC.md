# GAME_SPEC — 《秘封·平行世界：残留》技术规格

> 供实现与内容撰写共用。**改动此文件前先确认代码已同步。**
> 运行环境：Node.js ≥ 18，零外部依赖（只用 `http`/`fs`/`crypto` 内置模块）。

---

## 1. 目录结构

```
hifuu-desktop/
  package.json
  server/
    index.js            # HTTP 服务 + 静态资源 + API 路由 + SSE
    state.js            # 会话状态、存档、动作分发
    content.js          # 内容聚合：按天数/flags 过滤出 files/mails/sites/ims
    content/
      days/day00.js     # 序章（11/30）
      days/day01.js … day13.js
      sites.js          # 所有虚构网页的 HTML
      im.js             # 秘封通信系统的历史聊天记录（按天倒序恢复）
    actions/
      imActions.js      # im.send / im.seen / im.rename
  public/
    index.html
    audio/
      ui/*.wav          # Kenney Interface Sounds (CC0)
      amb/rain.mp3      # 雨声环境循环 (CC-BY 4.0)
      bgm/*.mp3         # 5 首配乐 (CC-BY 4.0)
    fonts/lxgw/         # 霞鹜文楷屏幕版 (OFL 1.1)
    img/gen/            # 场景与物件照片（含 v1.2 除籍异变照与重绘素描）
    css/xp.css
    js/data/credits.js  # 片尾字幕与致谢数据
    js/ui/icons.js      # 全部图标（内联 SVG data-uri）
    js/ui/wm.js         # 窗口管理器
    js/ui/audio.js      # 三通道音频系统
    js/ui/desktop.js    # 桌面图标 Pointer 拖动、网格、键盘导航、晨间便条
    js/ui/overlays.js   # XP 托盘气泡、对话框、过场、逐段结局与片尾字幕
    js/apps/im.js       # 秘封通信
    js/apps/*.js        # 其余桌面应用
  scripts/smoke.js      # API 与静态资源冒烟脚本
  data/                 # 运行时生成：saves/<sid>.json
```

---

## 2. 内容数据结构

### 2.1 日模块 `server/content/days/dayNN.js`

```js
module.exports = {
  day: 1,
  date: '2026/12/01',
  weekday: '火',
  files: [ /* File */ ],
  mails: [ /* Mail */ ],
  sites: [ /* Site */ ],   // 可选
  ims:   [ /* Im */ ],     // 可选
  onEnter: {               // 可选：进入这一天时系统推送的通知（右下角气泡）
    title: '新邮件',
    text: '1 封未送达报告',
    sound: 'notify'
  },
  ambience: 'rain',        // 可选：'rain'（第 3/9/11/12 天启用雨声循环）
  morningNote: '……',       // 可选：第 1–13 天桌面晨间便条（手写横格纸，可折叠）
  interlude: {             // 可选：结束当天时播放的专属过场（第 0–12 天）
    stamp: '23:10',
    lines: ['…', '…']
  }
};
```

### 2.2 File

```js
{
  id: 'p01',                          // 全局唯一
  path: 'C:/我的文档/刻痕/IMG_0001.jpg',  // 见 §2.6 路径约定
  name: 'IMG_0001.jpg',
  kind: 'image',                      // image|text|audio|pdf|folder|unknown
  icon: 'photo',                      // 图标名，见 §2.7；省略则按 kind 推断
  day: 2,                             // 第几天起可见
  size: 1_842_112,                    // 字节，仅显示
  mtime: '2026/12/01 21:04',          // 显示用
  hidden: false,                      // true 时需在资源管理器「显示隐藏文件」才可见
  content: { /* 见 §2.3 */ }
}
```

### 2.3 content 按 kind

**text** —— `content: { text: '正文…' }`，可被记事本编辑（编辑结果写入 state.edits[id]）。

**image** ——

```js
content: {
  kind: 'notch',        // notch（刻痕照）| room（室内照）| sketch（素描）| object（物件照）
  caption: '2026/11/30 17:41  高雄',
  seed: 4137,           // 噪点/纹理的随机种子
  notchA: 0.215,        // notch 专用：左侧刻痕横坐标（0–1）
  notchB: 0.518,        // notch 专用：右侧刻痕横坐标
  answer: 12.0,         // notch 专用：正确答案（秒）
  lines: 6              // sketch 专用：线条密度
}
```

> `notch` 类图片进入「测量模式」：玩家把两条竖直辅助线拖到两根刻痕上，客户端把 `d = |x2-x1|` 发给服务端。
> 服务端校验 `|d - (notchB-notchA)| ≤ 0.025`，通过则记录 `answer`。

**audio** —— `content: { duration: 13, seed: 88, caption: '2026/11/30 17:39  高雄·地下' }`
客户端画出波形与播放头，**不加载任何音频文件**；「播放」超过 12.4 秒会触发一次极轻的低频震动（WebAudio 合成）。

**pdf** —— `content: { pages: [ { title:'卷一', body:'…' } ], blank: false }`
渲染成扫描页：米色纸、宋体正文、页脚「燕石博物志·卷一」。`blank:true` 的页只显示一条极淡的铅笔笔迹。

**folder** —— `content: null`

**unknown** —— `content: { hex: '00 00 00 …' }`，显示为十六进制转储，可被命令行 `type` 读取。

### 2.4 Mail

```js
{
  id: 'm01',
  day: 1,
  kind: 'bounce',      // in（收件）| bounce（退信）| sent（已发送，玩家发的）
  from: 'Mail Delivery Subsystem <MAILER-DAEMON@hifuu.example>',
  to: 'usami@kyoto-u.example',
  subject: '未送达: 致玛艾露贝莉',
  date: '2026/12/01 01:12',
  body: '多行正文，纯文本，`\n` 换行',
  evidence: 'bounce'   // 可选：阅读后置位对应证据
}
```

### 2.5 Site

```js
{
  url: 'http://www.kyoto-u.ac.jp/clubs',
  title: '京都大学 文化系サークル連合',
  day: 1,
  evidence: null,          // 可选
  html: `<html>…</html>`   // 自包含，内联样式；站内跳转用 <a data-href="http://…">
}
```

### 2.6 路径约定

- 桌面图标：`桌面/<name>`
- 文档：`C:/我的文档/<子目录>/<name>`
- 系统：`C:/WINDOWS/Temp/<name>`
- 备份盘：`D:/备份/<name>`
- 回收站为虚拟目录，由 `state.trash` 生成，不写 path。

### 2.7 图标名

`folder` `text` `photo` `audio` `pdf` `unknown` `hat` `book` `note` `log` `cmd` `ie` `mail` `im` `computer` `recycle` `floppy` `app`

---

## 3. 状态 `state`

```js
{
  sid, slot: 1,
  day: 0,                     // 0 = 序章 11/30
  clock: '2026/11/30 23:47',  // 显示用基准
  read: {},                   // fileId/mailId/siteUrl -> true
  measured: { p01: 12.0 },    // 测量成功记录
  edits: {},                  // fileId -> 玩家改写后的正文
  logs: [ { t:'2026/12/03 02:10', text:'…', conf:'unknown'|'known' } ],
  notes: [ '她存在。' ],       // 桌面便签
  trash: [ { id, name, from } ],
  restored: [],               // 已从静态回收站还原的文件 id
  sentMails: [],              // 玩家发送的邮件（退信记录）
  imSent: [],                 // 秘封通信单向留言 { date, t, day, text }
  imAlias: null,              // 当天联系人重命名 { day, text }
  flags: {},                  // 见 §3.1
  ritual: { hat:false, name:'', holdMax:0, done:false, choice:null },
  fog: { active:false, count:0 },
  endings: [],                // 已见结局 id
  createdAt, updatedAt
}
```

### 3.1 flags / evidence 键（引擎与内容共用，不得自造）

| 键 | 置位时机 | 含义 |
|---|---|---|
| `ev_curve` | 13 张刻痕全部测完 | 证据① 脉冲曲线 |
| `ev_rec` | 录音播放至 12.4s 以上 | 证据② 十三秒 |
| `ev_bounce` | 读完 3 封退信 | 证据③ 除籍（记录层） |
| `ev_page3170` | 访问 localhost:3170 并读手稿 | 证据④ 另一个我 |
| `ev_sketch` | 在查看器里对闪现画面按「截图」 | 证据⑤ 素描本 |
| `cert_roster` | 访问蓮台野名录页 | 登记：制度 |
| `cert_title` | 读到手稿扉页 | 登记：文本 |
| `extrapolated` | 观测日志点「外推」成功 | 12/14 03:17 已算出 |
| `fog_on` | 第 4 天自动 | 遗忘发作机制开启 |
| `met_b` | 首次打开 localhost:3170 | 剧情门 |
| `restored` | 从回收站还原过文件 | 结局追加段 |
| `read_blank` | 读完卷四空白之页 | 隐藏行 |
| `chose_stay` | 仪式中选「我过去」 | E-D |

### 3.2 动作 API

`POST /api/act` body `{ type, payload }` → `{ ok, state, world?, msg?, result? }`

| type | payload | 行为 |
|---|---|---|
| `read` | `{id}` | 标记已读；置位该内容声明的 flag/evidence |
| `mail.read` | `{id}` | 同上 |
| `measure` | `{id, d}` | 校验刻痕间距；通过则写入 measured |
| `log.add` | `{text, conf}` | 追加观测日志 |
| `log.extrapolate` | — | 需 13 个测量值；返回曲线与 03:17 |
| `edit` | `{id, text}` | 保存记事本改动 |
| `note.add` / `note.del` | `{text}` / `{i}` | 桌面便签 |
| `trash` | `{id}` | 移入回收站 |
| `restore` | `{id}` | 还原 |
| `visit` | `{url}` | 浏览器访问（记录 + 置位） |
| `shot` | `{id}` | 截图保存（用于闪现） |
| `cmd` | `{line}` | 命令行；返回 `result.output` |
| `ping` | `{host}` | 返回延迟文本；`127.0.0.1` 在 day≥7 时出现 3.17ms |
| `day.advance` | — | 进入下一天；返回新 world |
| `ritual.hat` | — | 帽子入缝 |
| `ritual.name` | `{name}` | 写入名字 |
| `ritual.hold` | `{ms}` | 记录最长按住时长 |
| `ritual.finish` | — | 判定结局 |
| `ritual.choice` | `{choice:'return'|'stay'|'leave'}` | 仪式分歧 |
| `im.send` | `{text, t}` | 秘封通信单向留言；day<9 返回 `pending`，day≥9 返回 `rejected` |
| `im.seen` | `{day}` | 标记某日恢复的聊天记录已读 |
| `im.rename` | `{alias}` | 第 12 天起名牌空白时临时重命名联系人（仅当日有效） |
| `reset` | `{slot}` | 新游戏 |

---

## 4. 结局判定（服务端，4 结局）

```js
if (choice === 'stay' || choice === 'leave')              → E-BAD
else if (!hat || !name.trim() || holdMax < 3170)          → E-BAD
else if (evCount >= 5 && cert_roster && cert_title
         && read_blank && fullName && noteKept)           → E-TRUTH
else if (ev_page3170 && cert_title && evCount >= 4
         && noteKept)                                     → E-GOOD
else                                                      → E-NORMAL
```

附加段落（非独立结局）：`read_blank` 追加铅笔字；`restored`（E-GOOD / E-TRUTH）追加回收站归位；`all_logs_unknown` 追加观测诚实注记；`imSent.length > 0`（非 E-BAD）追加秘封通信状态回响（E-TRUTH 为「已读」，其余「已送达」）。

---

## 5. 固定内容清单（跨文件引用，不得改动 id 与数值）

| id | path | 天数 | 说明 |
|---|---|---|---|
| `dont_forget` | `桌面/别忘.txt` | 0 | 序章开场信 |
| `hat` | `桌面/hat.svg` | 0 | 白色荷叶帽，仪式锚点 |
| `chat_log` | `C:/我的文档/秘封俱乐部/聊天记录.txt` | 1 | 仅保留 11/29 导出段，其余 1,204 条由「秘封通信」逐日恢复 |
| `room01`/`room02` | `C:/我的文档/秘封俱乐部/部室_0N.jpg` | 1 | 空椅子、窗 |
| `p01`…`p13` | `C:/我的文档/刻痕/IMG_000N.jpg` | 2/5/8 | 见下表 |
| `rec1130` | `C:/我的音乐/1130_1739.wav` | 2 | 13 秒 |
| `dream1203` `dream1212` | `桌面/梦_1203.txt` `桌面/梦_1212.txt` | 3/12 | 自动写下 |
| `book1` `book4` | `C:/我的文档/秘封俱乐部/燕石_卷一.pdf` `燕石_卷四.pdf` | 5/11 | |
| `temp317` | `C:/WINDOWS/Temp/3.17` | 11 | 3170 字节 |

刻痕 13 张的 `answer`（秒），必须逐一对齐：

| id | answer | 投放日 |
|---|---|---|
| p01 | 12.0 | 2 |
| p02 | 11.0 | 2 |
| p03 | 10.0 | 2 |
| p04 | 9.0 | 5 |
| p05 | 8.0 | 5 |
| p06 | 7.0 | 5 |
| p07 | 6.0 | 8 |
| p08 | 5.0 | 8 |
| p09 | 4.5 | 8 |
| p10 | 4.0 | 8 |
| p11 | 3.6 | 8 |
| p12 | 3.2 | 8 |
| p13 | 3.17 | 8 |

`notchA/notchB` 由客户端对齐用，由内容作者给定（0.08–0.92 之间，两点差 ≥0.12）。

---

## 6. 文案纪律（对内容作者）

1. **屏幕外无叙事。** 不写"她想起了…"，只写她能看见的东西。情绪靠事实排列。
2. **系统提示是冷的。** `该项目已不存在。` `无法连接到服务器。`
3. **梅莉（A）的台词只有过去时。** 只出现在 `chat_log` 与 `im` 的历史记录里，时间戳一律早于 2026/11/29 23:59。
4. **莲子写日志的语气**：精确、报时间、爱用「逻辑上」；落款永远是「可信度：无法判定」。
5. **正文术语分层**（世界观 §10）：梅莉用「界线／接缝」；莲子用「边界／界面」；医疗文书用「知觉边界障碍」。「境界」一词不出现在任何界面文案里。
6. **3.17 只准出现在**：测量结果、ping 延迟、手稿常数。别处一律写实精度（如 23:47、13 秒、03:17 仅仪式当天）。
7. **不要写脸。** 照片描述里没有五官。
8. 单封邮件 150–400 字；单个网页 200–600 字；一篇手稿页 300–600 字；聊天记录一条 ≤40 字。
