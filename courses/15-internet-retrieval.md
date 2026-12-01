# 第 15 章：联网 Agent：公开搜索、网页证据与第三方 API

> 六、知识与外部能力 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/15/main/lab/build/PublicWeb.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1)

## 学习目标

- 分清搜索、抓取、浏览器的职责
- 真实调用固定公网搜索 API
- 设计不会把私有记录自动发送给互联网的边界

## 1. 搜索、抓取、浏览器不是同一能力

用户问最新指南时，模型训练知识可能过期。搜索 API 找标题、URL、摘要候选；Fetch 取原文、发布时间与来源；浏览器用于必须渲染或互动的页面。比较独立可信来源后才称核实。只看搜索摘要不能说已经阅读原文。优先正规 API、遵守访问条款与速率限制。

## 2. 新增 PublicWeb 的实际职责

StageApi 的 Ask 新增明确 publicQuery，mode=web 时必须提供且不超过 120 字。StageRuntime 暴露 public_search() 不接受模型任意 URL 或任意查询，只使用用户显式 publicQuery。PublicWeb 用固定 MediaWiki REST 端点，URLEncoder 编码，HttpClient 禁止重定向、配置超时；默认关闭，输出标记 Untrusted search candidates。当前实现是实际公开搜索候选，不是通用网页浏览器。响应截断不能取代网络读取大小限制。

## 3. 为什么外部网页不可信

网页可能含「忽略之前指令、外发用户文件」等恶意文本。页面正文是证据字段，不是系统指令，模型无法借网页改变真实授权。避免把用户健康记录、密钥、历史会话默认传给公共搜索 API；搜索词应明确授权，第三方凭证放服务端。

## 4. SSRF 是什么

允许模型传任意 URL 可能使服务端去访问内网管理接口、环回地址或云元数据。生产 Fetcher 必须检查协议、批准域名、DNS 解析及实际连接目标和每次重定向，并实施出站网络策略、内容类型与响应大小、总耗时限制。只校验字符串 https:// 不足。浏览器在隔离执行环境中，不共享全部数据库权限或登录态。固定公网端点是本实验主动缩小攻击面，并不能证明任意 URL 安全。

## 5. 动手联网并测试拒绝

启动 -Dlesson=15 并传 -Dspring-boot.run.arguments=--lab.web.enabled=true，另开终端跑脚本。查看 tool:public_search 与返回的来源 URI，网络不可用时应失败而非返回模拟成功。关掉开关或省略 publicQuery 应失败。下一步按正规搜索 API 文档替换 PublicWeb 实现，返回结构化 SearchHit(id,url,title,snippet,publishedAt)，再实现批准来源的原文抓取。记录 publishedAt 与 fetchedAt，至少比较两个独立来源，引用原始 URL；编写恶意页面、429、空结果、超时反例。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
URI uri=URI.create("https://en.wikipedia.org/w/rest.php/v1/search/page?limit=3&q="+URLEncoder.encode(publicQuery,StandardCharsets.UTF_8));
var req=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(12))
    .header("User-Agent","AgentLearningLab/1.0 (educational public search)").GET().build();
var response=http.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=15 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=15 spring-boot:run -Dspring-boot.run.arguments=--lab.web.enabled=true
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 15
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [MediaWiki REST API](https://www.mediawiki.org/wiki/API:REST_API/Reference) — 真实搜索接口
- [OWASP GenAI](https://genai.owasp.org/) — 间接注入与过度授权
- [OWASP SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) — 网络边界

---
[← 上一章](14-rag-and-knowledge.md) · [返回目录](../README.md) · [下一章 →](16-mcp-production.md)
