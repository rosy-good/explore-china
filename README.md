# 寻境中国 · Explore China

从全国地图发现目的地，再把景点排成可编辑的旅行计划。React + Vite + TypeScript 前端，Node.js 服务提供高德代理和 DeepSeek 行程规划。原目录已于 2026-12-05 同步最新功能并完成 TRAE 部署适配；现有 ChatGPT 线上站点保留。

**在 TRAE 中直接打开 `D:\items\explore-china`。** 详见 [TRAE 运行与部署说明](docs/trae-deployment.md)。

[打开网站](https://xunjing-china-trip-planner.toastychameleon34.chatgpt.site/) · [收尾验收记录](docs/final-acceptance.md)

## 当前功能

- 全国 34 个省级入口、34 座代表城市、151 个景点；支持搜索、省份选择和城市探索。
- 城市及省域局部高德地图，按核实结果显示景点位置；行程页可查询当天实际道路路线与交通参考。
- 34 座城市均有封面；150 个景点已有实拍，嶂石岩按用户选择保留“实拍待补”。图片保留来源、作者和许可记录。
- AI 个性规划：选择目的地、天数、节奏、交通方式、景点与偏好，DeepSeek 返回每天主题、顺序和安排理由。
- 按位置规划：无需 AI，仍可生成和编辑草稿。AI 失败会明确提示，不会将规则结果冒充 AI 结果。
- 按天编辑、移动或增删景点、备注、标记已游览；自动保存到当前浏览器。
- JSON 备份与导入、文字复制、HTML 导出与打印。当前验证范围见收尾验收记录。

## 本地启动

开发及全部测试建议 Node.js 24。生产服务兼容 Node.js 20.19 及以上。在本项目目录运行；原 `.env.local` 会由服务端自动读取：

```powershell
npm ci
npm run dev
```

原项目私有配置使用以下变量，格式参见 `.env.example`；开发服务器读取 `.env.local` 和 `.dev.vars`，前者优先。密钥不要提交到仓库或发到聊天。

| 变量 | 用途 |
| --- | --- |
| `VITE_AMAP_KEY` | 高德 Web JS API Key，本地开发使用 |
| `AMAP_SECURITY_JS_CODE` | 对应高德安全密钥，仅服务端使用 |
| `AI_API_KEY` | DeepSeek 密钥，仅服务端使用 |
| `AI_BASE_URL` | 当前 `https://api.deepseek.com` |
| `AI_MODEL` | 当前已验证 `deepseek-flash` |

本地配置与线上环境变量独立，更换线上运行配置后需要重新部署。详见 [AI 配置说明](docs/ai-planner-setup.md)。GitHub 仓库包含 `public/images/` 图片与署名记录，克隆后可直接安装运行。真实密钥、本地配置、缓存、录屏和历史工作包不上传。

## 检查与构建

```powershell
npm test
npm run build
npm run test:worker
npm start
```

检查覆盖数据、图片、地图代理、行程规则、AI 输入输出、路由回退与真实导出模块。`test:worker` 在本目录验证 Node 生产服务，需先构建。`npm start` 提供页面和接口，使用 `PORT`（默认 3000）并监听 `0.0.0.0`。运行 `npm run deploy:prepare` 可生成无需安装前端依赖的完整部署产物 `work/trae-deploy`。

| 目录 | 内容 |
| --- | --- |
| `src/pages/` | 首页、全国探索、城市、省域、景点与行程页面 |
| `src/lib/` | 地图客户端、行程排序、存储、备份校验及导出 |
| `worker/` | 高德代理、AI 请求校验、页面路由回退 |
| `server/` | Node.js HTTP 服务、静态文件边界和私有配置加载 |
| `data/` | 城市、景点、署名、规划参考与来源 |
| `public/images/` | 本地图片及许可记录 |
| `scripts/` | 配置、构建和自动检查 |
| `docs/` | 当前验收与历史阶段记录 |

## 使用边界

计划目前只保存在当前浏览器，不跨设备同步，清理浏览器前请备份。AI 安排为可编辑建议，只能使用已选目录景点；不能代替景区官方开放日、预约余量或实时交通核验。高德位置及路线受服务可用性影响，未核实位置会明确提示。

历史文档保留开发过程，当前状态以 [收尾验收记录](docs/final-acceptance.md) 为准。数据和图片来源见 `docs/content-sources.md`、`docs/photo-credits.md` 和素材目录内署名记录。
