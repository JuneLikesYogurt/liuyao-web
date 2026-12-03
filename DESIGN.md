# DESIGN.md

> 三枚旧铜钱置于一页可交互的东方出版物中央，信息像眉批、题签与观爻笺一样沿纸页边缘自然生长。

## 1. Visual Theme & Atmosphere

**Style**: 新中式东方编辑设计 + 古籍出版物 + 数字仪式长卷  
**Keywords**: 宣纸、旧印刷、留白、非对称、题签、拓印、旧铜、克制  
**Tone**: 安静、神秘、雅致、有重量；不是 SaaS 后台、米白换肤、国潮游戏或仿古网页  
**Feel**: 像打开一页仍可继续书写和投掷的术数手稿。

**Interaction Tier**: L2 流畅交互，趣味集中在起念、按住、投掷、落爻和成卦。  
**Dependencies**: CSS Animations + IntersectionObserver + Three.js 单一铜钱场景；不使用 GSAP、Lenis 或全站 WebGL。

产品名固定为“三钱六掷”。品牌图形为三枚相连方孔钱的“三钱印”。导航保留，但 PC 是纸页索引，手机是底部书页签，不使用常规导航条或胶囊。

## 2. Color Palette & Roles

```css
:root {
  --bg: #f2eee4; --bg-rgb: 242, 238, 228;
  --surface: #f7f3e9; --surface-rgb: 247, 243, 233;
  --surface-alt: #e7e1d5; --surface-alt-rgb: 231, 225, 213;
  --paper-warm: #eee6d7; --paper-warm-rgb: 238, 230, 215;
  --border: #d8d3c7; --border-rgb: 216, 211, 199;
  --border-strong: #b8b09f;
  --text: #263033; --text-rgb: 38, 48, 51;
  --text-secondary: #5f6662;
  --text-tertiary: #7d817b;
  --accent: #b63a2b; --accent-rgb: 182, 58, 43;
  --accent-hover: #913126;
  --gold: #b28745; --gold-rgb: 178, 135, 69;
  --gold-hover: #76502d;
  --success: #3f7466;
  --error: #b42318;
  --warning: #9a6a32;
}
```

**Color Rules:**

- 背景不使用纯白；宣纸米白承担全页底色，绢灰只用于纸页层次。
- 墨色承担正文和爻线，旧铜用于铜钱与主要动作，朱砂只用于印章、动爻和当前状态。
- 不使用亮黄色、电商金、鲜艳橙色、蓝紫渐变或大面积红色。
- 所有组件颜色引用变量，不在组件内硬编码色值。

## 3. Typography Rules

```css
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=LXGW+WenKai&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;600;700&display=swap');

:root {
  --font-heading: "Noto Serif SC", "Songti SC", SimSun, serif;
  --font-body: "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-accent: "LXGW WenKai", KaiTi, serif;
  --font-data: "IBM Plex Mono", "Noto Sans SC", ui-monospace, monospace;
}
```

| Role | Font | Desktop | Mobile | Weight | Line Height |
|---|---|---:|---:|---:|---:|
| Product display | Noto Serif SC | 52-92px | 48px | 500 | 1.02 |
| Question / H1 | Noto Serif SC | 20-34px | 17-24px | 500 | 1.6 |
| Section H2 | Noto Serif SC | 18-24px | 18-22px | 500-600 | 1.45 |
| Body / controls | Noto Sans SC | 15-16px | 14-16px | 400-500 | 1.7 |
| Ritual label | LXGW WenKai | 13-18px | 12-16px | 400 | 1.7 |
| Number / date | IBM Plex Mono | 10-66px | 9-32px | 400-500 | 1.2 |

**Typography Rules:**

- 主标题和所问使用宋体，正文与操作使用清晰黑体，题签只短句使用文楷。
- 日期、`01 / 06`、编号与状态使用等宽体并启用 tabular numerals。
- 铜钱“開元通寶”使用独立 Canvas 矢量钱文，不作为普通网页文字。
- 中文正文行高不低于 1.7；不使用负字距或全站书法字体。
- 标题不使用渐变、发光或文字阴影；层级由字号、位置、方向和留白建立。

## 4. Component Stylings

### Paper-index Navigation

