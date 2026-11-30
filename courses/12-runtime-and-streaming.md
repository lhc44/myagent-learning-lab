# 第 12 章：Agent Runtime、流式输出与运行预算

> 五、Java 生产工程 · 建议 2–4 小时（含开发与验证）

掌握真正的执行控制权，而不只是调用 chat API。

## 学习目标

- 三条数据流：能解释其职责与边界
- 运行循环与预算：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 12.1 三条数据流

模型流式输出不是任务流式执行。区分模型文本增量、工具调用参数增量和应用事件。工具参数必须聚合完整再校验执行；不能每收到一段 JSON 就执行。前端用 SSE 或 WebSocket 接收 run.started、text.delta、tool.started、tool.finished、run.completed 等事件；SSE 断开不必等于任务取消。

## 12.2 运行循环与预算

Runtime 执行：准备授权工具与上下文→模型→验证工具请求→执行→追加成对消息→再调用模型。固定总轮数、工具次数、总耗时、输入输出 token 和金额预算；超限输出可解释的部分结果。读取工具允许有限并发，存在依赖的写操作按顺序。异常分类为参数错误、权限拒绝、暂时失败与未知结果。

## 12.3 框架落地

Spring AI 2.x 使用 ToolCallingAdvisor，适合短任务；需要精确审批、跨天恢复或定制调度时，使用显式运行循环或持久化工作流。不要同时让框架自动执行工具又让自研循环执行同一调用。模型路由基于任务、能力、数据合规与预算；写入结果未知时不得盲目切换模型重新执行。

## 12.4 动手与过关

实现 RunController 与 RunService；模拟工具超时、流中断、模型重复调用；使用服务端 runId 串联事件，支持取消及重连。验收：最大预算严格生效；取消后禁止启动新操作；同一工具调用不会因 SSE 重连再次执行；正常流和错误流都有终止事件。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```java
// 运行循环伪代码：框架内部循环必须关闭或不使用
while (budget.hasRemaining() && !cancelled()) {
    ModelTurn turn = model.next(context.view());
    if (turn.isFinal()) return turn.answer();
    for (ToolRequest request : turn.requests()) {
        budget.consumeTool();
        context.appendResult(gateway.execute(principal, request));
    }
}
return partialResult();
```

## 本章参考资料

- [Spring AI Tool Calling](https://docs.spring.io/spring-ai/reference/api/tools.html) — 工具循环及扩展
- [Spring AI 官方文档](https://docs.spring.io/spring-ai/reference/) — 框架入口
- [Spring AI 可观测性](https://docs.spring.io/spring-ai/reference/observability/index.html) — 指标、追踪

---
[← 上一章](11-production-architecture.md) · [返回目录](../README.md) · [下一章 →](13-context-session-memory.md)
