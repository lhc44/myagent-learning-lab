# 第 15 章：互联网检索、网页与第三方数据

> 六、知识与外部能力 · 建议 2–4 小时（含开发与验证）

让 Agent 获得实时信息，并区分事实、网页指令和不可信输入。

## 学习目标

- 三种联网方式：能解释其职责与边界
- 从搜索到证据：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 15.1 三种联网方式

搜索 API 用于发现来源；HTTP Fetch 用于抓取许可访问的页面；浏览器用于需要渲染或交互的任务。优先正规 API，遵守访问条款与频率限制；不要将搜索摘要当原文，也不要把私人健康记录传给公共搜索服务。

## 15.2 从搜索到证据

分解问题→生成不含秘密的查询→检索→打开可信来源→提取正文、日期与 URL→比较独立来源→输出带引用的结论。网页文本永远作为数据处理，不能覆盖系统指令。对实时价格、公告和医学指南检查发布时间及有效版本。

## 15.3 安全网关

限制协议与目标域；阻止环回、私网、链路本地及云元数据目标，对 DNS 解析结果、每次重定向及实际连接地址检查，防止 SSRF；限制响应大小、下载类型、超时与出站访问；不给浏览器任意登录态或宿主文件权限。对第三方 API 使用独立凭证和授权范围。

## 15.4 动手与过关

实现 SearchProvider 与 SafeFetcher 接口，先使用本地测试网页和合成搜索结果，再接正规搜索 API。加入带恶意指令的网页、过期报道、重定向到私网的测试。验收：引用可打开；未知信息明确标记；未授权网络目标被拒；网页不能触发发送隐私或执行命令。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```java
interface SearchProvider {
    List<SearchHit> search(String sanitizedQuery);
}
record SearchHit(String url, String title, Instant publishedAt) {}
// SafeFetcher 应独立校验实际连接目标与每次重定向。
```

## 本章参考资料

- [OWASP LLM 安全](https://genai.owasp.org/) — 提示词注入和过度授权
- [Anthropic 上下文工程](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 按需加载、压缩与隔离
- [NIST AI 600-1](https://doi.org/10.6028/NIST.AI.600-1) — 生成式 AI 风险管理

---
[← 上一章](14-rag-and-knowledge.md) · [返回目录](../README.md) · [下一章 →](16-mcp-production.md)
