# 寻境中国 · Explore China

一个电影感风格的中国旅游探索 Web 应用。以沉浸式首页、交互式全国地图与省份推荐为入口，带你探索中国的城市与景点。

> 当前为第一版（T0–T1）：已完成首页与全国地图探索，城市深度探索（T2）待开发。

## ✨ 功能特性

- **沉浸式首页**：全屏风景、电影感排版与「开始探索」入口。
- **全国地图**：SVG 渲染 34 个省级行政区，含南海诸岛与九段线。
- **地图交互**：滚轮 / 按钮 / 双指缩放、拖拽平移（已人工验收）。
- **省份探索**：悬停高亮与名称提示，点击选中打开推荐面板。
- **省份推荐面板**：桌面端侧边抽屉、移动端底部抽屉，含代表城市与目的地简介。
- **状态恢复**：进入城市再返回，省份选中与地图视图状态完整恢复。

## 🛠 技术栈

- **React** + **Vite** + **TypeScript**
- **Tailwind CSS**（深色电影感主题）
- **Framer Motion**（动画与过渡，遵循 `reduced-motion`）
- **React Router**（路由与 `location.state` 状态传递）
- **SVG + GeoJSON**（地图渲染与投影）

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器（http://localhost:5173）
npm run dev

# 类型检查
npx tsc -b

# 生产构建
npm run build
```

## 📁 项目结构

```
src/
  app/          # 应用入口与路由
  components/
    map/        # 全国地图（ChinaMap）
    panels/     # 省份推荐面板（ProvincePanel）
    layout/     # 布局（Header / PageShell / ResponsiveDrawer）
    ui/         # 基础 UI 组件
  pages/        # 首页 / 全国地图 / 城市页 / 景点详情页
  lib/          # 地理投影与工具函数
  data/         # 数据加载与类型校验
  types/        # TypeScript 类型定义
  styles/       # 全局样式与主题变量
data/           # 省份 / 城市 / 景点 JSON 数据
public/images/  # 图片素材
scripts/        # 数据校验脚本
```

## 📦 数据与图片来源

- **地图数据**：基于用户提供的 GeoJSON（DataV.GeoAtlas，GCJ-02 坐标系），用于省级行政区边界渲染。
- **图片素材**：存放于 `public/images/`，图片来源、作者与授权信息见各目录下的 `credits` 文件。

## 🗺 当前进度

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| T0 | 项目初始化 | ✅ 已完成 |
| T1 | 首页 + 全国地图探索 | ✅ 已完成（T1.4 已验收） |
| T2 | 城市深度探索（地图 + 景点画廊） | ⏳ 待开发 |

详细任务拆分与验收状态见 [TODO.md](./TODO.md)。
