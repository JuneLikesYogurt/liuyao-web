# architecture · liuyao-web（架构说明）

与代码同步更新（见 `.cursor/rules/global_rules.md`「项目文档（补充）」）。

**关联文档**：[README.md](README.md) · [PROJECT.md](PROJECT.md) · 后端契约 **[liuyao_back/architecture.md](../liuyao_back/architecture.md)**

---

## 技术选型及原因

| 技术 | 用途 | 说明 |
|------|------|------|
| Next.js 15 App Router | 全栈 React | 服务端取数、API Route 代理、同源减轻 CORS |
| TypeScript | 类型约束 | 与 `lib/api.ts` 中类型对齐 |
| Tailwind CSS | 样式 | 与 `.cursor/rules/UI.md` 配合 |
| shadcn/ui | 基础 UI | Button、Card 等 |

**后端**：开发期默认 **`http://127.0.0.1:8080`**（Spring Boot）。**HTTP 路径、鉴权、响应字段与爻位约定** 以 **liuyao_back** 仓库 **[architecture.md](../liuyao_back/architecture.md)** 为准；生产 Base URL 由前端环境变量配置。

---

## 运行时关系

| 组件 | 默认地址 | 说明 |
|------|----------|------|
| Next.js | `http://localhost:3000` | 浏览器只访问本站；部分请求经 **API Route** 代理到后端 |
| Spring Boot | `http://127.0.0.1:8080` | 业务 API；`lib/api.ts`、`app/api/*/route.ts` 中 Base URL 应可配置 |

---

## 后端 API 契约（索引）

以下与 **liuyao_back** 的 `SecurityConfig`、Controller 保持一致。变更时 **先改 [liuyao_back/architecture.md](../liuyao_back/architecture.md)，再改本仓库代理与类型**。

| 能力 | 后端路径（摘要） | 前端侧 |
|------|------------------|--------|
| 注册 / 登录 | `POST /auth/register`、`POST /auth/login` | `/api/auth/*` 或直连 |
| 起卦入库 | Spring：`POST /?title&date&result&source`（**仅 query**，需 JWT） | 浏览器：`POST /api/cast`，**JSON body** `{ title, date, result, source }`（`public/prototype/bridge.js`）；Route 读 JSON 后拼 query 调 Spring；`Authorization` 透传（见 `app/api/cast/route.ts`） |
| 卦象详情 | `GET /result?liuyao_id=`（需 JWT，仅记录所属用户） | `GET /api/result`；Route 与 `getLiuYaoDetail` 转发 **`Authorization: Bearer`**（服务端由 **`token` cookie** 注入） |
| 用神计数 | `GET /result/countYongshen`（需 JWT，仅记录所属用户） | `GET /api/result/count-yongshen` → `{ value }`；浏览器经 `fetchCountYongshen` 带 Bearer |
| 用神反馈 | `PUT /result/feedback`（需 JWT，本人或 ADMIN） | `PUT /api/result/feedback`；JSON 包含 `liuyao_id`、`yongshen`、`feedback_correct` 和五个整卦反馈字段，清空传 `null`。成功 **204** |
| 用神 · 月日网格 | `GET /result/countYongshenGrid`（需 JWT） | `GET /api/result/count-yongshen-grid` → `fetchCountYongshenGrid`。结果页只打这一次：热力图用 144，折线由前端切当前（或所选）月支那一行。后端另有 `GET /result/countYongshenDayZhi`，**本仓库不调用** |
| 历史（本人） | `GET /history`（需 JWT；`q`、`page`/`size`） | `/api/history` |
| 历史 · 重命名 | `PATCH /history/{id}`（本人或 ADMIN；结果页「保存」触发） | `/api/history/[id]` |
| 历史 · 删除 | `DELETE /history/{id}`（本人或 ADMIN） | `/api/history/[id]` |
| 管理 · 全站历史 | `GET /admin/history`（需 ADMIN） | `/api/admin/history` |

鉴权、字段、`GuaDetailDto` 爻位下标、用神 `yongshen` 1～6 等**完整说明**见 **[liuyao_back/architecture.md](../liuyao_back/architecture.md)**，此处不重复维护。

### 前端会话与路由守卫（Next.js）

