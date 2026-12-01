# 第 16 章：MCP 完整链路：Server、Client、STDIO、HTTP 与授权

> 六、知识与外部能力 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/16/main/lab/build/RemoteGuide.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1)

## 学习目标

- 理解 MCP 与模型 Function Calling 的双链路
- 启动独立 MCP Server 并比较 STDIO/HTTP
- 使用 Inspector 验证工具、资源、提示模板

## 1. 为什么有 Function Calling 还需要 MCP

Function Calling 是模型与 Runtime 之间协商调用的机制；MCP 是 Host 管理的 Client 与外部 Server 交换能力的协议。用户→Agent→模型返回工具意图→Java ToolCallback→MCP Client→Server→领域业务→结果→模型。MCP JSON-RPC request id 与模型 tool_call_id 分属两个层级，不能混用。

## 2. 三种原语实际怎样用

workshop/mcp-server 的 KnowledgeMcp：@McpTool public_guide 返回固定指南；@McpResource URI guide://research 提供资料；@McpPrompt research_report 返回报告模板。Tools 是操作，Resources 是上下文，Prompts 是模板；不是每个客户端都展示所有能力。依据协商版本执行能力发现、tools/list、tools/call；resources/list/read、prompts/list/get 分别处理资源和提示词。不要把某一旧版本报文当所有版本的要求。

## 3. 两种传输怎么运行

STDIO：客户端启动 java -jar，通过子进程 stdin/stdout 交换协议，stdout 只能写协议，普通日志去 stderr，不需要 Web 容器。Streamable HTTP：服务独立启动，需要 HTTP 服务端，即使访问 localhost 也需要；可通过网络连接。旧 SSE transport 不等于 Streamable HTTP 内部可能采用的 SSE 响应。用 SDK、Inspector 检查真实版本，不猜 HTTP header。

## 4. RemoteGuide 为什么包一层

第 16 章从 ToolCallbackProvider 获取远端 callbacks，仅接受唯一 public_guide（SDK 可能有前缀）。模型只能看到 read_mcp_guide 本地 wrapper，运行时固定 callback.call("{}")，不传身份、私有会话或秘密，限制返回长度。发现工具与实际调用均需要授权；第三方工具说明及结果是不可信数据。远程 HTTP 应按规范发现授权服务器、校验 access token audience/scope；禁止直接转发其它 API 的 token。STDIO 用本地可信身份和最小环境权限。

## 5. 实际连接两端

终端 A：cd enterprise/workshop/mcp-server；mvn package；java -jar target/knowledge-mcp-1.0.0.jar。终端 B：仓库根目录启动 -Dlesson=16、mcp profile（真实模型用 live,mcp）。终端 C：本章脚本。预期 tool:read_mcp_guide 与固定指南；断开服务应失败。STDIO：用 java -jar target/knowledge-mcp-1.0.0.jar --spring.profiles.active=stdio 作为 Inspector/CodeBuddy 的 command/args，不要手输普通聊天文本；HTTP 则用 http://127.0.0.1:8081/mcp。测试 Tools/Resources/Prompts，记录协商版本和响应。

## 6. 扩展为自己的业务 MCP

增加一个合成只读工具并显式挂载 wrapper；测试未注册工具不会暴露。HTTP 示例是环回公开指南，不可直接开放公网。生产 Server 自身验证主体、业务权限、TLS、版本、参数和日志，不能只靠客户端过滤。Maven package 成功不是协议联调成功。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
List<ToolCallback> matching=providers.orderedStream()
    .flatMap(p->Arrays.stream(p.getToolCallbacks()))
    .filter(t->{String n=t.getToolDefinition().name();return n.equals("public_guide")||n.endsWith("_public_guide");}).toList();
if(matching.size()!=1)throw new IllegalStateException("Enable mcp profile with the single trusted local server");
return StageApi.limit(matching.getFirst().call("{}"),1800);
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=16 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=16 spring-boot:run "-Dspring-boot.run.profiles=mcp"
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 16
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [MCP 规范](https://modelcontextprotocol.io/specification/) — 协议的规范性要求
- [MCP Java SDK](https://github.com/modelcontextprotocol/java-sdk) — 底层实现
- [Spring AI MCP Server](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html) — Server Starter
- [Spring AI MCP Client](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-client-boot-starter-docs.html) — Client Starter

---
[← 上一章](15-internet-retrieval.md) · [返回目录](../README.md) · [下一章 →](17-skills-and-tools.md)