```css
.nav-link {
  min-height: 44px;
  border-inline-start: 1px solid var(--border);
  border-radius: 0;
  background: transparent;
  color: var(--text-secondary);
}
.nav-link:hover { background: rgba(var(--gold-rgb), .055); color: var(--text); }
.nav-link:active { background: rgba(var(--gold-rgb), .11); }
.nav-link:focus-visible { outline: 2px solid var(--gold); outline-offset: -3px; }
.nav-link[aria-current="page"] { box-shadow: inset 0 2px 0 var(--gold); }
.nav-link[aria-disabled="true"] { opacity: .45; pointer-events: none; }
```

### Tally-style Primary Button

```css
.ritual-action {
  min-height: 52px;
  border: 0;
  border-block: 1px solid var(--gold);
  border-radius: 0;
  background: rgba(var(--gold-rgb), .07);
  color: var(--text);
}
.ritual-action:hover { background: rgba(var(--gold-rgb), .16); transform: translateY(-1px); }
.ritual-action:active { transform: translateY(1px); }
.ritual-action:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
.ritual-action:disabled { opacity: .46; cursor: not-allowed; transform: none; }
```

### 爻象笺条与结果栏

六爻自下而上生成。浮动笺条消失后，新爻才进入结果区，结果区用细虚线连接六个节点，爻位横排显示为「上、五、四、三、二、一」。已得爻以实心圆区分，并显示爻线与阴阳动静。桌面结果区在右侧，手机在摇卦按钮下方。

### Manual Ledger

手动录入使用独立的「录爻册」布局，避免大面积表单卡片。起卦时间作为题记横线，六爻按初、二、三、四、五、上的真实次序纵向排列；每行由两位编号、爻位和无边框选择项组成。右上角 `00 / 06` 即时计数，六爻齐全后“录毕观卦”才可用。选择爻象只更新当前行和计数，不重绘整页。

### Fields

输入使用纸页横线，不使用白色圆角框。Hover 加深细线，Focus 使用旧铜双线，Error 使用朱砂文字与单线；Disabled 降低墨色但保持内容可读。

### Status / Seal

当前爻由朱砂小字与实心节点共同表达。成卦印使用小型方印，禁止大面积庆祝层、粒子爆炸或游戏结算界面。

## 5. Layout Principles

**Container:**

- 核心起卦场使用全宽纸页，左右内边距 `clamp(28px, 4vw, 72px)`。
- 铜钱始终占据视觉中心，不因结果或辅助信息移动。
- 所问位于左上眉批区；`01 / 06` 和爻位位于右上；六爻进度栏位于右侧。
- 手动模式保留左上所问眉批，录爻册位于右侧编辑区；移动端改为所问在上、录爻册在下的单列长卷。
- 不采用“顶部导航 + 居中表单 + 左右两张卡片”。

```css
.ritual-field { position: relative; min-height: calc(100dvh - 102px); }
.ritual-center { position: absolute; inset: 0; }
.coin-canvas { position: absolute; inset: 17% 10% 21% 25%; }
.cast-results { position: absolute; right: calc((var(--ritual-divider-end) - var(--ritual-page-gutter) - var(--cast-result-width)) / 2); bottom: 31%; }
```

背景使用程序化低对比纤维、颗粒和轻微色差；不直接复用参考图中的纹理、水印、建筑或插画。

## 6. Depth & Elevation

| Level | Treatment | Use |
|---|---|---|
| Paper | 无阴影，纸张色差与细线 | 页面主体、导航、表单 |
| Object | 柔和扩散投影 | 三枚铜钱 |
| Overlay | 轻边框 + 中等阴影 | 必要对话框、Toast |

- 铜钱保留厚度，但使用哑光漫反射，不使用镜面高光。
- 卡片圆角不超过 6px；核心起卦页原则上不使用卡片。
- 不使用大面积 backdrop blur、玻璃拟态、浮动白卡或发光边框。
- Three.js 接影平面必须大于可见铜钱活动范围，让柔和阴影自然消散，不能出现矩形截断边缘。

## 7. Animation & Interaction

**Motion Philosophy**: 缓慢但不拖沓，有重量、有因果；阅读区安静，只有投掷事件短暂活起来。  
**Tier**: L2 克制版。

### Signature Moments

1. 产品名分两行缓慢显现，Logo 三钱依次轻落一次。
2. 按住 620ms：铜钱向心收拢、轻微下沉，操作条积蓄墨色。
3. 松手：三钱以 0/70/140ms 错峰翻转，约 1.12 秒落定。
4. 落定：纸面出现少量尘点；对应爻线以拓印方式显现。
5. 爻象笺条停留后淡出，新爻归入结果区，自初爻向上累积。
6. 第六爻完成：小型朱砂印落下，主操作切换为“观卦”。

