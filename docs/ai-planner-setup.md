> 当前线上验证和收尾结果见 [收尾验收记录](final-acceptance.md)。以下保留接入说明。

# AI行程规划接入

## 已实现

- 规划页增加“AI个性规划”和旅行偏好输入，可填写出发日期。
- AI结合天数、节奏、交通方式、已选景点及位置参考，输出每天主题、安排理由和景点顺序。
- 已选景点必须在当前城市目录中存在且恰好出现一次。服务端检查天数、遗漏、重复、编造ID和明显未经核验的价格/钟点/交通数值。
- 门票、开放和预约入口继续由原有景点资料展示；路线和交通时间继续使用高德返回的数据。
- AI生成概要、每日主题和理由支持本地保存、JSON备份恢复、文字/打印导出。修改景点后，原AI理由可能不再适用，页面明确提醒重新核对。
- 无配置、超时、权限、额度或无效结构均有明确失败提示，不把规则结果伪装为AI成功；用户可手动选择按位置规划。

## 配置

原项目 `D:\items\explore-china\.env.local` 已追加以下空配置项，原高德值保留。

```dotenv
AI_API_KEY=你的模型服务APIKey
AI_BASE_URL=服务商的兼容接口基础地址
AI_MODEL=账号可用且支持JSON输出的模型ID
```

支持基础地址：

| 服务 | AI_BASE_URL |
| --- | --- |
| 硅基流动 | https://api.siliconflow.cn/v1 |
| DeepSeek | https://api.deepseek.com |
| OpenAI兼容Chat Completions接口 | https://api.openai.com/v1 |

密钥不得使用VITE_前缀，不填入源码、不发到聊天、不打包。密钥只保留在本地私有配置与线上secret中，不随源码分发。DeepSeek已完成真实调用验证，浏览器中生成、展示安排理由及刷新恢复均已通过。

本地导入（在最新项目工作目录运行，保留已有高德开发配置）：

```powershell
node scripts/configure-ai.mjs D:\items\explore-china\.env.local
npm run dev
```

线上必须另外设置同名三个服务端运行变量；本地文件不会自动同步线上。AI_API_KEY应作为secret保存。只更新这三项，不改高德运行变量或网站访问范围。

## 接口与边界

- GET /api/ai-plan/config：只返回available，不返回密钥、服务地址或模型配置。
- POST /api/ai-plan：JSON输入仅允许当前城市的候选ID；服务端目录覆盖34城151景点，当前已核验的24项规划资料可作为安排参考。
- 上游限定为服务端配置的HTTPS官方接口，拒绝客户端指定地址；不跟随重定向。单次请求最多等待45秒，不自动重试产生额外模型调用。
- 同一运行实例最多两个并发模型请求；网站维持原有owner-only访问范围。若以后公开访问，需先补持久化的用户配额和费用控制。
- AI是安排建议，不能代替开放日、余票、天气、实时道路或餐饮营业信息查询。

## 验证

参数、输出结构、目录约束、失败处理、备份兼容、照片与页面路由等共46项检查通过，另有Worker运行环境检查。DeepSeek真实请求成功，示例约13秒生成杭州两日游；浏览器验证实际生成、安排理由和刷新恢复。线上直达子页面曾返回404，Worker现已显式处理React路由回退并兼容静态资源挂载路径。

接口依据：
- https://docs.siliconflow.cn/docs/userguide/guides/json-mode
- https://api-docs.deepseek.com/guides/json_mode/
