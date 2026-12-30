# 《秘封·平行世界：残留》特写 CG 补充提示词集 v3.1

> 本文档为 **v3.1 剧情精修版** 新增的 **10 张特写 / 微距插入 CG** 提示词独立手册，不覆盖原有 [场景与立绘提示词集-v3.0.md](file:///F:/hifuu-desktop/docs/场景与立绘提示词集-v3.0.md)。  
> 所有资产目标规格统一为 **`1920×1080`（16:9）PNG**，落盘目录为 `public/img/vn/cg/`，生成完成后可按文末接线表插入 [story_directing.js](file:///F:/hifuu-desktop/scripts/story_directing.js)。

---

## 一、全局统一前缀与负面词

### `[CU_CG_PREFIX]`（所有特写 CG 提示词前统一拼接）
```text
masterpiece, high-craft Japanese visual novel insert CG, cinematic macro close-up photography-inspired anime illustration, 1920x1080 16:9 widescreen, tactile physical realism (paper fibers, dried fountain-pen ink, condensation, frost crystals, wool weave, brushed metal, warm tungsten and cool fluorescent bounce light), shallow depth of field, delicate painterly shading, atmospheric storytelling, clean composition with subtle lower breathing room for dialogue box, no UI, no watermarks
```

### `[CU_NEGATIVE]`（通用负面词）
```text
UI elements, dialogue box, speech bubble, subtitles, watermark, signature, logo, magic circle, glowing purple rune, ultraviolet light, fantasy portal, neon cyberpunk, chibi, deformed hands, extra fingers, distorted text, garbled kanji, lens flare overload, overly saturated colors, plastic 3D render
```

---

## 二、四角色视觉一致性锁定表

| 角色代号 | 所属世界 | 发型与帽饰 | 服装特征 | 标志性物件与影迹规则 |
| :--- | :---: | :--- | :--- | :--- |
| **莲子** (`renko_a`) | A 世界 | 棕色齐肩短发（bob），黑色圆帽配白色丝带结 | 深色披肩式冬季短外套、白领衬衫 | 机械腕表、黑色硬壳观测日志 |
| **梅莉** (`maribel_a`) | A 世界 | 微卷金色短发，白色荷叶边睡帽配褪色灰粉丝带（末端凝霜小结） | 浅丁香紫针织开衫 / 连衣裙 | 瞳色偏紫灰；第 15 章付出代价后逐渐褪去边界异色反光 |
| **宇佐见** (`renko_b`) | B 世界 | 棕色齐肩短发（**室内不戴黑帽**，室外穿黑色羊毛冬大衣） | 深蓝/炭灰简约学院冬装、围巾 | 深蓝布脊观察日记、银色钢笔、物理草稿纸 |
| **玛艾露贝莉** (`maribel_b`) | B 世界 | 微卷金色短发（**第 16 章终幕戴帽前均无帽**） | 深色冬季厚大衣与素色围巾 | 磨毛牛皮纸四百页铅笔素描本；第 15 章前影迹半透明/断裂，第 15 章后与第 16 章终幕影子完整连续 |

---

## 三、v3.1 新增 10 张特写 CG 提示词清单

### 1. `cg_cu_01_cosmological_317.png` — 宇宙学参数 `3.17` 残余草稿
- **资产路径**：`public/img/vn/cg/cg_cu_01_cosmological_317.png`
- **对应章节与剧情**：第 01 章 · 广重号夜行列车餐桌（引入“观测宇宙参数余量 `3.17`”核心伏笔）
- **镜头与光影**：俯拍斜 35° 微距；冷青车窗反光与暖琥珀顶灯交叠；起雾玻璃与怀表形成纵深。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], oblique top-down macro close-up on a dark wooden table inside a late-night Japanese train car (Hiroshige express). A slightly crumpled cream calculation draft sheet rests under warm dim amber overhead lamp light; neat handwritten cosmological equations and graphs lead to a circled penciled residual number "3.17" in graphite, beside a vintage brass-and-steel mechanical pocket watch and a sharpened wooden pencil. To the left, a condensation-fogged train window reflects blurred passing night city lights and faint cold blue glow. Rich paper grain, realistic ink pressure, quiet melancholic scientific mood.
```

**中文提示词**
```text
高完成度日系视觉小说插入特写 CG，1920×1080（16:9），广重号夜行列车深色木质餐桌俯拍微距。暖琥珀色昏暗顶灯照亮一张微微起皱的米白计算草稿纸，纸上整齐手写着宇宙学参数演算公式，铅笔重重圈出一个残余数值「3.17」；旁侧放着一只复古金属机械怀表与削尖的木杆铅笔。画面左侧是起雾的车窗，倒映着飞掠而过的城市夜灯与冷青色反光。强调纸张纤维、石墨反光与安静孤寂的夜行科学氛围。
```

---

### 2. `cg_cu_03_seamless_eyes_ache.png` — 严丝合缝的冬城与失焦眼眸
- **资产路径**：`public/img/vn/cg/cg_cu_03_seamless_eyes_ache.png`
- **对应章节与剧情**：第 03 章 · 留观病房/窗边清晨（初尝边界视觉消失前的空洞与“无隙世界”压迫感）
- **镜头与光影**：极近景眼眸与窗玻璃双重倒影；冷白晨光，低饱和灰青色阶。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], extreme close-up side-angle shot of a young woman's pale violet-grey eye pressed close to a cold hospital windowpane on a crisp winter morning (Maribel A-side, wavy blonde bob strands framing cheek, hint of white ruffled cap ribbon edge). Reflected across her iris and the spotless glass is a rigidly neat, completely seamless modern Kyoto winter cityscape—concrete rooftops, straight utility poles, pale grey sky, zero cracks or glowing seams. Subtly tired lower eyelid, cool diffused daylight, quiet hollow disorientation, fragile bittersweet realism.
```

**中文提示词**
```text
极近景侧面特写 CG，1920×1080（16:9）。冬日清晨，微卷金色短发少女（梅莉，颊边可见一缕发丝与白色荷叶帽灰粉丝带边缘）轻靠在冰凉的留观病房玻璃窗前，焦点落在她略显疲惫的紫灰色眼眸上。干净玻璃与虹膜共同倒映着严丝合缝、整齐冰冷的京都冬日街景——混凝土屋顶、笔直电线杆、苍白灰空，没有任何裂痕或光缝。冷白漫射晨光，呈现空洞而脆弱的微苦氛围。
```

---

### 3. `cg_cu_05_isolated_diagnosis.png` — 孤立信封、静音手机与半擦光缝
- **资产路径**：`public/img/vn/cg/cg_cu_05_isolated_diagnosis.png`
- **对应章节与剧情**：第 05 章 · 玛艾露贝莉独居公寓（无人陪她“瞎闹”、被家人孤立至崩溃的静物叙事）
- **镜头与光影**：桌面低角度静物特写；冷蓝窗影斜切桌面，台灯关闭，只有灰白日光。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], low-angle quiet still-life close-up across a cramped solitary apartment desk in chilly winter afternoon light (no lamp on, cold pale slate-blue window shadows stretching across wood). Center-left lies an open worn kraft-paper thick sketchbook showing pencil drawings of faint glowing horizon seams that have been vigorously half-erased with rubber shavings scattered around the page. Right side holds an unopened white clinical hospital envelope stamped discreetly with a blank seal and a face-down cold dark smartphone screen with zero notifications. A worn pencil stub sits untouched beside eraser crumbs. Deep emotional loneliness and quiet suppression.
```

**中文提示词**
```text
低角度静物特写 CG，1920×1080（16:9）。冬日午后冷清的独居公寓书桌，台灯未开，冷灰蓝色的窗框斜影铺过旧木桌面。画面偏左摊开一本磨毛的牛皮纸厚素描本，铅笔画出的微弱地平线光缝被橡皮用力擦掉了一半，纸面散落着橡皮屑；右侧是一封未拆封的白色医院诊察信封与屏幕朝上却漆黑无通知的冷清手机，旁侧躺着一截短铅笔头。极度克制、寂静而压抑的孤独感。
```

---

### 4. `cg_cu_08_rough_fit_graph.png` — 「可信度：低」的粗略拟合手绘曲线
- **资产路径**：`public/img/vn/cg/cg_cu_08_rough_fit_graph.png`
- **对应章节与剧情**：第 08 章 · 莲子公寓书桌（用谦逊坦诚的“不怎么可信的粗略拟合”替代强行玄学解释）
- **镜头与光影**：微距俯斜拍；台灯暖光聚焦方格草稿纸，红笔圈注，桌角可见透明三角尺与黑硬壳本。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], tight angled close-up on a warm tungsten-lit desk covered with neatly taped graph paper. A hand-drawn rough linear scatter plot connects scattered graphite data dots along a shaky dashed trend line annotated cleanly with small tick marks around "13s" and "03:17"; beside it, a red ballpoint pen circles a concise handwritten Japanese/Chinese-style scientific note reading roughly "低" (low confidence, rough fit). A clear plastic triangular ruler, a black hardcover notebook corner, and Renko's fingers resting lightly on the margin holding the red pen enter the frame. Authentic late-night student research texture, humble honesty, warm dust motes in lamp glow.
```