- **登录页** [`/login`](app/login/page.tsx)、**注册页** [`/register`](app/register/page.tsx) 与 **`/api/auth/*`** 匿名可访问；其余页面默认需已登录（由根目录 [`middleware.ts`](middleware.ts) 拦截）。
- 未登录访问受保护路径时重定向到 **`/login?next=<原路径+查询串>`**；登录成功后客户端写入 **`localStorage`**（兼容既有 `fetch`）并写入同名 **`token` cookie**（`path=/`，供 middleware 识别）。
- **`next` 回跳**：仅允许站内相对路径（以 `/` 开头且非 `//`），避免开放重定向。
- 已携带有效 **`token` cookie** 时访问 **`/login`**：重定向到 **`next`**（若合法）或 **`/`**，避免重复停留在登录页。
- **Middleware 与 JWT（重要）**：[`middleware.ts`](middleware.ts) 仅对 Cookie 中的 JWT **解码 payload** 并校验 **`exp` 未过期**，**不验证签名**（Edge 层不持有 `jwt.secret`）。用途是 **路由/UX 门禁**（是否重定向到登录），**不是**身份认证的权威边界。**真实鉴权**在 **Spring**（`JwtAuthenticationFilter` + `JwtService` 验签）。因此可能出现「页面放行但接口 401」的短暂不一致；`/api/*` 不经页面式重定向拦截，由后端或 Route 返回 401。

---

## 项目结构（目录）

```text
app/                 # 页面与路由（App Router）；首页是原型 iframe
  api/               # Next Route：代理 cast、result、feedback、history 等
  history/ result/ me/ admin/history/
public/prototype/    # 起卦页（index.html、app.js、bridge.js）
components/          # 结果页等业务组件
lib/                 # api 封装、时间与排盘工具
.cursor/rules/      # Cursor 规则（含 global_rules.md、UI.md）
```

---

## 核心模块

| 模块 | 路径 | 职责 |
|------|------|------|
| 起卦与提交 | `app/page.tsx`、`public/prototype/index.html`、`public/prototype/app.js`、`public/prototype/bridge.js` | 首页是铺满视口的原型 iframe。摇卦或手动录入完成后，`bridge.js` 直接 `POST /api/cast`，再让顶层窗口打开结果页 |
| 结果展示 | `app/result/page.tsx`、`components/result/*` | `getLiuYaoDetail`；桌面排盘与内容按 35% / 65% 分配，单栏时排盘在上。趋势区达到 580 CSS 像素时两图并排，更窄时纵向排列。两图等宽，左轴留白与 12 个日支列距一致，完整展示无需横向滚动 |
| API 代理 | `app/api/cast/route.ts`、`app/api/result/route.ts`、`app/api/result/count-yongshen/route.ts`、`app/api/result/count-yongshen-grid/route.ts`、`app/api/result/feedback/route.ts` 等 | 转发到 Spring，**转发 Authorization**；**错误体**经 [`lib/proxy-upstream-error.ts`](lib/proxy-upstream-error.ts) 脱敏（生产不附带上游原文，开发可带 `debugSnippet`） |
| HTTP 客户端 | `lib/api.ts`、`lib/cast-datetime.ts` | `fetchCountYongshen`、`fetchCountYongshenGrid`、`getLiuYaoDetail`；展示时间固定 `Asia/Shanghai`。起卦请求在原型 `bridge.js`，不经 `castLiuYao` |

---

## 数据模型与爻位约定

服务端 JSON 字段以 **[liuyao_back/architecture.md](../liuyao_back/architecture.md)** 为准；下列为前端 `lib/api.ts` 与排盘 UI 对齐要点。

### TypeScript 类型（`lib/api.ts`）

- **`LiuYaoDetail`**：`liuyao_id`、`title`、`date`、`bengua` / `biangua`（`GuaInfo`）、`mingdong`、`year`…、整卦 `gua_analysis`, `prediction_result`, `actual_result`, `predicted_timing`, `actual_timing` 和 `yongshen_records`（各爻 `yongshen`、`count_value`、`feedback_correct`、`feedback_time`）
- **`GuaInfo`**：`gua_id`、`yao_zhi[]`、`yao_liuqin[]`、可选 `yao_gan[]`（与 `yao_zhi` 同序；库表 `yao1_gan` 为初爻即索引 0）、可选 **`yao_zhi_fu[]` / `yao_liuqin_fu[]`**（伏神地支/六亲，与 `yao_zhi` 同下标；库表 `yao1_*_fu` 为初爻）。**本卦与变卦都带 `shi` / `ying`**
- **时间**：起卦 `date` 取提交时刻。结果页与历史用 [`lib/cast-datetime.ts`](lib/cast-datetime.ts) 的 `formatDisplayDateTime`，固定 **`Asia/Shanghai`**，显示到秒

