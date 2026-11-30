成都素材接入说明（2026-11-30）

状态：已核验并交付 8 张（成都头图 1 + 景点 7），三圣花乡待补，T2.0 不可标记全部完成。
景点名称和 ID 来自本地 data/attractions/chengdu.json，清单与源文件指纹见 credits.json。

文件结构：本目录 public/images/chengdu/ 下包含 city-hero.jpg、7 个真实景点 ID-main.jpg、credits.json、credits.csv、credits.html 和本说明。
图片尺寸：头图 3840×1920，景点宽 1280；均为 Commons 来源页提供的等比缩小 JPG，非完整原图。本地未裁剪、未调色、未 AI 生成。

给 TRAE 的接入要点：
1. 先读取 credits.json 和本地 chengdu.json，以 attractionId 关联，仅使用 verificationStatus=verified 的条目。
2. 7 张景点文件沿用 JSON 现有 heroImage.src 路径，文件已具备；JSON 原有 sourceName/creator/license 仍是占位值，TRAE 后续按清单补齐，不得继续显示“待采集”或伪造信息。
3. 成都城市头图在 /images/chengdu/city-hero.jpg；data/cities.json 当前仍指向 /images/cities/chengdu.jpg，后续页面优化时由 TRAE 更新到清单地址。本轮未改数据或页面。
4. 三圣花乡 src/localPath/filename 在本清单中为空，目录内无对应图片；本地 JSON 旧占位路径仍可能返回 404，接入时应显示明确缺图降级，不引用其他景点照片。
5. 现有 ImageAsset 尚无 licenseUrl、verificationStatus、attributionRequirements 字段；TRAE 先审查，再决定最小字段扩展或读取独立清单。
6. 将 /images/chengdu/credits.html 接入页面“图片来源与许可”入口，或等价展示每张图的作者、作品名、来源、许可链接和修改说明。仅放置版权文件不等于已完成页面署名。
7. CC BY-SA 4.0 照片可用于商用展示，须署名并遵守相同方式共享条件；后续裁剪、调色、WebP 转换等处理请更新修改说明并保留许可。CC0/PD 图片也保留来源记录。
8. 安仁图片是古镇内刘氏庄园入口；青城山为后山五龙沟；洛带为博客楼，alt 已明确具体内容。不要改写成不对应的地标。
9. 预览 credits.html 即可查看全部图片；最终页面响应式裁切、加载与署名入口由 TRAE 接入后验收。图片不要提交 Git（沿用已有工作约定）。

范围与阶段：本轮只准备并放置素材，未改业务代码、景点/城市 JSON、路由、TODO，未操作 Vite 服务。
T1.4 尚未完成；T1.3/T1.5/T1.6/导航仍待人工验收。本包不表示 T1 或 T2 页面已验收，不授权跳过 T1.4 或立即大改页面。

缺口：三圣花乡。找到的轩视界幸福梅林为付费 RM 授权（未购买），其他候选未取得可用于本项目的明确许可；不下载、不凑数。
