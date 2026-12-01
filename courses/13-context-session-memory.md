# 第 13 章：上下文工程详解：会话、Token、压缩、记忆与召回

> 五、Java 生产工程 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/13/main/lab/build/ContextState.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1) · [SessionApiTest](../enterprise/build-along/stages/13/test/lab/build/SessionApiTest.java)

## 学习目标

- 区分数据库历史、当前模型上下文、长期记忆和任务状态
- 实现完整问答轮次的裁剪并验证删除
- 了解生产级压缩与 Spring AI Session API 的升级路径

## 1. 模型为什么会记住前文

第一次发送 system=你是助手、user=实验代号青松，返回 assistant=已了解。第二次如果只发送 user=代号是什么？且 API 不保留服务端会话，模型不知道第一轮。应用重新发送 system、user1、assistant1、user2 才让它看见。会话 ID 是历史存储标识，不是权限凭证。一人可有多个 session，一个 session 可有多个 run，一个 run 可有多次模型 round。某些供应商也支持 response ID 或会话状态，但应用仍要管理授权、保留与删除。

## 2. Token 窗口与真实预算

教学例子：窗口 16,000 Token，输出预留 2,000，系统指令 1,000，工具定义 1,500，当前问题 500，安全余量 1,000，剩 10,000 给历史、知识和记忆。真实窗口与计量依模型确定，汉字、代码、英文 Token 比例不同；消息条数和字符数都不等于 Token。每一轮还可能出现大工具结果，所以必须检查全部输入，而不是只裁剪历史。长文档可存入受授权的 artifact，只返回来源 ID 和必要摘录，需要时分页。

## 3. 四个概念分别存在哪里

会话日志保存原始事件，供审计或按权限找回；活动视图是模型实际看见的上下文；长期记忆是跨会话、用户允许保存的事实或偏好，带用途、来源、时间；任务状态是程序的确定性进度、审批、预算。摘要不能充当任务状态或用户权限。Prompt caching 是复用相同前缀计算，不是长期记忆。健康助手可以记住用户偏好简短回答，但不应默认永久存储完整报告。

## 4. 手写 ContextState，看见上下文怎么变

新增 Session(owner,turns)、Saved(owner,text)、View(recent,recalled,memories)。StageApi 先创建 session，chat 时 own() 检查归属，在本地会话锁中构建 View、调用 Runtime、保存完整问答对。recent() 从最新完整轮向前加，放不下就停止，reverse 恢复时间顺序。旧轮 100 字符、新轮 40、预算 50，只有新轮保留；不能切出只有 tool result 而没有 tool call 的消息。此版跨轮仅保存最终问答，轮内工具配对由 manager 维护，1200 是字符教学预算，不是假装精确 Token。

## 5. 滑动窗口、压缩、召回并不一样

窗口只保留最近轮次；召回用当前问题查窗口之外相关信息，本章采用 contains 并返回两个有边界的摘录；摘要压缩将旧轮变为短内容，如「青松是项目代号，日期尚未确认」，必须保留来源且不能把推测升级为事实。显式记忆通过 POST /memories 保存、DELETE 删除；另一 session 也能读取同一用户的授权记忆。删除记忆不等于删除原历史和摘要，真实产品需设计数据清理策略。

## 6. 真正的 Spring AI 2.1 Session API

本章 SessionApiTest 使用官方 spring-ai-session：DefaultSessionService + InMemorySessionRepository，记录三轮问答，compact(lastTurns(1)) 后 getMessages 仍是六条，getActiveMessages 只剩最新两条。直接运行指定测试，验证压缩修改视图而非删除原日志。生产可引入 spring-ai-starter-model-session-jdbc，SessionAdvisors 组合内层 memory 与外层 turn advisor；每次调用传 sessionId，先授权归属。TokenCountTrigger 与 WindowCompactionStrategy.tokenBudget 使用估算器，ChatModelSummarizer 可生成摘要。最新轮单独超窗仍可能被保留，发送前必须另有总预算检查。不要同时手动拼相同历史。

## 7. 运行、修改、证明自己懂了

启动 -Dlesson=13。脚本创建 session、发青松、保存记忆、查看 GET /api/sessions/{id}/context?q=青松、删除记忆。新建 session：recent 为零，同一 local 用户的显式记忆可见；删除后记忆表不再返回。修改 ContextState 中 1200 为 100，发送长问题，观察旧轮离开 recent 再尝试关键词召回。运行 mvn -f enterprise/build-along/pom.xml -Dlesson=13 -Dtest=SessionApiTest test。恢复预算。生产练习：为真实 tokenizer、摘要来源和删除、语义召回添加测试，使用数据库版本锁或每会话队列解决多实例竞争。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
static List<Turn> recent(List<Turn> history,int budget) {
    List<Turn> result=new ArrayList<>();
    for(int i=history.size()-1;i>=0;i--){
        Turn t=history.get(i);
        int cost=t.question().length()+t.answer().length()+8;
        if(cost>budget)break;
        result.add(t);budget-=cost;
    }
    Collections.reverse(result);
    return List.copyOf(result);
}
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=13 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=13 spring-boot:run
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 13
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

### 原生压缩

真实 SessionApiTest，原日志不变，活动视图只留最近轮。

```java
var result=service.compact(id,request->true,
    WindowCompactionStrategy.builder().lastTurns(1).build());
assertFalse(result.isUnchanged());
assertEquals(6,service.getMessages(id).size());
var active=service.getActiveMessages(id);
assertEquals(2,active.size());
```

可执行测试在 stages/13/test/lab/build/SessionApiTest.java。

## 官方依据与阅读重点

- [Anthropic Context Engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 有限上下文取舍
- [Session Concepts](https://docs.spring.io/spring-ai/reference/api/session/concepts.html) — 事件、轮次、活动视图
- [Compaction](https://docs.spring.io/spring-ai/reference/api/session/compaction.html) — Token、窗口、摘要
- [Session Advisors](https://docs.spring.io/spring-ai/reference/api/session/chat-client.html) — Advisor 的实际位置
- [Session Recall](https://docs.spring.io/spring-ai/reference/api/session/recall.html) — 旧事件召回

---
[← 上一章](12-runtime-and-streaming.md) · [返回目录](../README.md) · [下一章 →](14-rag-and-knowledge.md)
