# Java Agent 生产工程实施指南

先使用 [第 11–18 章独立工程检查点](build-along/README.md)，再迁移到 [第 19–22 章持久化 Workshop](workshop/README.md)。以下为完整生产架构施工图，教学实现与生产差距在 workshop README 明确列出。以模块化单体开始，使用 Java 21、Spring Boot 4.2.0、Spring AI 2.1.0（官方 GA 兼容组合）。先安装 JDK 和 Maven；运行 java -version、mvn -version。用 https://start.spring.io/ 建立项目，锁定版本并提交 pom.xml。选择 Web、Validation、Actuator、Security、OAuth2 Resource Server 和适合供应商的 Spring AI 模型 Starter。密钥只在本地环境配置，不提交 Git。

## 项目建议目录

- api：会话和任务 API、事件流
- runtime：模型循环、预算、取消、工作流
- context：事件视图、压缩、召回、记忆
- knowledge：文档入库、检索、引用、互联网接口
- capabilities：工具、MCP、Skills 注册表
- security：主体、授权、数据策略、审批
- persistence：会话事件、任务状态、Outbox
- domain：任选业务场景，独立于框架
- evaluation：黄金案例、回归、指标

## 推荐数据契约

| 实体 | 关键字段 | 约束 |
|---|---|---|
| Session | id, tenant, owner, version | 每次访问核对所有权 |
| Event | sessionId, seq, runId, kind, payloadRef | seq 唯一，保留策略可清理 |
| Run | id, sessionId, status, budget, version | 状态转换事务化 |
| ToolExecution | runId, callId, capabilityVersion, status, idempotencyKey | 唯一键、结果未知可对账 |
| Approval | runId, callId, paramsHash, approver, expiresAt, usedAt | 一次性使用、绑定参数 |
| Evidence | sourceId, version, ACL, citation, contentRef | 先授权再检索 |
| Memory | owner, purpose, sourceRef, expiresAt | 可查看、删除与撤回 |

## 建议开发 API

POST /sessions；POST /sessions/{id}/runs；GET /runs/{id}/events（SSE）；POST /runs/{id}/cancel；POST /approvals/{id}/decision；GET /sessions/{id}/messages；DELETE /memories/{id}。所有资源 ID 都必须在服务端鉴权，不能只靠 UUID 难猜。

## 统一场景切换

健康助手：合成健康记录、公开指南、健康趋势整理；禁用自动诊断和处方。研究助手：公开网页、搜索 API、报告草稿；禁止向第三方发送用户秘密。运维助手：测试服务器指标、日志、变更申请；生产执行需要权限、审批和回滚。每个领域实现自己的 Tool、Policy、Retriever 和 Evals，而不重写 Runtime。

## 实验方法

第 11 章建立真实模型调用；第 12–13 章实现会话、流式事件和预算；第 14–17 章加入检索、互联网和 MCP/Skills；第 18–20 章完善身份与持久化执行；第 21–22 章进行测试与部署。先用合成数据和模拟执行器测试，再接授权的真实系统。每章提交代码、测试和失败分析；先看 [验收矩阵](ACCEPTANCE.md)。

官方框架版本依据：[Spring AI 2.1 GA](https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/)；[Spring Boot](https://spring.io/projects/spring-boot)。

## 可执行 Java 核心实验

[CoreLab](core-lab/README.md)：不消耗模型额度，用 12 个断言验证上下文裁剪、预算、租户隔离和审批绑定。
