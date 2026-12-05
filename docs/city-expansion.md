# 城市扩展：第一批八城（2026-12-02）

## 本轮范围

| 城市 | 原有景点 | 新增景点 | 当前数量 |
| --- | --- | --- | --- |
| 上海 | 外滩、豫园、上海博物馆 | 朱家角古镇、田子坊、东方明珠 | 6 |
| 苏州 | 拙政园、虎丘、平江路 | 留园、山塘街、苏州博物馆 | 6 |
| 厦门 | 鼓浪屿、厦门园林植物园、环岛路 | 沙坡尾、集美学村、南普陀寺 | 6 |
| 大理 | 大理古城、洱海、崇圣寺三塔 | 喜洲古镇、双廊、苍山 | 6 |
| 广州 | 广州塔、陈家祠、沙面 | 永庆坊、越秀公园、白云山 | 6 |
| 武汉 | 黄鹤楼、东湖、湖北省博物馆 | 晴川阁、古德寺、黎黄陂路 | 6 |
| 青岛 | 栈桥、八大关、崂山 | 五四广场、小鱼山公园、奥帆中心 | 6 |
| 张家界 | 张家界国家森林公园、天门山、黄龙洞 | 宝峰湖、张家界大峡谷、土家风情园 | 6 |

- 新增24条，完善原24条；48条具备介绍、推荐理由、两条体验建议、摄影建议、行程提醒和资料关联。全站34城151景点，原127个ID与城市归属未改变；未迁移本地存储键。
- 8城入口加入全国探索页；普通城市卡片改为响应式网格，五城原横向画廊与示意地图继续沿用。
- 新数据自动接入现有全站搜索与按天行程，支持详情加入计划与6景点三日草稿。
- 修复搜索结果点击后冒泡到页面关闭监听而立即关闭推荐面板；搜索选项点击停止冒泡，键盘逻辑保持一致。
- 路径切换后从页首阅读；同一路径的地图/画廊状态写回不会重置垂直滚动。

## 内容边界与资料

景点名称、主要景观类型与文化线索参考政府、文旅部门及景区资料；体验、摄影、推荐理由和规划提醒是编辑建议。没有编造票价、时段、精确坐标、店铺营业和交通承诺。2018年厦门资料仅采用景观、人文性质，不采用其历史时刻表或票务。青岛若干官方页面检索可读、直接打开不稳定，不将这些链接的可达性标为通过。

`data/city-guides.json` 维护本轮城市与6景点清单；`data/content-sources.json` 维护资料索引；景点 `guide.sourceIds` 逐条关联，`reviewedAt` 在界面表述为“资料整理日期”，不代表实用信息核实。照片未采集、未生成、未更改；所有缺失照片仍显示占位。

