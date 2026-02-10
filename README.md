# 体重控制游戏 2.0 (React + Tauri 版)

这是一个基于 React 和 Tauri 构建的跨平台体重控制游戏应用。
⚠NSFW⚠如果你不明白这是什么，请不要使用。本项目not safe for work

## 功能特性

- **多阶段管理**：早晨、日间、晚间三个阶段的详细记录。
- **数据统计**：可视化的体重、饮水、Edge次数趋势图。
- **特殊机制**：包含惩罚系统、救济奖励系统等游戏化元素。
- **跨平台**：支持 Windows, macOS, Linux (通过 Tauri) 以及 Android (通过 Tauri Mobile 或 Capacitor)。

## 开发环境设置

1. **安装依赖**
   ```bash
   npm install
   ```

2. **启动开发服务器 (Web 模式)**
   ```bash
   npm run dev
   ```
   这将启动一个本地网页服务器，你可以在浏览器中访问。

3. **启动桌面应用 (Tauri)**
   如果尚未初始化 Tauri，请先运行：
   ```bash
   npx tauri init
   ```
   然后启动应用：
   ```bash
   npm run tauri dev
   ```

## 构建发布

- **Web 版本**: `npm run build`
- **桌面版本**: `npm run tauri build`

## 项目结构

- `src/components/`: 所有 UI 组件
- `src/context/`: 全局状态管理 (GameContext)
- `src/utils.js`: 核心计算逻辑
- `src/App.jsx`: 应用入口

## 注意事项

- 首次运行时，请确保已安装 Node.js 和 Rust (如果使用 Tauri)。
- 移动端支持需要配置 Tauri Mobile 环境。
