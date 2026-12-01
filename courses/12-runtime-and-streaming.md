# 第 12 章：工具调用与 Agent Runtime：从一次问答到多轮执行

> 五、Java 生产工程 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/12/main/lab/build/StageRuntime.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1)

## 学习目标

- 手画 tool call 的双轮消息流程
- 理解 Spring AI 2.x 的手动与自动执行区别
- 用真实请求观察轮数预算、取消与事件回放

## 1. 为什么需要工具

用户问「按照我们的研究规范，我该怎样引用资料？」训练数据无法保证知道我们的规则，所以增加 read_guide，只返回固定合成指南 G1。模型获得名称、描述及参数 Schema，不会直接运行 Java。第一次模型响应可能包含 assistant.tool_calls：name=read_guide、arguments={}、id=call_1，这不是最终答案。

## 2. 完整两轮消息

第一轮：system、user、tools 定义→模型返回工具请求。运行时校验并执行 guide()，将结果作为匹配 call_1 的 tool 消息。第二轮输入包括原问题、assistant 工具请求、tool 结果；模型据此继续调用或回答。只把工具结果当新的 user 消息会丢失协议关联。Spring AI 的 conversationHistory() 保留对应消息。

## 3. 逐步改造代码

从第 11 章复制 StageRuntime，加入 @Tool 的 Tools 内部类（每个请求创建一个实例，预算与身份不共享）。ToolCallbacks.from(tools) 产生回调及 Schema；按 mode 筛选允许的回调；ToolCallingChatOptions 把目录放入 Prompt。调用 ChatModel.call 后检查 hasToolCalls()，有请求就通过 ToolCallingManager.executeToolCalls 执行，再用 result.conversationHistory() 构造下一次 Prompt。无调用时提取最终文本。Tools.use() 在真正执行时再次检查模式和预算，不以目录可见性作为安全保证。

## 4. 如何避免无限循环和异常副作用

MAX_ROUNDS=4、MAX_TOOLS=3；第 4 轮仍要求工具时不执行，工具预算用尽拒绝。轮数、工具次数、总耗时、Token、费用、并发是不同预算。模型调用超时不等于下游写入失败；本章只做只读工具。生产还要按供应商结束原因判断截断/内容过滤，不能仅凭没有 tool_calls 就认定成功，并实现每用户/任务的总费用与时间限制。

## 5. 真正的流式输出是另一条路径

新增 TextStream.java：ChatModel.stream(new Prompt(question)) 返回 Flux<ChatResponse>，过滤空文本，发送 SSE text.delta，结束时发送 stream.completed；离线用两段固定文本，真实模型才返回生成增量。每段不是必然等于一个 Token。subscription 与 SseEmitter 生命周期绑定。这个接口只允许 chat，不执行工具。工具参数流可能分多个片段，必须聚合完整调用后校验和执行；不能每片执行一次。第 19 章的任务事件流是另一回事。

## 6. 运行并自己增加一个工具

启动 -Dlesson=12，脚本请求 guide 模式。OFFLINE 应包含 Guide G1、tool:read_guide；live 下观察 model.round 和 tool 事件（模型是否选择工具并非确定）。另向 POST /api/text-stream 发送 {"question":"Hello","mode":"chat"}，curl -N 可看到 text.delta 和 stream.completed。若 PowerShell 的 JSON 引号有兼容问题，用 UTF-8 request.json 配合 curl.exe --data-binary @request.json。新增 get_project_code 只读工具，挂载到指定模式且 use() 再校验，编写一个正例与一个拒绝反例。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
var options=ToolCallingChatOptions.builder().toolCallbacks(callbacks).build();
var manager=ToolCallingManager.builder().build();
Prompt prompt=new Prompt(messages,options);
for(int i=0;i<MAX_ROUNDS;i++){
    events.add("model.round:"+(i+1));
    ChatResponse response=model.call(prompt);
    if(!response.hasToolCalls())return new Reply(text(response),"LIVE",List.copyOf(events));
    if(i==MAX_ROUNDS-1)throw new IllegalStateException("round budget exhausted");
    var result=manager.executeToolCalls(prompt,response);
    if(result.returnDirect())throw new IllegalStateException("unexpected direct result");
    prompt=new Prompt(result.conversationHistory(),options);
}
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=12 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=12 spring-boot:run
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 12
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

### 文本 SSE

独立文本流；源码 TextStream.java。

```http
POST /api/text-stream
Content-Type: application/json

{"question":"Hello","mode":"chat"}

# SSE: event: text.delta / event: stream.completed
```

文本片段不是完整工具请求。

## 官方依据与阅读重点

- [ChatModel Tool Calling](https://docs.spring.io/spring-ai/reference/api/tools/chatmodel-tool-calling.html) — 真实执行循环
- [ToolCallingAdvisor](https://docs.spring.io/spring-ai/reference/api/tools/tool-calling-advisor.html) — 自动循环
- [ChatClient API](https://docs.spring.io/spring-ai/reference/api/chatclient.html) — stream 与 call

---
[← 上一章](11-production-architecture.md) · [返回目录](../README.md) · [下一章 →](13-context-session-memory.md)
