# 第 11 章：产品边界与 Java 工程骨架

> 五、Java 生产工程 · 建议 2–4 小时（含开发与验证）

把能回答问题的实验变成有明确责任边界的服务。

## 学习目标

- 先设计能力，不先选框架：能解释其职责与边界
- 技术路线与版本：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 11.1 先设计能力，不先选框架

列出用户目标、数据来源、允许动作、失败代价与验收指标。健康助手可整理用户授权记录及指南、研究助手可检索公开资料、运维助手可读指标并生成变更申请。模型不承担身份校验、医学诊断或业务事务。确定性流程优先用代码；只有需要动态选择工具时才引入 Agent。

## 11.2 技术路线与版本

以 Java 21、Spring Boot 4.2.0、Spring AI 2.1.0 为新建项目的学习基线（官方 2026-11 GA）；旧项目可保留兼容的 1.x/Boot 3.x，不混用 API。Spring AI 2.x 工具循环位于 ToolCallingAdvisor；2.1 引入 Session API、工具确认及动态工具发现。通过 BOM 管理依赖。先使用 Spring Initializr 生成 Maven 工程，选择模型 Starter、Web、Validation、Actuator、Security、OAuth2 Resource Server，按章节增加 JDBC、MCP 和向量库。

## 11.3 模块划分

api 接受请求与输出事件；runtime 管理任务与模型循环；context 组装视图；tool 执行器与授权；knowledge 检索；session 保存消息；policy 安全决策；domain 实现业务；infra 对接模型、数据库、MCP。先做模块化单体而非微服务。

## 11.4 动手与过关

建立工程，添加模型配置的环境变量，调用 ChatClient 实现一次真实问答；为不同用户创建独立会话。无凭证时启动失败或关闭模型能力，不静默使用假结果。用测试替身验证接口契约，真实模型测试独立运行。验收：能画出各模块依赖图、解释每层为何存在，并完成一次真实调用。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```java
// Spring AI ChatClient：片段，放入注入了 chatClient 的服务
String answer = chatClient.prompt()
    .system("只依据已授权的证据回答，缺少证据时说明。")
    .user(question)
    .call().content();
```

## 本章参考资料

- [Spring AI 官方文档](https://docs.spring.io/spring-ai/reference/) — 框架入口
- [Spring AI 2.1 GA](https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/) — 版本及兼容关系
- [Spring AI Tool Calling](https://docs.spring.io/spring-ai/reference/api/tools.html) — 工具循环及扩展

---
[← 第 10 章](10-frameworks-and-production.md) · [返回目录](../README.md) · [下一章 →](12-runtime-and-streaming.md)