**中文提示词**
```text
暖黄台灯聚焦的书桌俯斜微距 CG，1920×1080（16:9）。方格草稿纸上用铅笔手绘着一张略显粗糙的散点拟合折线图，虚线趋势线旁标着细小刻度「13s」与「03:17」；一只圆珠红笔刚刚在角落圈注「可信度：低（粗略拟合）」的简短笔迹（留白处理以防文字错乱）。透明三角尺、黑色硬壳记录本一角与莲子轻压纸边的指尖入画。真实温暖的深夜工科生研究质感。
```

---

### 5. `cg_cu_12_raking_eye_price.png` — 侧掠强光下的古籍凹痕
- **资产路径**：`public/img/vn/cg/cg_cu_12_raking_eye_price.png`
- **对应章节与剧情**：第 12 章 · 读出古籍代价（**物理掠射阴影显影**，严禁出现紫外线/发光符文）
- **镜头与光影**：贴纸面 10° 极低角度掠射光；单束暖白手电斜打泛黄厚宣纸，靠压痕阴影显出字迹。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], ultra-low 10-degree raking-angle macro close-up skimming across the textured fibers of an aged yellowed thread-bound Japanese folklore manuscript lying open on a dusty wooden desk. A single narrow beam of warm-white halogen flashlight sweeps horizontally from the left edge, casting crisp microscopic physical shadows across blind-embossed blank paper indentations where ancient calligraphy was pressed into the page without ink. Absolutely NO glowing ink, NO magic runes, NO purple ultraviolet light—purely realistic paper fiber relief, dust particles floating in the flashlight cone, and tense archival discovery atmosphere.
```

**中文提示词**
```text
贴近纸面 10° 极低角度掠射微距 CG，1920×1080（16:9）。积灰旧木桌上摊开一册泛黄的线装古籍，一束暖白手电光从左侧贴纸横扫而过，完全依靠真实的纸张压痕起伏与极细微物理阴影，让原本看似空白的纸页浮现出模糊凹刻古字轮廓。绝对禁止任何发光符文、紫光灯或魔法阵效果——纯物理质感、光束浮尘与屏息发现的紧张气氛。
```

---

### 6. `cg_cu_14_dark_mirror_frost_crack.png` — 暗镜夜车窗与银白霜裂
- **资产路径**：`public/img/vn/cg/cg_cu_14_dark_mirror_frost_crack.png`
- **对应章节与剧情**：第 14 章 · 高雄石室 `03:17`（具象化的“暗镜车窗 / 双重曝光霜裂”裂口概念）
- **镜头与光影**：冷银与墨黑高对比；潮湿岩壁缝隙化作深邃列车夜窗，玻璃内叠映出两道模糊人影与放射性冰裂。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], haunting cinematic close-up inside a damp dark stone subterranean chamber at 03:17 AM. A narrow vertical fissure in wet mossy limestone transforms organically into the concrete image of a dark-mirror night train window pane—obsidian glass streaked with delicate crystalline silver frost cracks radiating from a single focal point. Layered softly inside the double-exposure reflection of the black glass are two ghostly overlapping silhouettes facing each other across parallel cold light rails, faint breath fog misting the lower corner. No portal swirl, no neon plasma—poetic, tactile glass frost and cold moonlight realism.
```

