# 第 11 章：产品边界与 Java 工程骨架

> 五、Java 生产工程 · 建议 2–4 小时：讲解、运行、修改、验证

第 10 章结束时你已经知道 Agent 的工作原理。现在先跑起一个完整 HTTP 服务，让真实请求能进入模型并得到结果。不要先学习一堆数据库组件。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 能够解释一次请求如何从 Controller 到模型再回到客户端
- 能够配置自己的兼容 API 并区分离线适配与真实模型
- 能够说明为什么项目需要一个独立的 Runtime

## 11.1 从需求到程序：一条最小链路

普通聊天 API 只把 question 发给模型再返回 answer。Agent 多了一个控制程序：模型可能返回工具请求，控制程序要决定是否执行，并继续调用模型。这个控制程序就是 Runtime。

本课程的通用项目允许你选 chat（对话）、research（知识检索）、health（健康资料整理）、draft（审批草稿）或 web（公开搜索）。它们共享同一个 API 和运行时；差异仅在允许的工具、领域数据与任务方法。

## 11.2 为什么选择这套依赖

Java 21 是长期支持版本；本项目锁定 Spring Boot 4.2.0 与 Spring AI 2.1.0，避免在学习中把旧版内部工具循环 API 混进新版。Boot 管理 Web、JDBC、安全配置；Spring AI 管理模型消息和工具 Schema；业务状态与权限仍是你写的。

pom.xml 先读 parent 和 BOM，再看模型 starter。Starter 负责自动配置 ChatModel，而不是创建完整 Agent。应用默认关掉模型配置，live profile 才启用它。H2 文件数据库让第一课不必安装 PostgreSQL。

## 11.3 启动并发出第一次请求

安装 JDK、Maven，下载仓库后进入 enterprise/workshop。运行 mvn test，再启动服务。README 提供完整 PowerShell 请求脚本。首先 POST /api/sessions 得到 session ID，再 POST /api/sessions/{id}/runs 得到 run ID，最后 GET /api/runs/{id}。

session ID 表示会话归属，run ID 表示单次任务。异步 Worker 正在执行时状态为 RUNNING；最终答案写到数据库。OFFLINE 明确表示未调用模型。再使用 live profile 与自己的模型配置执行同样请求，观察 model.round 事件。

## 11.4 阅读顺序和课后任务

先看 AgentApplication 的 main，再看 Api.run、Runs.submit、AgentRuntime.run。逐行追踪 question 如何移动。此时先不用读全部业务工具；把模型调用成功作为第一项独立验收。

将问题改成自己的业务问题；关掉 live 配置再试，确认不会暗中使用真实模型。修改错误密钥，观察 FAILED；不能将失败包装成模型成功回答。记录真实调用和离线调用各自的结果。

## 排错：Starter 为什么还需要密钥？

Spring AI 2.1 的 OpenAI Starter 同时引入 Decision 等可选模型。第一次 CI 发现 Decision 默认启用，无密钥无法创建 Bean。application.properties 加 spring.ai.model.decision=none；真实模型只在 live profile 启用。

## 源码精读

```java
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
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 11

mvn test
mvn spring-boot:run
```

**验收：** 离线模式创建 session/run 并返回 OFFLINE；live 模式成功时产生 model.round 事件，实际消耗模型额度。

## 官方参考与阅读重点

- [Spring AI 2.1 发布说明](https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/) — 版本与 Boot 4.2 兼容性
- [OpenAI Chat 模型配置](https://docs.spring.io/spring-ai/reference/api/chat/openai-chat.html) — Spring AI 2.1 配置项及 Starter
- [Spring AI ChatModel 工具调用](https://docs.spring.io/spring-ai/reference/api/tools/chatmodel-tool-calling.html) — 手动工具循环与 conversationHistory

---
[返回目录](../README.md) · [上一章](10-frameworks-and-production.md) · [下一章](12-runtime-and-streaming.md)
