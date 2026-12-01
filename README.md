# 三钱六掷 · liuyao-web

## 项目简介

基于 **Next.js（App Router）+ React + TypeScript** 的六爻起卦与排盘 Web 应用。对外品牌是 **三钱六掷 · 天机六爻**。界面与 HTTP 请求在本仓库；装卦、持久化与规则计算在 **Spring Boot 后端**（开发期默认 `http://127.0.0.1:8080`）。**后端 API 契约**见 **liuyao_back** 仓库 **[architecture.md](../liuyao_back/architecture.md)**。

**正式文档仅以下三份**（互相引用，与代码同步）：

| 文档 | 内容 |
|------|------|
| [README.md](README.md) | 项目简介、技术栈、本地运行、文档索引 |
| [PROJECT.md](PROJECT.md) | 产品定位、核心功能、用户流程 |
| [architecture.md](architecture.md) | 技术选型、目录与模块、**前后端接口与数据约定**、设计决策与附录 |

**备忘（不是契约）**：[docs/交接.md](docs/交接.md) 给后续换 AI 用，写已上线成果和未做计划。视觉规格见 [DESIGN.md](DESIGN.md)，已投产偏离见交接。远期规格见 [docs/完整日历效果.md](docs/完整日历效果.md)、[docs/用神结果趋势：月支 × 日支（144）与图表化（规划）.md](docs/用神结果趋势：月支%20×%20日支（144）与图表化（规划）.md)、[docs/离线评估与算法迭代（远期存档）.md](docs/离线评估与算法迭代（远期存档）.md)。

编写约定见 `.cursor/rules/global_rules.md`（含「项目文档（补充）」）。

## 技术栈

| 类别 | 选用 |
|------|------|
| 框架 | Next.js 15、React 18 |
| 语言 | TypeScript |
| 样式 | Tailwind CSS；布局约定见 `.cursor/rules/UI.md` |
| UI 组件 | 部分 shadcn/ui；业务组件见 `components/` |

## 本地运行方式

```bash
npm install
npm run dev
```

浏览器访问 **http://localhost:3000**。排盘前请先启动 **后端**（端口以实际配置为准，常见 `8080`）。

`npm run dev` 写入 `.next-dev/`；`npm run build` 写入 `.next/`，互不覆盖。生产是 **Standalone**（`next.config.mjs` 的 `output: "standalone"`），发版只上传构建产物，见 **liuyao_back** [deploy/DEPLOY.md](../liuyao_back/deploy/DEPLOY.md)。

更多实现细节见 **[architecture.md](architecture.md)**。