**中文提示词**
```text
极具氛围感的幽暗特写 CG，1920×1080（16:9）。凌晨 03:17 潮湿昏暗的地下石室内，青苔石壁上的竖直窄缝具象化为一扇宛如夜行列车黑镜般的车窗玻璃——墨黑镜面上从一点放射出细腻如霜花的银白冰裂纹路。玻璃双重曝光的幽微倒影里，隐约叠映着隔窗相对的两道剪影与若隐若现的冷白铁轨反光，下沿凝着淡淡雾气。绝无夸张传送门或霓虹闪电，保留写实冰裂玻璃的冷冽诗意。
```

---

### 7. `cg_cu_15_wrist_caught_full.png` — 紧握消散手腕，实体重归指尖
- **资产路径**：`public/img/vn/cg/cg_cu_15_wrist_caught_full.png`
- **对应章节与剧情**：第 15 章高潮 · 宇佐见牢牢抓住正在透明消散的玛艾露贝莉手腕
- **镜头与光影**：双人手部与袖口斜向张力特写；冷暗石地衬底，从苍白半透明渐变为温暖真实肤色与清晰阴影。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], dramatic diagonal close-up focusing tightly on two interlocking hands and winter coat sleeves over a cold wet stone chamber floor. On the right, Usami's determined pale hand emerging from a dark navy wool coat cuff firmly grips the slender wrist of Maribel B-side on the left, whose fingertips and cuff begin slightly translucent and pale like fading mist before turning solid, warm, and crisp again right where Usami's thumb presses against her pulse. Tiny silver frost motes dissolve off the sleeves into warm golden bounce light, conveying desperate human anchoring and sudden relief. Accurate natural hand anatomy, expressive grip tension.
```

**中文提示词**
```text
极具戏剧张力的斜构图双手特写 CG，1920×1080（16:9）。冰冷潮湿的石室地面上方，右侧宇佐见伸出深蓝羊毛大衣袖口，坚决而用力地一把攥住左侧玛艾露贝莉纤细的手腕。玛艾露贝莉原本边缘微弱透明、如雾气般濒临消散的指尖与袖口，正从宇佐见拇指按住脉搏的位置重新化为温热真实的血肉实体，细小银霜微粒消散在一点渐起的暖金反光中。强调准确自然的手部结构与“把人抓回来”的生死锚定感。
```

---

### 8. `cg_cu_15_draw_eye_thread.png` — 抽目中之隙，最后一缕微光
- **资产路径**：`public/img/vn/cg/cg_cu_15_draw_eye_thread.png`
- **对应章节与剧情**：第 15 章代价 · 梅莉闭眼献出边界视觉，交代“也许不是今天，也许不是明天”的微苦质感
- **镜头与光影**：极近景侧颜与瞳孔特写；最后一缕极细淡银紫微丝从睫毛边轻轻抽离飞向画外裂缝，眼中留驻温柔人间的暖灰反光。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], poignant extreme close-up portrait of Maribel A-side's profile (wavy blonde bob hair, white ruffled mobcap with faded dusty-pink ribbon). Her eyes are half-closed in calm, gentle resolve; a single ultra-delicate gossamer thread of pale silver-violet light drifts away from her lashes toward the dark crystalline crack off-frame to the left, fading cleanly into the quiet air. As the ethereal glint departs, her iris settles back into warm, soft, ordinary human amber-grey reflection. Subtle cool tears catching faint dawn rim light, delicate bittersweet tranquility—not tragic horror, quietly hopeful loss.
```

