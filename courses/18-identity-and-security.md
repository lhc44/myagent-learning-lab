# 第 18 章：企业与互联网鉴权：身份、委托与数据隔离

> 七、安全与可靠运行 · 建议 2–4 小时：讲解、运行、修改、验证

AI 是操作代理，不是身份来源。本章先用本地教学账户看清权限链，再迁移到真实 OAuth/OIDC。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/SecurityConfig.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 从真实认证上下文构建可信 Identity
- 区分 JWT、OAuth、OIDC、RBAC 与资源授权
- 通过双租户越权测试并配置 JWT Resource Server

## 18.1 鉴权到底发生在哪

用户先登录，身份提供方签发 access token；资源服务器验证签名、issuer、audience、有效期。认证解决你是谁，授权解决你能否做某事。OAuth 是授权框架，OIDC 补充登录身份，JWT 是 token 格式。RBAC 是角色规则，ABAC 根据属性，ACL 是资源访问列表。

Agent 接到请求后只接收服务端认证得到的身份。模型不能自己填 userId、tenantId 或 role。权限也不能仅存在 system prompt，因为模型可能被用户或网页诱导。

## 18.2 本项目完整调用链

SecurityConfig 在本地默认用 Basic 三个教学账号，服务仅监听 127.0.0.1。Identity.from 从 Authentication 读取 scope；本地租户由可信账号权限决定。oidc profile 改用 Spring Security JWT，tenant_id 必须来自可信签发方，subject 作为用户 ID，scope 自动映射为 SCOPE_ 权限。

Store.own 在数据库 WHERE 同时匹配 session id、owner 与 tenant；不存在与无权访问统一返回 404，减少资源枚举。Knowledge 先按租户过滤；审批另需 approve 权限。即便模型猜到其他 ID，也不能越过数据库条件。

## 18.3 动手观察 401、403 与 404

用 alice 创建 session；换 bob 的 Basic header 查询这个 session 的 history，预期 404。无凭证发起请求应 401。alice 访问 /api/approvals 应 403。再直接尝试申请或审批，确认后端不依赖模型是否听话。

生产接入 Keycloak 或企业 IdP：创建 audience=agent-api 的 API 客户端，配置可信 tenant_id 与 scope read/draft/approve。用实际授权码+PKCE 或组织允许的测试流程获取 access token，设置 OIDC_ISSUER 与 OIDC_AUDIENCE，启动 live,oidc 或 oidc。Authorization: Bearer <token> 替换 Basic。不要将 access token 交给模型。

## 18.4 生产安全还有哪些差距

JWT 签名正确不等于权限永远有效。长任务需要执行时重新授权或检查权限版本；本项目异步任务捕获请求时身份，未实现撤销实时校验。OAuth 委托访问下游还应使用独立受众与 scope，禁止把 MCP token 原样透传。

对浏览器 Cookie 会话应启用 CSRF 防护；本 API 无 Cookie 且关闭 CSRF，仅供机器调用教学。生产增加 TLS、限流、密钥管理、审计、数据清理与合规评审。测试使用合成资料。

## 源码精读

```java
    @Bean @Profile("oidc")
    SecurityFilterChain jwt(HttpSecurity h) throws Exception { return base(h).oauth2ResourceServer(o->o.jwt(Customizer.withDefaults())).build(); }
}

```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 18

GET /api/sessions/{aliceSid}/history  # bob 身份，应 404
GET /api/approvals  # alice 身份，应 403
mvn spring-boot:run "-Dspring-boot.run.profiles=oidc"
```

**验收：** 本地账户权限隔离；OIDC 需配置真实 issuer/audience 并实际联调，不能以配置存在判定通过。

## 官方参考与阅读重点

- [Spring Security JWT Resource Server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) — JWT 验证与权限映射
- [Spring Boot OAuth2](https://docs.spring.io/spring-boot/reference/security/oauth2.html) — issuer 与 audience 配置
- [OWASP GenAI Security](https://genai.owasp.org/) — 注入、过度授权、数据泄露
- [MCP 授权规范](https://modelcontextprotocol.io/specification/) — HTTP 委托授权

---
[返回目录](../README.md) · [上一章](17-skills-and-tools.md) · [下一章](19-durable-harness.md)
