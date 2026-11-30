# 第 16 章：MCP Server 与 Client：从工具到生态接入

> 六、知识与外部能力 · 建议 2–4 小时：讲解、运行、修改、验证

本地 @Tool 已经能运行，为什么还要 MCP？它让工具可被其他应用独立发现与调用，不必共享 Java 进程。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/mcp-server/src/main/java/lab/mcp/KnowledgeMcp.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 理解 MCP 与模型 Function Calling 的双链路
- 启动独立 MCP Server 并比较 STDIO/HTTP
- 使用 Inspector 验证工具、资源、提示模板

## 16.1 两条协议不是一回事

LLM → Agent 是模型工具调用协议，返回工具意图。Agent → MCP Server 是 MCP JSON-RPC 通信；Agent 内部的 MCP Client 负责初始化、发现、调用并将结果适配回模型消息。MCP Server 可以完全不调用模型。

Tools 是操作能力，Resources 是 URI 形式的上下文，Prompts 是任务模板。不是服务端注册一个 Spring AI @Tool 就自动成为完整 MCP 三要素；需要相应 MCP 注册机制。

## 16.2 运行独立服务

进入 workshop/mcp-server，mvn package。KnowledgeMcp.java 包含 @McpTool、@McpResource、@McpPrompt 三种注解，返回的是固定公开说明，不访问私密数据库。默认 Streamable HTTP 监听 127.0.0.1:8081。

java -jar target/knowledge-mcp-1.0.0.jar 启动 HTTP。STDIO 使用 --spring.profiles.active=stdio，由客户端启动 JAR；不监听端口、关闭 Banner 与 console 日志。注意 STDIO 的 stdout 只允许协议报文，普通日志输出到文件。

## 16.3 客户端如何接入

使用官方 MCP Inspector（需 Node.js 环境）：npx @modelcontextprotocol/inspector。HTTP 模式输入 http://127.0.0.1:8081/mcp；STDIO 模式 command=java，args=-jar、JAR 绝对路径、--spring.profiles.active=stdio。观察 initialize、tools/list、tools/call、resources/list/read、prompts/list/get。

如果客户端不支持当前协议，先检查协商版本和传输类型。Spring AI 2.1 同时提供现代协议选项与旧版兼容；本示例采用 STREAMABLE 兼容模式。MCP 客户端是否把 prompts 显示成斜杠命令取决于具体客户端。

## 16.4 自己动手桥接回 Agent

现有主工程已经提供固定 MCP Client 适配，启动 mcp profile 后执行脚本第 16 章。RemoteGuide 选择唯一 public_guide，经本地工具入口执行。实际验证协议与调用结果。

公网 MCP 应额外实现 OAuth、资源和工具授权、Origin 校验、TLS；本地固定公开资料实验不代表生产鉴权已完成。写联调记录：协议版本、客户端、传输、每个能力的实际结果。

## 主工程实际桥接 MCP

MCP Client Starter 默认禁用。mcp profile 固定连接 127.0.0.1:8081/mcp。RemoteGuide 从 ToolCallbackProvider 选唯一 public_guide，执行传 {}，外层本地工具检查身份与预算。先启动 Server，再启动主工程，执行第 16 章脚本；协议仍需实测。

## 源码精读

```java
    public static void main(String[] args){SpringApplication.run(KnowledgeMcp.class,args);}
    @McpTool(name="public_guide",description="Read the fixed public research guide")
    public String guide(){return "Cite original evidence, dates and uncertainty.";}
    @McpResource(uri="guide://research",name="research-guide",description="Public guide")
    public String resource(){return guide();}
    @McpPrompt(name="research_report",description="Template for a research report")
    public String prompt(){return "Summarize the evidence, sources and unresolved questions.";}
}

```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 16

cd mcp-server
mvn package
java -jar target/knowledge-mcp-1.0.0.jar
# 另一个终端启动 Inspector
npx @modelcontextprotocol/inspector
```

**验收：** 待实际 Inspector 联调确认：三要素均可列举、读取或调用；STDIO 不监听 Web 端口。

## 官方参考与阅读重点

- [Spring AI MCP Server Starter](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) — 两种传输配置
- [Spring AI MCP Client Starter](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-client-boot-starter-docs.html) — 客户端连接和工具过滤
- [MCP 官方规范](https://modelcontextprotocol.io/specification/) — 协议与安全要求

---
[返回目录](../README.md) · [上一章](15-internet-retrieval.md) · [下一章](17-skills-and-tools.md)