| 来源ID | 参考资料 |
| --- | --- |
| sh-city | [上海市政府 · 黄浦区文旅](https://www.shanghai.gov.cn/huangpu/index.html) |
| sh-spots | [上海市人社局 · 上海景点](https://rsj.sh.gov.cn/t05_17891/20260611/t0035_1441416.html) |
| sh-list | [上海市文旅局 · 景区名录](https://whlyj.sh.gov.cn/4ajjq/20191008/0022-28627.html) |
| sz-heritage | [苏州市文旅局 · 文化遗产](https://wglj.suzhou.gov.cn/szwhgdhlyj/whyz/list_tt.shtml) |
| sz-city | [苏州市政府 · 跟着地名看苏州](https://www.suzhou.gov.cn/gzdmksz/gzdmksz.shtml) |
| sz-list | [苏州市文旅局 · 景区名录](https://wglj.suzhou.gov.cn/szwhgdhlyj/Ajqq/list_tt.shtml) |
| xm-guide | [教育部公开资料 · 厦门景点介绍（2018）](https://www.moe.gov.cn/jyb_xwfb/xw_zt/moe_357/jyzt_2018n/2018_zt21/18zt21_sssc/201810/W020181012369276003674.pdf#page=20) |
| xm-garden | [i厦门 · 植物园预约服务](https://ixm.xm.gov.cn/yyzx/202411/t20241106_97544.htm?type=web) |
| xm-jimei | [i厦门 · 集美区介绍](https://ixm.xm.gov.cn/qu/jm/) |
| dl-road | [交通运输部 · 大理山海与人文目的地](https://www.mot.gov.cn/xinwen/jiaotongyaowen/202512/t20251226_4184062.html) |
| dl-culture | [文化和旅游部 · 大理非遗体验](https://zhuanti.mct.gov.cn/fymstslvxlzs/xl_detail/9701.html) |
| dl-pagodas | [云南省公开资料 · 崇圣寺三塔](https://www.ynxc.gov.cn/uploadfile/s61/2024/0419/20240419094718599.pdf#page=10) |
| gz-routes | [广州市文旅局 · 城市文化游线路](https://wglj.gz.gov.cn/ztmb/gzhyn/lyxl/content/post_8829858.html) |
| gz-list | [广州市文旅局 · 景区名录（2026年10月）](https://wglj.gz.gov.cn/ggfw/lyl/lydwcx/content/post_11062517.html) |
| wh-list | [武汉市政府 · 景区介绍与名录](https://www.wuhan.gov.cn/sy/whyw/202312/t20231229_2331934.shtml) |
| wh-qingchuan | [武汉市文旅局 · 晴川阁介绍](https://wlj.wuhan.gov.cn/zfxxgk/fdzdgknr/jgjj/zsdw/202008/t20200827_1437251.shtml) |
| wh-streets | [武汉市交通运输局 · 古德寺与历史街区](https://jtj.wuhan.gov.cn/jtzx/zwdt/202403/t20240318_2373945.shtml) |
| wh-history | [武汉市政府 · 黎黄陂路历史街区](https://www.wuhan.gov.cn/whyw/bmdt/202411/t20241111_2482818.shtml) |
| qd-coast | [青岛海滨风景区 · 景区介绍](https://www.qdseaside.cn/mobile/about.asp?id=1) |
| qd-city | [青岛市政府 · 扬帆青岛](https://www.qingdao.gov.cn/yfqd/) |
| qd-mountain | [青岛政务网 · 崂山山海景观](https://www.qingdao.gov.cn/zwgk/xxgk/whly/gkml/gzxx/202410/t20241014_8423954.shtml) |
| zjj-city | [湖南省文旅厅 · 印象张家界](https://whhlyt.hunan.gov.cn/whhlyt/wldhzjj/wldh_zjj.html) |
| zjj-tianmen | [湖南省文旅厅 · 天门山](https://whhlyt.hunan.gov.cn/whhlyt/wldhjqjd/202208/t20220816_27583771.html) |
| zjj-lake | [湖南省文旅厅 · 宝峰湖](https://whhlyt.hunan.gov.cn/whhlyt/wldhjqjd/202208/t20220816_27583716.html) |
| zjj-canyon | [湖南省文旅厅 · 张家界大峡谷](https://whhlyt.hunan.gov.cn/whhlyt/wldhjqjd/202208/t20220816_27583769.html) |
| zjj-culture | [湖南省文旅厅 · 民俗风情体验](https://whhlyt.hunan.gov.cn/whhlyt/wldhlylx/202208/t20220816_27584143.html) |

## 本轮验证

- `npm test`：15/15，含原11项与4项扩展校验。覆盖8城48条内容/来源、全站151ID唯一性、原127ID归属兼容、24新景点搜索及省市归属、新城市六景点三日草稿、跨天移动与序列化、旧版上海计划读取。
- TypeScript/生产构建通过，无超500kB JavaScript分块告警；入口JS为457.87kB（gzip147.89kB），目录数据随业务页按需加载。
- 34省地图校验通过；`git diff --check` 通过（按原Windows文件CRLF行末校验）。
- Chrome托管预览：逐一打开8座城市，确认每城6卡片；每城一个新增景点详情和来源区块已打开。
- 喜洲古镇鼠标搜索选择后云南/大理面板保持打开，进入城市保留喜洲选中；大理6候选进入计划，生成3天6景点、修改标题/备注、苍山跨天移动、刷新恢复均通过。
- 成都8标记仍在，洛带详情往返保持选中与画廊位置（1240px）。已查看上海网格、厦门首屏与8城目录截图。
- 本轮没有重跑真实手机手势、全部48条详情UI或生产环境端到端测试；不计为已验收。

## 发布

继续沿用原仅所有者可见站点及其访问范围；本轮精确源码与构建由source helper同步并打包，发布结果见Sites站点记录。

## 八城实拍补充更新（2026-12-02）

上海、苏州、厦门、大理、广州、武汉、青岛、张家界48张景点实拍已完成来源/许可整理并落地本地，覆盖8处城市头图、卡片、详情、全国入口与推荐面板；照片署名可展开查看。当前自动测试18项，逐城56个图片位置加载检查通过。此前文中本批“照片未补”的描述为历史状态，其余缺失素材仍待完善。完整清单与边界见 [photo-credits.md](photo-credits.md)。
