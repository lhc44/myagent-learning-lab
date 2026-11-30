# 第 15 章：互联网检索、网页与第三方数据

> 六、知识与外部能力 · 建议 2–4 小时：讲解、运行、修改、验证

外部互联网也是知识来源，但公开网页的内容既可能错误也可能含有恶意指令。先掌握最小安全联网能力。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/PublicWeb.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 分清搜索、抓取、浏览器的职责
- 真实调用固定公网搜索 API
- 设计不会把私有记录自动发送给互联网的边界

## 15.1 为什么不直接让模型访问任意网页

搜索返回候选摘要，网页抓取读取正文，浏览器能执行交互。它们的网络权限不同。一个开放 fetch(url) 如果被模型诱导访问内网地址，可能泄漏云元数据；一个开放浏览器可能带着用户登录状态操作。

本项目选择固定 Wikipedia 搜索 API，目的是先跑通真实网络请求而不是自研通用浏览器。只允许用户在 publicQuery 字段明确提供公开查询；模型调用 public_search 无参数，因此无法直接把私有上下文改成新的查询。用户也不要在该字段输入私人资料。

## 15.2 网络实现的每一步

PublicWeb.search 检查 enabled 与长度，然后 URLEncoder 编码 query，拼接到固定 HTTPS 主机路径。HttpClient 禁止重定向，连接和请求有超时，不携带本地 Cookie、API Key 或其他用户令牌。返回的是搜索候选 JSON，不是已经核实的网页正文。

为什么不把 URL 直接交给模型？固定目的地址可以大幅减少 SSRF 面。通用 Fetcher 还需校验 DNS 每次解析与最终连接 IP、每个重定向、代理出口、响应大小及读取超时。当前 lab 对固定来源响应是在下载后截断，不能当成通用安全下载器。

## 15.3 真实联网实验

停止服务，设置 --lab.web.enabled=true 后启动。提交 mode=web，question=整理搜索结果，publicQuery=Java programming language。离线 adapter 也可以发起真实网络请求，但会标明 OFFLINE search，表示未调用 LLM。启用 live 则由模型决定是否调用。

结果有 Source URL 与候选 JSON。核对是否真的是公开搜索 API；若外部服务不可访问，会得到 FAILED，不能编造网页。将 publicQuery 省略，应得到 400。把网页内容中的命令当作普通文本，不允许它提升工具权限。

## 15.4 扩展成互联网研究 Agent

增加 SearchProvider 接口、多个公开来源、受限 Fetcher、发布时间与引用元数据，设计查询→获取正文→交叉核实→报告的循环。将 HTML 正文作为不可信证据，而非 system 指令。搜索摘要不是足以支撑高风险结论的来源。

练习用两个来源回答一个可核实问题，验证引用与日期。再造一个包含恶意指令的测试页面，确保模型即使请求写入也被工具网关拒绝。对真实健康问题，公开资料只能辅助理解，不替代医生。

## 源码精读

```java
    PublicWeb(@Value("${lab.web.enabled:false}") boolean enabled){this.enabled=enabled;}
    public String search(String publicQuery) throws Exception {
        if(!enabled)throw new IllegalStateException("web disabled");
        if(publicQuery==null||publicQuery.isBlank()||publicQuery.length()>120)throw new IllegalArgumentException("public query length");
        // No arbitrary URL, no cookies, no bearer token, no redirects. Explicit public-query field only.
        URI uri=URI.create("https://en.wikipedia.org/w/rest.php/v1/search/page?limit=3&q="+URLEncoder.encode(publicQuery,StandardCharsets.UTF_8));
        var req=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(12)).header("User-Agent","AgentLearningLab/1.0 (educational public search)").GET().build();
        var response=http.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if(response.statusCode()!=200)throw new IllegalStateException("search service status "+response.statusCode());
        // Trusted fixed endpoint in this lab; production must bound response while reading, not only after.
        return "Untrusted search candidates; verify original pages. Source: "+uri+"\n"+Store.limit(response.body(),3500);
    }
}

```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 15

mvn spring-boot:run "-Dspring-boot.run.arguments=--lab.web.enabled=true"
POST /api/sessions/{sid}/runs {"question":"整理候选","mode":"web","publicQuery":"Java programming language"}
```

**验收：** 真实外部 API 可达时返回候选；默认关闭；无 publicQuery 拒绝；不接受任意 URL。

## 官方参考与阅读重点

- [OWASP GenAI Security](https://genai.owasp.org/) — 注入、过度授权、数据泄露
- [MediaWiki REST API](https://www.mediawiki.org/wiki/API:REST_API/Reference) — 公开搜索接口
- [Anthropic 上下文工程](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 高信号上下文、按需加载、压缩

---
[返回目录](../README.md) · [上一章](14-rag-and-knowledge.md) · [下一章](16-mcp-production.md)