### 用神参数（约定）

- **HTTP 参数名**：与现有后端一致时使用 `yongshen`（见 `GET /result/countYongshen`）。
- **语义**：**爻位整数**，**1 = 初爻**，**6 = 上爻**；与 `shi`/`ying` 相同编号体系，与 UI 行 `index` 的关系为 **`yongshen = index + 1`**（`yao_zhi` / `yao_liuqin` 使用 `index ∈ [0,5]`）。

### `gua_id` 与并行数组（避免画错卦）

- **`gua_id`**：六位阴阳串，**索引 0 = 上爻，索引 5 = 初爻**（自上而下）。
- **`yao_zhi` / `yao_liuqin` / `yao_gan` / `yao_zhi_fu` / `yao_liuqin_fu` / `bengua_liushou_by_yao`**：**索引 0 = 初爻，索引 5 = 上爻**（与 `gua_id` 字符顺序相反）。
- **前端**：用同一套行 `index`（如 `index = 5 - i` 表示从上往下第几行）驱动六亲、地支、天干、伏神、六兽时，对 **`gua_id` 取字符** 使用 **`guaId[5 - index]`**（或等价形式），与 `components/result/ben-gua-detail.tsx` 实现一致。伏神在结果排盘中以 **爻主行下方** 副行展示（`components/result/gua-module.tsx` 的 `GuaYaoRowView`），文案由六亲伏、地支伏拼成「伏 …」，**红色**（`text-red-600`）。排盘区由 **`components/result/result-pan-grid.tsx`** 用 **CSS Grid** 整盘对齐（列：六兽 / 本卦 / 动爻 / 变卦；每爻一行），符合 `.cursor/rules/UI.md`。并行数组在渲染前经 **`lib/result-pan-zip.ts`** 的 `zipPanYaoRows` 合并为六行视图模型（长度契约由 Vitest 覆盖）；`GuaYaoRowView` 在 Grid 内使用 **`fushenSlotReserved`**，无伏神也保留副行高度，与侧列对齐。

### 首页摇卦线（原型）

- 活路径在 `public/prototype/app.js`。`lines[0]` / `manualLines[0]` 是 **初爻**。提交时 `bridge.js` 做 `lines.slice().reverse().join("")`，**上爻在前**，与后端 `yaoguaRes` / `gua_id` 一致。
- `0|1|2|3`：老阴 / 少阳 / 少阴 / 老阳。摇卦自初爻起，每次三枚铜钱。手动录入视觉上 **上爻在上、初爻在下**，动爻旁有 ○ / ×。
- `date` 用提交当时的钟点（`bridge.js` 的 `currentCastDate`）。手动录入页上的时间框不送进接口。所问可空，作为 `title`。
- `components/cast/hexagram-cast-panel.tsx` 与 `lib/liuyao-cast.ts` 现有页面不引用。`lib/liuyao-cast.ts` 里 `lines[0]` 为上爻，和原型下标相反。

### 用户（后端）

- 用户主键与 JWT subject 对齐；密码仅存哈希；邮箱用于登录时与 `identifier` 规则一致（以后端表结构为准）。

---

## 关键设计决策

1. **起卦走 `/api/cast` 代理**：浏览器用 **JSON** 调 Next；Next 调 Spring 时改为 **query 参数**（与后端 `YaoGuaController` 一致），并转发鉴权头。
2. **结果页**：Server Component 经 **`getLiuYaoDetail` → 同源 `/api/result`**，与浏览器代理路径一致；鉴权由 **`token` cookie** 转 Bearer。
3. **排盘 UI**：使用 **grid** 保证六爻列对齐（见 `UI.md`）。
4. **用神**：用户输入落在 **爻位**；确认后再请求单点。日月趋势在结果页右侧，只请求 144 网格，折线在前端切片。图表不替换六爻 grid（见 [PROJECT.md](PROJECT.md)）。
5. **登录前置**：全站（除登录、注册、认证 API 等白名单）由 middleware 要求会话；与 [PROJECT.md](PROJECT.md)「先登录再使用主流程」一致。
6. **生产构建**：`output: "standalone"`。`next dev` 写 `.next-dev/`，`next build` 写 `.next/`。

---

## 工程配置（建议）

