# 第 12 章：Agent Runtime、流式输出与运行预算

> 五、Java 生产工程 · 建议 2–4 小时：讲解、运行、修改、验证

让程序不只是回答一次，而是决定接下来查什么。把任务生命周期和模型生命周期区分开来。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 手画 tool call 的双轮消息流程
- 理解 Spring AI 2.x 的手动与自动执行区别
- 用真实请求观察轮数预算、取消与事件回放

## 12.1 一次工具调用到底发生什么

假设用户问研究规范。模型收到问题及 search_knowledge 定义，输出调用意图（工具名、参数、调用 ID），并没有执行 Java。Runtime 把请求交给 ToolCallingManager，Java 方法返回真实证据。工具执行结果与上一条模型请求配对进入下一次 Prompt。模型看到结果才形成答案。

在 2.x 中 ChatModel 不自动执行工具，ChatClient 通常通过 ToolCallingAdvisor 自动循环。我们的实现选 ChatModel，是为了让你看清控制权在哪里。切换为 ChatClient 时不能再手动执行同一请求。

## 12.2 代码怎么串起来

打开 AgentRuntime.java，找到 ToolCallbacks.from(tools)。它从 Java @Tool 方法产生 Schema 与回调。filter 根据模式挑选允许的工具，然后 ToolCallingChatOptions 把它们交给模型。Prompt 首轮包含 system、历史、当前 user。

for 循环先检查任务状态，再 model.call(prompt)。response.hasToolCalls() 为 false 时返回最终文本；否则 manager.executeToolCalls 执行并提供 conversationHistory，下一轮把它作为完整消息列表。注意，不要只把工具结果写成普通 user 消息。

## 12.3 为什么需要任务队列和预算

Runs 的线程池只有两个 worker，等待队列最多 16，避免无限排队。每次任务写入 QUEUED，worker 原子领取后变 RUNNING，正常完成写 SUCCEEDED，异常写 FAILED。MAX_ROUNDS=4 和 MAX_TOOLS=6 分别限制推理与工具执行；一个响应可能有多个工具，所以只限制模型轮次不够。

这里的工具调用总数在实际方法入口扣减；达到预算后的后续调用不执行业务。生产还需精确 token/费用、总时间和按用户并发配额。模型请求最多 30 秒且关闭自动重试；取消后不再接受新的工具调用，但已经开始的外部动作不能保证撤回。

## 12.4 事件流实验

GET /runs/{id}/events 返回持久化事件，after 参数以 seq 为游标。/stream 以 SSE 格式回放一批已有事件并结束。断线重连只读取事件，不重新执行任务。SSE 不是模型 token 流；模型流式接口需要聚合完整工具参数后再执行。

先发起 research，再轮询 events；找到 model.round 和 tool.called 的顺序。离线模式不会产生模型轮次，因此真实调用是本节必做。把 MAX_ROUNDS 改小，再让模型执行多步骤任务；观察 FAILED，而非无限循环。扩展练习：按官方 streaming 示例聚合响应后再执行工具，并增加 text.delta 事件。

## 源码精读

```java
        Prompt prompt=new Prompt(messages,options);
        for(int round=0;round<MAX_ROUNDS;round++){
            if(!"RUNNING".equals(store.state(rid)))throw new IllegalStateException("cancelled");
            store.event(rid,"model.round","round "+(round+1));
            ChatResponse response=model.call(prompt);
            if(!response.hasToolCalls()){
                String answer=response.getResult().getOutput().getText();
                if(answer==null||answer.isBlank())throw new IllegalStateException("empty model output");
                return answer;
            }
            if(round==MAX_ROUNDS-1)throw new IllegalStateException("round budget");
            // Re-check at every actual tool entry, not merely discovery.
            var result=manager.executeToolCalls(prompt,response);
            if(result.returnDirect())throw new IllegalStateException("unexpected direct tool return");
            prompt=new Prompt(result.conversationHistory(),options);
        }
        throw new IllegalStateException("round budget");
    }
}

```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 12

GET /api/runs/{id}/events?after=0
GET /api/runs/{id}/stream?after=0
POST /api/runs/{id}/cancel
```

**验收：** 事件带 seq；重读不会触发第二次运行。真实模型工具调用在预算内完成，取消后的新工具请求被拒。

## 官方参考与阅读重点

- [Spring AI ChatModel 工具调用](https://docs.spring.io/spring-ai/reference/api/tools/chatmodel-tool-calling.html) — 手动工具循环与 conversationHistory
- [ToolCallingAdvisor](https://docs.spring.io/spring-ai/reference/api/tools/tool-calling-advisor.html) — 自动执行循环
- [Spring AI 可观测性](https://docs.spring.io/spring-ai/reference/observability/index.html) — 追踪与模型指标

---
[返回目录](../README.md) · [上一章](11-production-architecture.md) · [下一章](13-context-session-memory.md)
