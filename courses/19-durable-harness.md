# 第 19 章：持久化 Harness：长任务、审批与恢复

> 七、安全与可靠运行 · 建议 2–4 小时（含开发与验证）

让任务在断线、重启和人工等待之后仍然可控。

## 学习目标

- 状态机：能解释其职责与边界
- 审批设计：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 19.1 状态机

任务状态 NEW/RUNNING/WAITING_APPROVAL/SUCCEEDED/FAILED/CANCELLED；工具状态 PROPOSED/APPROVED/EXECUTING/SUCCEEDED/FAILED/UNKNOWN。数据库保存任务、步骤、事件、预算与 checkpoint。模型上下文不是任务状态；使用状态版本或数据库锁防止重复领取。

## 19.2 审批设计

高风险动作先生成预览：目标、精确参数、风险、执行账号、预计影响、回滚计划。批准绑定参数摘要、请求人、审批人、权限版本、有效期和一次性 nonce。执行时重新校验批准及权限，参数变更必须重新批准。Spring AI 2.1 Tool Call Confirmation 可支撑工具暂停，但应用仍要负责身份、业务授权和状态持久化。

## 19.3 副作用与失败恢复

数据库事务写入任务与 Outbox；Worker 领取任务，调用下游时使用稳定幂等键。网络超时不等于失败，标记 UNKNOWN 并查询真实结果后再重试。不能承诺分布式 exactly-once；在至少一次投递下实现幂等效果。回滚是独立业务动作，需要权限和验证，不一定可逆。

## 19.4 动手与过关

实现持久化 RunRepository、ApprovalRepository、Worker；用模拟外部服务执行通知草稿或测试环境操作。杀掉进程后恢复，重复投递，重复批准，审批过期，执行结果未知，权限撤销。验收：无未经批准的副作用；可恢复任务不会丢失；重复执行不会造成重复业务效果。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```text
PROPOSED -> WAITING_APPROVAL -> APPROVED -> EXECUTING
                                              |-> SUCCEEDED
                                              |-> FAILED
                                              |-> UNKNOWN -> reconcile
批准前后均校验身份、权限与参数摘要。
```

## 本章参考资料

- [Spring AI Tool Confirmation](https://docs.spring.io/spring-ai/reference/api/tools/tool-call-confirmation.html) — 工具确认
- [Spring AI Session API](https://spring.io/blog/2026/11/30/spring-ai-chat-memory-to-session-api/) — 事件日志、会话视图及召回
- [NIST AI 600-1](https://doi.org/10.6028/NIST.AI.600-1) — 生成式 AI 风险管理

---
[← 上一章](18-identity-and-security.md) · [返回目录](../README.md) · [下一章 →](20-workflow-and-multi-agent.md)