**中文提示词**
```text
极尽温柔微苦的侧颜特写 CG，1920×1080（16:9）。梅莉（A 侧，微卷金色短发，白色荷叶帽配褪色灰粉丝带）半垂着眼帘，神情平静而坚定。最后一缕极细如游丝般的淡银紫微光从她睫毛边缘缓缓抽离，飘向画左暗处即将合拢的霜裂；随着异色微光离去，她的眼瞳渐渐沉回柔和温暖的普通人间色泽。泪光映着极淡拂晓轮廓光，传达出“也许不是今天，也许不是明天”的淡淡怅惘与安宁。
```

---

### 9. `cg_cu_16_zero_convergence_witness.png` — `0.000000` 归零报表与亲笔扉页见证
- **资产路径**：`public/img/vn/cg/cg_cu_16_zero_convergence_witness.png`
- **对应章节与剧情**：第 16 章 · 宇佐见书桌（宇宙学闭合余量归零，灰色手稿作为“见证”被珍藏）
- **镜头与光影**：清晨柔暖冬阳斜照书桌；打印纸表格与磨旧灰封手稿扉页并置，氛围明朗而余韵悠长。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], warm peaceful morning close-up on a tidy wooden university desk bathed in crisp golden winter sunlight through venetian blinds. On the left lies a crisp printed cosmological calculation sheet showing a neat column converging cleanly to a highlighted result reading "0.000000". Resting gently beside it on the right is a treasured worn grey clothbound manuscript opened to its flyleaf, bearing clean fountain-pen signature lines and a small pale blue ribbon bookmark; a silver fountain pen and a steaming ceramic mug of morning coffee sit slightly out of focus behind. Quiet intellectual closure and tender permanence.
```

**中文提示词**
```text
清晨暖阳斜照的书桌特写 CG，1920×1080（16:9）。百叶窗筛下的金色冬日晨光洒在整洁的木质书桌上。左侧摊着一张清晰的宇宙学参数打印报表，末端收敛结果醒目停在「0.000000」；右侧并排放置着一本被仔细珍藏的灰色布面旧手稿，翻开的扉页上留有钢笔亲笔签名与一枚淡蓝丝带书签，虚化的背景里是一支银色钢笔与冒着微弱热气的马克杯。沉静、释然、带着被时间留住温度的见证感。
```

---

### 10. `cg_cu_16_snow_hat_new_hifuu.png` — 雪夜戴帽与「秘封俱乐部」登记表
- **资产路径**：`public/img/vn/cg/cg_cu_16_snow_hat_new_hifuu.png`
- **对应章节与剧情**：第 16 章闭环终幕 · 宇佐见首次轻唤“梅莉”后为她戴上白帽，填妥新社团登记表，窗外远处夜车驶过
- **镜头与光影**：暖室灯光与窗外深蓝雪夜双色温；前景桌角社团表与戴帽双手形成前后景呼应，远处高架列车微光拉丝。
- **状态**：⬜ 待生成

**English Prompt**
```text
[CU_CG_PREFIX], heartwarming wide close-up composition inside a cozy dimly lit winter apartment overlooking the Kyoto night skyline. In the softly sunlit-amber foreground on the lower desk corner rests a freshly filled club registration form with a black fountain pen beside crisp dark ink strokes representing a newly formed club seal/title. Midground focus captures Usami's gentle hands carefully placing a clean white ruffled mobcap with a faded dusty-pink ribbon onto the wavy blonde hair of Maribel B-side (smiling warmly up in slight three-quarter profile, finally home beside someone she trusts). Through the dark glass window behind them, delicate winter snowflakes drift across a distant elevated night train streaking softly along the horizon between dark rooftops and faint glowing sky seam. Nostalgic closed-loop promise of a new adventure just beginning.
```

**中文提示词**
```text
温暖而极具闭环宿命感的终幕特写 CG，1920×1080（16:9）。暖灯柔和的冬夜公寓窗前，前景桌角摆放着一张刚刚填妥、墨迹犹新的社团登记表（留有「秘封俱乐部」手写位）与一支黑色钢笔；中景焦点落在宇佐见温柔的双手上，她正把那顶留着褪色灰粉丝带的白色荷叶帽轻轻戴在玛艾露贝莉微卷的金色短发上，刚被唤作「梅莉」的少女微微仰起脸，眼中泛起踏实安稳的笑意。窗外深蓝雪夜里细雪飘落，远处高架上一列夜行电车拖着微弱灯痕驶向天际，楼宇与夜空之间仍留有一线极淡的微光。属于她们的冒险，才刚刚开始。
```

---

## 四、`story_directing.js` 即插即用接线参考表

> 图片生成并部署至 `public/img/vn/cg/` 后，只需将对应行插入 [story_directing.js](file:///F:/hifuu-desktop/scripts/story_directing.js) 的对应章节 `cues`，再运行 `node scripts/build_story_script.js` 重新编译即可。

| 序号 | 文件名 | 章节 | 建议 `before` 锚点（关键词） | 插入指令示例 |
| :---: | :--- | :---: | :--- | :--- |
| 1 | `cg_cu_01_cosmological_317.png` | `ch01` | 广重号餐桌 / 3.17 草稿演算处 | `CG cg_cu_01_cosmological_317 img="img/vn/cg/cg_cu_01_cosmological_317.png" trans=fade title="残余常数 3.17"` |
| 2 | `cg_cu_03_seamless_eyes_ache.png` | `ch03` | 留观病房清晨望向无隙冬城处 | `CG cg_cu_03_seamless_eyes_ache img="img/vn/cg/cg_cu_03_seamless_eyes_ache.png" trans=fade title="严丝合缝的清晨"` |
| 3 | `cg_cu_05_isolated_diagnosis.png` | `ch05` | 玛艾露贝莉独居回忆被孤立处 | `CG cg_cu_05_isolated_diagnosis img="img/vn/cg/cg_cu_05_isolated_diagnosis.png" trans=fade title="无人应答的素描本"` |
| 4 | `cg_cu_08_rough_fit_graph.png` | `ch08` | 简单粗略拟合 13→3.17 图表处 | `CG cg_cu_08_rough_fit_graph img="img/vn/cg/cg_cu_08_rough_fit_graph.png" trans=fade title="粗略拟合 · 低可信度"` |
| 5 | `cg_cu_12_raking_eye_price.png` | `ch12` | 侧光掠过古籍凹痕处 | `CG cg_cu_12_raking_eye_price img="img/vn/cg/cg_cu_12_raking_eye_price.png" trans=fade title="抽目中之隙"` |
| 6 | `cg_cu_14_dark_mirror_frost_crack.png` | `ch14` | 石壁化作暗镜车窗与霜裂处 | `CG cg_cu_14_dark_mirror_frost_crack img="img/vn/cg/cg_cu_14_dark_mirror_frost_crack.png" trans=split-world title="暗镜霜裂 · 03:17"` |
| 7 | `cg_cu_15_wrist_caught_full.png` | `ch15` | 宇佐见攥住玛艾露贝莉手腕处 | `CG cg_cu_15_wrist_caught_full img="img/vn/cg/cg_cu_15_wrist_caught_full.png" trans=flash title="重归掌心"` |
| 8 | `cg_cu_15_draw_eye_thread.png` | `ch15` | 梅莉边界视觉淡去、微苦独白处 | `CG cg_cu_15_draw_eye_thread img="img/vn/cg/cg_cu_15_draw_eye_thread.png" trans=fade title="也许不是今天"` |
| 9 | `cg_cu_16_zero_convergence_witness.png` | `ch16` | 而在那场凌晨六点十七分的东壁合拢之后 | `CG cg_cu_16_zero_convergence_witness img="img/vn/cg/cg_cu_16_zero_convergence_witness.png" trans=fade title="归零与见证"` |
| 10 | `cg_cu_16_snow_hat_new_hifuu.png` | `ch16` | 翌日晚间，宇佐见真把那顶留着褪色灰粉丝带 | `CG cg_cu_16_snow_hat_new_hifuu img="img/vn/cg/cg_cu_16_snow_hat_new_hifuu.png" trans=fade title="新秘封俱乐部 · 启程"` |

> 切换离开每张特写 CG 时，紧随下一段 `before` 锚点添加 `CG_HIDE trans=fade` 即可平滑退场。
