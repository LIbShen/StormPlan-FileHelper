# FileHelper - 文件助手

智能文件管理助手 / Intelligent File Management Assistant

## 功能特性

- **文件扫描与管理**: 扫描指定文件夹，浏览和管理文件
- **AI 智能分析**: 使用 AI 分析文件作用、所属应用、是否可删除
- **下载监控**: 监控新下载的文件，自动提醒和整理
- **安全卸载**: 卸载应用并清理残留文件

## 技术栈

- Electron - 跨平台桌面应用框架
- HTML/CSS/JavaScript - 前端技术
- Node.js - 后端逻辑

## 开发指南

### 环境要求

- Node.js 18+
- npm 9+

### 安装依赖

```bash
cd file-helper
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建应用

```bash
npm run build
```

构建完成后，安装包将在 `build` 目录中生成。

## AI 服务商配置

在设置页面配置您选择的 AI 服务商和 API Key：

- NVIDIA NIM
- OpenAI
- Anthropic (Claude)
- Ollama (本地)
- 深度求索 (DeepSeek)
- Google Gemini
- 月之暗面 (Moonshot)
- 自定义端点

## 许可证

MIT License