- 后端地址：[`lib/backend-base-url.ts`](lib/backend-base-url.ts) 读 `API_BASE_URL`，其次 `NEXT_PUBLIC_API_BASE_URL`，都没有时用 `http://127.0.0.1:8080`。
- 历史分页：解析 Spring `Page` 的 `content` 数组。
- **单元测试**：`npm test` 运行 Vitest（`vitest.config.ts`）；当前覆盖 `lib/result-pan-zip.ts`、`lib/cast-datetime.ts` 等纯逻辑。

### 结果排盘 Grid（手测清单）

- **无变卦**：六兽与本卦整体居中，省略空动爻列；有伏神时本卦副行与六兽第二占位行对齐。
- **有变卦**：桌面和手机均为四列，动爻符号与箭头、变卦爻与侧列对齐。随排盘栏宽调整爻线和列间距，排盘区完整可见。单栏时整张卦盘与起卦时间沿四柱和旬空的中心线对齐。
- **用神**：点本卦爻打开确认框；键盘 Enter / Space 可激活可点爻块（`GuaYaoRowView`）。
- **主行齐平**：扫视六兽、本卦、动爻、变卦主行，垂直中心无明显高低台阶（本卦可点态无额外竖直 padding）。
- **伏神贴缝**：爻行间以 `gap-y-px` 与主–伏 `gap-0` 为主，伏神紧贴主行下方。
- **伏神文案**：六亲伏与地支伏之间含空格（`ben-gua-detail.tsx` 的 `fushenDisplayText`）。

---

## 附录：页面与调用链（实现细节）

若与代码不一致，**以代码为准**。

### 页面概览

- **布局** `app/layout.tsx`：全局样式、顶栏品牌 + `SiteMenu`（账号名 + 图标；右侧滑出起卦 / 历史 / 登出；ADMIN 另有管理；无结果入口）、页脚。
- **路由守卫** `middleware.ts`：未登录重定向登录；已登录访问 `/login` 时离开登录页。
- **登录 /login** `app/login/page.tsx`：鉴权、token 落盘与回跳。登录响应 `role` 写入 `localStorage`（`user_role`）。
- **注册 /register** `app/register/page.tsx`：注册表单；与登录页互链。
- **首页 /** `app/page.tsx`：iframe 打开 `/prototype/index.html#/cast`。默认摇卦，可改手动录入。观卦后由 `bridge.js` 提交并跳到结果页。原型里的历史、我的链接分别进 `/history`、`/me`。
- **结果 /result** `app/result/page.tsx`：`searchParams.liuyao_id`，`getLiuYaoDetail`。左侧排盘；右侧用神提示、日月趋势、本卦反馈。反馈区提交整卦文本、应期和所选用神是否应验；结果页可确认删除。无顶栏入口，排盘成功跳转或从历史进入。
- **历史 /history** `app/history/page.tsx`：仅本人；`q` 按标题或反馈记录模糊搜索、分页、URL 同步；可删除本人卦例（共用 `HistoryListView`）。
- **管理 /admin/history** `app/admin/history/page.tsx`：ADMIN 全站列表（含归属用户名）；`q` 按标题或反馈记录模糊搜索；可删除任意卦例，结果详情也提供确认删除；顶栏 `SiteMenu` 仅 ADMIN 显示「管理」。
- **我的 /me** `app/me/page.tsx`：账号与本地显示偏好（动效、声音、触感）。
- **API Route**：`app/api/cast/route.ts`、`app/api/history/route.ts`、`app/api/history/[id]/route.ts`、`app/api/admin/history/route.ts`、`app/api/result/route.ts`、`app/api/result/count-yongshen/route.ts`、`app/api/result/count-yongshen-grid/route.ts`、`app/api/result/feedback/route.ts`。

### 调用链摘要

- 起卦：原型 `bridge.js` → **`POST /api/cast`**（JSON body）→ **`POST /?...`**（query，带 Bearer）→ 顶层打开 `/result?liuyao_id=`。
- 结果：`getLiuYaoDetail` → **`GET /api/result?liuyao_id=`**（cookie `token` → `Authorization: Bearer`）→ 后端 `GET /result`。
- 用神计数（浏览器）：`fetchCountYongshen`（localStorage `token` → Bearer）→ **`GET /api/result/count-yongshen`** → 后端 `GET /result/countYongshen`。
- 月日地支趋势（浏览器）：`fetchCountYongshenGrid` → **`GET /api/result/count-yongshen-grid`** → 后端 `GET /result/countYongshenGrid`（144）；折线为所选月支一行，热力图为全盘。
- 反馈：`PUT /api/result/feedback` → 后端 `PUT /result/feedback`。
