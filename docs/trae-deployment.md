# TRAE 运行、部署与参赛说明

更新：2026-12-05。

## 当前打开哪个目录

在 TRAE 中打开 `D:\items\explore-china`。最新功能现已同步回原目录，`.env.local` 未修改，旧代码备份在 `work/trae-migration/original-before-sync.zip`。先前 `work/featured-v5/.sites-checkout` 用于 ChatGPT Sites 发布，仍保留其独立源代码与线上站点；之后不要混用两份目录的安装或构建命令。

## 本地运行

```powershell
cd D:\items\explore-china
npm ci
npm run dev
```

打开终端显示的地址，通常为 `http://localhost:5173`。开发服务器自动读取根目录 `.env.local`，修改配置后重新启动。Node.js 24 可运行全部测试；生产服务已按 Node.js 20.19+ 兼容接口设计。

生产方式：

```powershell
npm run build
npm run test:worker
npm start
```

生产监听 `0.0.0.0:$PORT`，默认 3000；健康检查 `/healthz`。前端、AI 和高德代理由同一个 Node 进程提供，不使用 `vite preview` 代替后端服务。

## TRAE 一键部署

官方插件支持静态和 JavaScript 全栈产物。本项目需要动态应用：页面调用 `/api/ai-plan` 与 `/_AMapService/` 等服务端接口，只上传静态页面会缺少这些功能。

- 安装：`npm ci`。
- 构建：`npm run build`。
- 启动：`npm start`。
- 运行时：Node.js 20.19+，优先遵循部署插件实际提供的 Node 20 环境。
- 若云端构建受限：先本地执行 `npm run build`、`npm run deploy:prepare`，将 `work/trae-deploy` 作为部署根目录。该目录含全部图片、编译后的服务端和启动入口，无前端构建依赖，只需 `npm start`。

可交给 TRAE 的部署指令：

```text
阅读 docs/trae-deployment.md，使用“一键部署”插件部署这个项目。
这是包含 AI 与高德代理的 Node.js 动态应用，生产启动命令为 npm start，监听 PORT 和 0.0.0.0。
优先使用已生成的 work/trae-deploy 作为部署根目录。不要把它识别成只含静态页面的应用。
敏感配置使用部署平台的服务端环境变量，保留现有站点访问设置。完成后检查健康检查、直接打开 /plans、AI 配置接口和地图接口，并提供部署链接与检查结果。
本次任务仅部署与验证，参赛资格另行向主办方确认。
```

## 云端变量

本地 `.env.local` 不会自动变成 TRAE 云端变量，部署包不携带真实密钥。

| 变量 | 云端用途 |
| --- | --- |
| `NODE_ENV` | `production`，仅使用部署环境变量，不读取本地配置文件 |
| `AMAP_KEY` | 高德 Web 端 JS API Key |
| `AMAP_SECURITY_JS_CODE` | 对应安全密钥 |
| `AI_API_KEY` | DeepSeek API 密钥 |
| `AI_BASE_URL` | `https://api.deepseek.com` |
| `AI_MODEL` | 当前已验证 `deepseek-flash` |
| `PUBLIC_ORIGIN` | 若平台反向代理导致来源校验不匹配，填部署后的完整 HTTPS 站点源地址，不带路径 |

高德 Key 的域名白名单需要包含最终 TRAE 域名；保留原站点条目。密钥只填平台敏感变量，不写入网页或提交帖。

Node 演示服务每个进程每小时最多接受 30 次 AI POST 请求，服务原有两并发限制仍保留。该限制保存在进程内，重启或多实例会分别计数，不能代替账户级费用限制。规则规划不受该 AI 次数限制。

## 参赛资格与技术部署分别确认

已核对活动为“TRAE AI 全国大学生创造力大赛”。官方公告要求个人参赛，作品在赛事期间从零到一完全由 TRAE 创作，报名及作品提交截至 2026-12-25（北京时间）。当前项目包含 ChatGPT 直接实现的代码，仅在 TRAE 导入与部署不能证明符合该条要求。

建议向主办方如实询问：

> 我的旅游规划项目早期使用 TRAE 开发，后续有 ChatGPT 直接补充代码。这样的项目能否参加本届比赛？如果不能，可否保留创意和需求，在 TRAE 中真正从头独立实现新的参赛版，并提交完整、真实的开发过程记录？

在收到官方答复前，不将当前项目描述为“全部由 TRAE 开发”。部署兼容检查也不代表赛事资格审查通过。

官方来源：

- [TRAE 产物部署](https://docs.trae.cn/ide_deploy-artifacts)
- [TRAE 官方社区：一键部署说明](https://forum.trae.cn/t/topic/602168)
- [全国大学生创造力大赛公告](https://forum.trae.cn/t/topic/604504)