Pointer move 仅在桌面铜钱舞台启用，并用 `requestAnimationFrame` 节流。Three.js 场景只有一处。移动元素不使用 blur。

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
  .coin-cursor, .coin-particle { display: none !important; }
}
```

## 8. Do's and Don'ts

### Do

- 用留白、细线、纸张色差和元素关系组织内容。
- 让三枚铜钱始终成为起卦页第一视觉焦点。
- 让六爻自下而上归入六爻进度栏，同时保留可读文字结果。
- PC 和手机都保留一级导航，但设计成纸页索引。
- 保证按钮至少 44×44px，键盘也能按住和释放摇卦。
- 每枚铜钱使用不同旧铜色、磨损纹理和静止角度。
- 所有动画支持 reduced motion，状态变化不依赖动画才能理解。
- 保留现有草稿、六次投掷、手动录入和结果跳转逻辑。

### Don't

- ❌ 不使用左右两张大卡片或常规后台双栏。
- ❌ 不把参考图简化为米白背景加金色按钮。
- ❌ 不使用纯白背景、胶囊导航或大量圆角矩形。
- ❌ 不把铜钱做成卡通图标、塑料金币或镜面金属。
- ❌ 不让六爻进度栏遮挡铜钱、主操作或移动端底部导航。
- ❌ 不让版面虚线、节点路径或纸纹覆盖在铜钱画布之上。
- ❌ 不使用全局钱币光标、连续粒子尾迹或炫光。
- ❌ 不滥用竖排和书法体，正文必须清晰。
- ❌ 不使用参考图里的具体图案、文字、建筑、仙鹤或水印。
- ❌ 不牺牲触控面积、对比度或键盘可访问性追求艺术感。
- ❌ 不让一次投掷动画超过约 1.2 秒。

## 9. Responsive Behavior

| Name | Width | Key Changes |
|---|---:|---|
| Wide Desktop | ≥1440px | 全页仪式场；所问左上、计数右上、六爻进度栏右侧 |
| Desktop | 981-1439px | 保持中央三钱，压缩边缘批注和六爻进度栏宽度 |
| Tablet | 681-980px | 铜钱仍居中，隐藏次要竖排边注 |
| Mobile | ≤680px | 单列长卷；铜钱模式为所问、三钱、摇卦操作、六爻进度栏；手动模式为所问、录爻册、操作区 |

**Touch Targets:** minimum 44×44px。  
**Collapsing Strategy:** 手机不缩放桌面画面。六爻进度栏随页面排在摇卦按钮后，底栏导航保持固定；三钱场景约占首屏 42-48vh，仍保持三枚同框。

```css
@media (max-width: 680px) {
  .cast-results { position: static; margin: 26px auto 20px; }
  .coin-canvas { inset: 15% -4% 31%; }
  .bottom-nav { display: grid; grid-template-columns: repeat(3, 1fr); }
}
```

## 10. UX Refinement Plan — v2

本节是下一轮实现依据。目标不是增加装饰，而是解决“操作含义不一致、六掷重复、结果割裂、辅助页面像另一套产品”四个核心问题。除明确列出的项目外，不扩大业务范围，不接入真实排盘逻辑。

### 10.1 Core Experience Priorities

| Priority | Problem | Decision | Acceptance |
|---|---|---|---|
| P0 | 文案说按铜钱，实际只能按按钮 | 铜钱舞台和主按钮共用同一个按住手势；铜钱是第一操作面 | 点击/触摸任意铜钱可完成投掷，按钮仍支持键盘操作 |
| P0 | 摇卦期间查看爻象 | 浮动笺条消失后，爻线与爻象文案进入单列结果区 | 摇卦和查看进度可同时进行 |
| P0 | 六次投掷像重复任务 | 每一掷增加“落定结果 → 爻线拓印 → 归入六爻进度栏”的连续反馈 | 用户不查看计数也能理解本次结果和当前进度 |
| P0 | 重置会误删全部结果 | 主界面提供“撤回上一掷”；完整重置进入次级入口并二次确认 | 第五爻误操作时可恢复，不会一键丢失全部记录 |
| P0 | 手机进度压住铜钱 | 所有进度节点移出 Three.js 画布 | 320px、390px 和桌面均不与铜钱、钱影重叠 |
| P1 | 起念输入不易识别 | 强化可编辑状态，压缩移动端品牌区 | 手机首屏同时看见输入区和“开始起卦” |
| P1 | 手动录入下拉菜单低效 | 改为四象选择层，并显示爻线图形 | 每爻最多两次触控完成，术语和爻形同步可见 |
| P1 | 成卦后突然进入复杂结果 | 增加成卦摘要过渡，再进入完整排盘 | 用户先理解本卦、变卦、动爻，再阅读细节 |
| P1 | 结果与记录页像常规后台 | 统一成出版物分栏、题签和批注系统 | 核心页、结果页、记录页不再出现两套视觉语言 |
| P2 | 铜钱仍像统一棕色模型 | 增加个体差异和版画表面处理 | 三枚铜钱在色差、磨损、边缘和静止角度上可辨识 |

### 10.2 Casting Interaction State Machine

一次投掷必须按以下状态运行，过程中不整页重绘：

1. **Ready / 静候**：铜钱自然静置；舞台和按钮均可按住。
2. **Gather / 凝神**：按住后 0-620ms，三枚铜钱轻微向心收拢并下沉，操作线从左向右积蓄墨色。
3. **Cancel / 未成掷**：不足 620ms 释放时铜钱回位，不生成爻；只显示一次短提示“再静一息”，不弹 Toast。
4. **Toss / 起掷**：达到阈值后释放，三枚铜钱以 0/70/140ms 错峰翻转；飞行和落定控制在 1.12 秒内。
5. **Settle / 落定**：柔和纸尘扩散 180-260ms，同时显示本次三钱正反结果。
6. **Imprint / 成爻**：中央下方浮现“初爻 · 少阳”等结果和对应爻线，采用 420ms 拓印显现，入场结束后完整停留 700ms。
7. **Archive / 归笺**：笺条以 220ms 淡出，淡出完成后才更新结果区并开放下一掷。
8. **Complete / 成卦**：第六爻归笺后出现小型朱砂“成卦”印，主操作变为“观卦”。

交互约束：

- 铜钱舞台使用 Pointer Events，桌面鼠标、触摸和触控笔行为一致。
- 舞台仅在 `Ready` 状态可开始按住；投掷过程中阻止重复触发。
- 键盘用户在主按钮上按住 Space/Enter 具有相同行为。
- `prefers-reduced-motion` 下取消铜钱飞行、粒子与笺条的入场和淡出。爻象静态显示 700ms 后进入结果区。
- 音效默认关闭；开启后只使用轻微铜碰声和纸面落定声，不使用游戏奖励音。

### 10.3 Casting Page Composition

#### Desktop

- 所问眉批保留在左上，但宽度不超过画面 26%，避免与中央舞台形成第二主视觉。
- 三枚铜钱视觉中心固定在页面水平 54%-56%、垂直 47%-50% 范围。
- 投掷编号位于右上版心外缘。
- 六爻结果区在竖线与页面右缘之间水平居中，采用紧凑的单列圈线布局。撤回清除最新爻的结果，重起将六个节点恢复为空心。
- “撤回上一掷”和“重新起卦”不与主操作并排等权；撤回为次级文字动作，重新起卦收入更多菜单。

#### Mobile

- 所问区高度控制在 88-104px；过长问题最多显示两行，可点击展开查看全文。
- 铜钱舞台占可用首屏约 40-44vh，三枚钱必须完整同框，不贴屏幕边缘。
- 投掷编号保留在右上。
- 主操作始终完整位于底部导航上方。六爻进度栏位于按钮下方，两者保留 26px 间距。
- 320×720 下所有主要按钮完整可见，触控目标不小于 44×44px。

### 10.4 Page-specific Adjustments

#### A. 起念页

- PC 保留左右非对称构图，但将表单区向页面中部收拢，减少无目的空白。
- 输入区持续显示“所问之事”标签、可见插入光标和底线；Focus 时旧铜双线延伸，避免把占位文字误认为标题。
- 手机品牌区高度减少约 22%-26%；首屏必须同时露出问题输入和“开始起卦”。
- “开始起卦”保持唯一主操作；“手动录入”使用纯文字题签样式，不与主按钮等权。
- 已有未完成草稿时先展示“继续上次 / 重新起卦”，不直接静默恢复到中途状态。

#### B. 铜钱材质与构图

- 继续使用 Three.js，不改成图片或扁平图标。
- 三枚铜钱分别使用偏暖旧铜、偏暗褐铜、轻氧化铜三组材质；氧化绿只占单枚表面约 3%-7%。
- 每枚铜钱具有不同的缺口、边缘磨损、钱文深浅、轻微椭圆误差和静止倾角。
- 保留哑光漫反射；取消过强中心亮带，避免塑料或电商金属感。
- 钱影使用宽而淡的接触阴影，边缘自然消散；Three.js 接影平面始终大于最远飞行范围。
- 静止构图避免三枚等高等距：中间略前，两侧存在 4%-8% 的尺寸和深度差。

#### C. 手动录入

- 保留现有“录爻册”页面构图，替换原生 Select 的主要交互。
- 点击某一爻时打开四象选择层：每项同时显示爻线图形、术语、动爻标记和三钱组合提示。
- 桌面使用贴近当前行的纸页菜单；手机使用底部纸笺，不使用浏览器原生全屏选择器。
- 选择后立即在当前行显示爻线图形；下一未录爻轻微高亮，但不自动弹出选择层。
- 已完成的任意一爻可以重新选择；“清空全部”需要二次确认。

#### D. 结果页

- 六爻完成后点击「观卦」，直接进入结果页。阅读顺序为排盘、用神提示、日月地支趋势、本卦反馈。
- 桌面扣除栏间距后，排盘与内容按 35% / 65% 分配。单栏布局中，起卦时间和整张卦盘沿四柱与旬空的共同轴线居中。静卦在桌面也居中，省略空动爻列。
- 趋势区宽度达到 580 CSS 像素时，折线图在左、热力图在右。更窄时，折线在上、热力图在下。两图面板等宽，左轴留白和 12 个日支列距一致。两图横轴标「日」，热力图纵轴标「月」。
- 优先让主要内容在可用宽度内完整显示，空间不足时先调整间距、尺寸和排列。结果页的排盘和趋势图无需横向滑动，折线首尾日支及热力图全部行列始终可见。

- 本卦反馈依次显示卦象分析、预测结果、预测应期、应验结果和实际应期。两组应期各有四个可空的年、月、日、时地支下拉。文本各显示 500 字符计数。

#### E. 排盘记录与“我的”

- 保留功能结构，不增加复杂动效。
- 记录列表改成古籍目录式行列：日期、所问、卦名和状态通过细线分栏，不使用悬浮卡片。
- “我的”改为册页信息与设置条目，减少统计卡片、胶囊标签和现代开关的默认组件感。
- 一级导航继续固定；进入摇卦进行中后，桌面导航降低对比度，手机底栏保持可用但不抢主视觉。

### 10.5 Typography, Logo and Color Corrections

- 删除核心流程中的装饰性英文 `Three coins · Six casts`、`Manual casting`；仅在品牌说明或数据编号中保留必要英文。
- 辅助文字桌面不小于 12px、手机不小于 11px；关键操作说明不低于 14px。
- 正文对比度以 WCAG AA 4.5:1 为目标；纯装饰边注可以更淡，但不能承载必要信息。
- Logo 保留“三枚方孔钱”概念，减少机械等距和连环形观感；三钱轻微错位叠压，线条加入印章式不均匀边缘。
- 新增低占比氧化铜绿：`--patina: #66786c`、`--patina-rgb: 102, 120, 108`，只用于铜钱氧化、趋势收敛和极少量状态，不成为主色。
- 朱砂红只用于 Logo、当前状态、动爻和成卦印；旧铜金只用于主要动作和结构线。
- 减少整页相近米色叠加，通过墨色、冷绢灰和纸张明度差建立层级。

