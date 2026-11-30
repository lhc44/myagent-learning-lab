# 第 13 章：上下文工程：会话、压缩、记忆与召回

> 五、Java 生产工程 · 建议 2–4 小时：讲解、运行、修改、验证

为什么有的 AI 能记住前文，而直接调用 API 却不能？因为应用在第二次模型请求时重新组织了上下文。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/ContextBuilder.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 区分数据库历史、当前模型上下文、长期记忆和任务状态
- 实现完整问答轮次的裁剪并验证删除
- 了解生产级压缩与 Spring AI Session API 的升级路径

## 13.1 模型究竟看到了什么

第一次请求：system + user(我喜欢短答案)。第二次只发 user(你还记得吗)，大多数独立 Chat 请求不会自动知道前文。你需要读取历史，构建 system + user1 + assistant1 + user2。会话是存储边界，模型上下文是某一轮实际提交的内容，不是同一个对象。

本项目把完成的问答写到 turns，任务进度写 runs/events，用户显式记忆写 memories。当前执行中的工具调用和结果由 ToolCallingManager 保持配对；并未把完整工具消息持久化。这是学习版的边界，不是声称实现了全事件日志。

## 13.2 上下文窗口不是数据库容量

数据库可存很多轮，模型每次只能处理有限 token。输入预算应从窗口扣掉输出预留、系统说明、工具定义和安全余量。真实 tokenizer 依模型而定，不能用字符数直接当 token。本项目刻意只用 3000 字符预算教学。

ContextBuilder.recent 从最新完整轮次向前读取，整轮放不下就停止，最后 reverse 恢复时间顺序。假设旧轮 80 字符、新轮 40 字符、预算 50，只留下新轮，绝不会裁掉问题却留下对应回答。当前 user 另行追加，不受这段历史窗口删除。

## 13.3 长期记忆与压缩怎么做

memory 是用户明确保存的可修改事实或偏好，不应默认把整个聊天历史永久存入。POST /memories 保存，GET 列表，DELETE 删除。每次查找限制 owner 和 tenant，记忆仍是不可信数据而非系统指令。删除记忆不等于删除原始对话；真实删除功能须覆盖历史、索引、摘要与备份的保留策略。

进阶做法：完整事件日志不变，生成活动视图；把旧轮次压缩成带来源的摘要，必要时检索原文。Spring AI 2.1 SessionAdvisors 可自动组合 session turn 与 memory advisor，并在工具轮次间维护视图；使用时应替换本章手动历史逻辑，避免重复拼接。它不能替你实现会话 ACL。

## 13.4 亲手验证并改进

用同一 session 发两次 chat，OFFLINE 回复会显示 recent 数量。新建另一个 session 数量应为零。保存一条合成偏好，再聊天看 memory；删除后重试。用 bob 访问 alice 的 session，应被拒。重启服务确认问答仍在 H2 文件中。

扩展：实现 token 估算器接口、摘要记录与原文引用，再加按问题召回旧轮次。测试数字/时间不能在摘要中变造；未配对的工具消息不能单独保留。最终比较最近窗口、摘要与召回三种策略的质量、费用与延迟。

## 查看实际组装出的上下文

GET /api/sessions/{sid}/context?q=某问题 返回 View：recent 是完整问答；recalled 是旧轮次按字符二元组匹配后截取的摘录，带 turn#ID；explicitMemory 是用户显式记忆。AgentRuntime 将 View 重新组装给模型。这是抽取式压缩，不是生成式摘要。

## 源码精读

```java
    record View(List<Store.Turn> recent,String recalled,String explicitMemory){}
    View build(Identity p,String sid,String question){
        var all=store.history(p,sid);
        var kept=recent(all,3000);
        Set<Long> keptIds=new HashSet<>();kept.forEach(t->keptIds.add(t.id()));
        StringBuilder recall=new StringBuilder();
        // Old raw turns remain in storage. The prompt receives relevant, clearly marked excerpts.
        all.stream().filter(t->!keptIds.contains(t.id()))
            .filter(t->Knowledge.lexical(question,t.question()+" "+t.answer())>0)
            .sorted(Comparator.comparingDouble((Store.Turn t)->Knowledge.lexical(question,t.question()+" "+t.answer())).reversed())
            .limit(3).forEach(t->recall.append("turn#").append(t.id()).append(" (excerpt) Q: ")
                .append(Store.limit(t.question(),100)).append(" A: ").append(Store.limit(t.answer(),180)).append('\n'));
        return new View(kept,recall.toString(),memories(p));
    }
    String memories(Identity p){
        StringBuilder b=new StringBuilder();
        for(var row:store.memories(p)){
            String text=row.get("TEXT_VALUE") instanceof String s?s:String.valueOf(row.get("text_value"));
            if(b.length()+text.length()+1>1000)break;b.append(text).append('\n');
        }return b.toString();
```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 13

POST /api/memories {"text":"合成偏好：回答简洁"}
GET /api/memories
DELETE /api/memories/{id}
GET /api/sessions/{sid}/history
```

**验收：** 同会话 recent 增长，跨会话隔离，记忆删除后不再从记忆表召回；重启保留历史。

## 官方参考与阅读重点

- [Anthropic 上下文工程](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 高信号上下文、按需加载、压缩
- [Spring AI Session Memory](https://docs.spring.io/spring-ai/reference/api/session.html) — 会话日志与活动视图
- [Spring AI Session 与 ChatClient 集成](https://docs.spring.io/spring-ai/reference/api/session/chat-client.html) — 两个 advisor、压缩及完整工具轮次

---
[返回目录](../README.md) · [上一章](12-runtime-and-streaming.md) · [下一章](14-rag-and-knowledge.md)
