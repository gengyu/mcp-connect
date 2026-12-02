# mcp-connect

一个用于开发和调试 MCP（Model Context Protocol）系统的 Web 应用：用自然语言下达指令，由 LLM 规划并调用 MCP 工具，过程可视、可追踪。

## 功能

- 自然语言对话，LLM 自动选择并调用 MCP 工具
- 工具列表动态注入，支持多轮工具调用与结果回传
- 可视化查看工具定义、调用参数与执行结果
- 内置设置页，可配置 LLM 与 MCP 服务
- WebSocket 实时推送对话与执行状态

## 技术栈

- **backend**：NestJS + Socket.IO，负责 LLM 调用、MCP 客户端与工具编排
- **frontend**：Vue 3 + Vite + Pinia + TailwindCSS，提供对话、工具与设置界面

## 快速开始

```bash
# 安装根目录、backend、frontend 依赖
npm run install:all

# 配置后端环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env，填入 OPENAI_API_KEY

# 同时启动前后端
npm run dev
```

默认地址：

- 前端：<http://localhost:5173>
- 后端：<http://localhost:3001>

## 目录结构

```text
backend/    NestJS 服务：llm / chat / mcp 模块
frontend/   Vue 3 界面：Chat / Tools / Settings
docs/       需求与设计说明
```

## 说明

项目用于 MCP 客户端与工具调用的学习、开发和调试。接入第三方 MCP Server 前，请确认其权限范围与数据访问边界；不要把包含密钥的 `.env` 提交到仓库。

## License

MIT © 2026 gengyu