### 10.6 Motion Matrix

| Moment | Motion | Duration | Rule |
|---|---|---:|---|
| 起念页进入 | Logo 三钱轻落 + 标题裁切显现 | 520-680ms | 仅首次进入播放 |
| 输入 Focus | 旧铜细线延伸 | 180-220ms | 不移动正文 |
| 页面切换 | 纸面淡出/淡入 + 6px 位移 | 260-340ms | 不使用整屏白闪 |
| 按住铜钱 | 收拢、下沉、墨线积蓄 | 620ms | 手势连续反馈 |
| 铜钱投掷 | 错峰翻转与自然落定 | ≤1120ms | 三枚轨迹不完全相同 |
| 爻线生成 | 拓印显现、停留、淡出 | 420ms + 700ms + 220ms | 淡出后归入结果区 |
| 成卦 | 小型朱砂印落下 | 280-360ms | 不使用庆祝粒子 |

### 10.7 Safety, Recovery and Feedback

- 自动保存所问、已完成爻和手动录入。
- 返回起卦页时若存在未完成草稿，提供“继续上次”和“重新起卦”，不静默覆盖。
- “撤回上一掷”只撤回最近一爻，并提供 4 秒内恢复入口。
- “重新起卦”和“清空六爻”必须二次确认；确认层明确说明将删除多少爻。
- 页面刷新后恢复当前阶段，但不重播已经完成的投掷动画。
- 所有状态反馈使用页面内联提示或题签，不使用连续 Toast。

