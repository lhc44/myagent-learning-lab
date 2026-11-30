# 第 16 章：MCP Server 与 Client：从工具到生态接入

> 六、知识与外部能力 · 建议 2–4 小时（含开发与验证）

用标准协议连接 Java 业务与外部智能体。

## 学习目标

- 协议分层：能解释其职责与边界
- 服务端实现：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 16.1 协议分层

Host 管理多个 Client；Client 与 Server 协商并交互。Tools 用于操作，Resources 提供上下文，Prompts 提供模板，三者不强制齐全。STDIO 通过进程标准流；Streamable HTTP 依赖 HTTP 服务端，旧 SSE 仅用于兼容。协议版本会演进，必须验证客户端与 SDK 协商结果。

## 16.2 服务端实现

用 Spring AI MCP Starter 或 Java SDK 注册工具、资源、提示词。将业务 Service 与协议适配层分离。设计明确的 Schema、结构化结果、可解释的错误与只读/破坏性声明；声明不是权限。HTTP 启动并绑定合适网卡；STDIO 禁止 stdout 日志，客户端负责启动。两个模式分别进行 Inspector 测试。

## 16.3 客户端与动态发现

初始化、列举实际能力、调用工具并检查错误、处理变更与断线。工具名称按 serverId 命名空间隔离；只挂载允许的服务与能力。大工具库先按身份过滤目录再检索，Spring AI 2.1 Tool Search 可按需发现工具；调用时再授权。防止第三方工具描述注入和工具版本悄悄变更。

## 16.4 动手与过关

建立独立 MCP 模块，暴露 search_knowledge、read_record（只读），以及一项需审批的 request_action。至少注册一个 Resource 与 Prompt。用 Inspector 验证两种传输、工具错误、资源读取、提示词获取；实际连接 CodeBuddy 或自研 Client。验收：未授权调用拒绝、服务重启可重新发现、协议兼容矩阵记录在案。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```json
{"mcpServers":{"knowledge":{"command":"java","args":["-jar","knowledge-mcp.jar"]}}}
```

## 本章参考资料

- [MCP 规范](https://modelcontextprotocol.io/specification/) — 协议及版本
- [MCP Java SDK](https://github.com/modelcontextprotocol/java-sdk) — 官方 Java 实现
- [Spring AI Tool Search](https://docs.spring.io/spring-ai/reference/api/tools/tool-search-tool.html) — 工具按需发现
- [Spring AI 官方文档](https://docs.spring.io/spring-ai/reference/) — 框架入口

---
[← 上一章](15-internet-retrieval.md) · [返回目录](../README.md) · [下一章 →](17-skills-and-tools.md)