### 10.8 Delivery Order

#### Phase 1 — Core Casting, P0

**Status:** Completed on 2026-09-21.

1. [x] 铜钱舞台直接按住。
2. [x] 六掷状态机与落爻反馈。
3. [x] 进度移出画布。
4. [x] 主操作与六爻进度栏建立不同视觉语义。
5. [x] 撤回上一掷、重置确认、草稿继续入口。
6. [x] 桌面、390px、320px 完整回归测试。

#### Phase 2 — Flow and Information, P1

**Status:** Completed on 2026-09-21.

1. [x] 起念页输入识别与手机首屏压缩。
2. [x] 手动录入四象选择层。
3. [x] 成卦摘要层。
4. [x] 结果页阅读顺序和趋势模块重排。

#### Phase 3 — System Unification, P1/P2

**Status:** Completed on 2026-09-21.

1. [x] 铜钱材质个体化。
2. [x] Logo 印章化细修。
3. [x] 记录页和“我的”去卡片化。
4. [x] 字体、对比度、装饰英文和全局色彩统一。

### 10.9 v2 Acceptance Checklist

- [x] 铜钱本身可按住投掷，按钮与键盘仍可用。
- [x] 六次投掷不发生整页重绘或白闪。
- [x] 每一掷都明确显示三钱结果、爻象和归笺过程。
- [x] 进度、虚线和阴影均不覆盖铜钱主体。
- [x] 支持撤回最近一爻；完整重置必须确认。
- [x] 手动录入不依赖原生 Select 完成主要流程。
- [x] 成卦后先出现摘要，再进入完整结果。
- [x] 结果、记录和“我的”遵循同一出版物视觉系统。
- [x] 桌面、390px 和 320px 无横向溢出，主操作不被固定导航遮挡。
- [x] 所有 P0 交互支持 reduced motion、键盘焦点和至少 44×44px 触控面积。
- [x] 必要文字达到可读对比度，装饰文字不承担关键含义。
- [x] Three.js 场景离开页面后正确释放，不产生重复渲染或常驻性能消耗。

### 10.10 Casting Axis and Confirmation Refinement

- 桌面端的阶段标题、三枚铜钱、落爻提示、状态文字和主操作必须共享同一条视觉中轴，不以整个页面或按钮组的几何中心代替铜钱中心。
- 撤回与重起分别位于主操作两侧，保持等宽占位；两个次级动作不得共同挤压主按钮造成偏移。
- 摇卦阶段保留深墨动作面；六爻完成后的“观卦”切换为旧铜浅纸题签，以状态变化区分动作，不使用突兀的纯黑块。
- 落爻提示采用横向笺条，与铜钱中轴对齐，不遮住铜钱主体。
- 重起与清空确认采用古籍内页式确认层：细内框、小型朱砂印、明确的保留操作；禁止使用通用系统弹窗式红色顶边框。
- 桌面宽屏、常规桌面、390px 与 320px 下均需验证中轴偏差、弹层完整性和触控目标。

### 10.11 Casting Lifecycle

- 未完成一至五爻属于“当前草稿”：离开起卦页后保留，下一次进入时先显示“继续上次 / 重新起卦”。
- 六爻齐全即属于“已完成卦”：离开起卦页时保存为最近结果，并清空当前起卦工作台。
- 已完成后从结果页、记录页或“我的”再次进入“起卦”，必须回到空白所问页，不展示上一卦的铜钱和六爻进度。
- 在已完成的起卦页再次点击当前“起卦”导航，同样开启空白新卦。
- “重写所问”会清除已投爻，保留原问题文字供修改；新问题绝不能复用旧六爻。
- 刷新未完成卦保留草稿恢复入口；刷新已完成起卦页则开启新卦，最近结果仍可供结果页读取。
- 铜钱投掷期间由相机短暂后移，并扩大画布上下安全区；桌面和手机均不得出现钱币边缘被画布裁切。
