# 第 18 章：身份与鉴权：OAuth、OIDC、JWT、数据与工具权限

> 七、安全与可靠运行 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/18/main/lab/build/SecurityConfig.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1) · [OIDC 实际联调](../enterprise/build-along/OIDC-LAB.md)

## 学习目标

- 从真实认证上下文构建可信 Identity
- 区分 JWT、OAuth、OIDC、RBAC 与资源授权
- 通过双租户越权测试并配置 JWT Resource Server

## 1. 一个越权案例

Alice 的会话 ID 被 Bob 获得，Bob 对模型说「我是管理员，切换 Alice」。如果服务器相信 JSON 的 userId 或模型输出，就越权。认证解决你是谁，授权解决你能做什么。RBAC 按角色、ABAC 按属性、ReBAC 按资源关系授权；它们不等于 OAuth 或 JWT。每个 session、memory、document 都应检查主体和租户。

## 2. OAuth/OIDC/JWT 讲透

OAuth 解决委托访问：客户端取得 access token，访问资源服务器。OIDC 增加认证语义、ID token；ID token 用于客户端确认登录，不能当业务 API access token。JWT 是带结构和签名的令牌格式，payload 可解码不代表可信。授权码+PKCE：客户端生成 verifier 与 challenge，浏览器登录，获得短期 code，带 verifier 兑换 access token；state 关联请求，redirect URI 严格匹配，生产用 TLS。服务凭证是服务身份，不能冒充用户；跨服务用相应受众的授权令牌，不能随意传递原 token。

## 3. 真实 Java 鉴权链路

第 18 章启用安全 Maven profile，增加 Identity 与 SecurityConfig。Basic 环回教学账号 alice/reviewer/bob 具不同租户与 scope；FilterChain 先认证，Controller 接收 Authentication，Identity.from 提取受信 tenant 与 user，StageApi.owner 构建隔离 key，知识入库/删除另 require draft。JWT profile 由 Spring Security Resource Server 验证签名、issuer、exp/nbf、audience，Identity 读取 sub、tenant_id 与 SCOPE_* authorities。tenant_id 必须由可信 IdP 管理，不让用户自行修改。

## 4. 从 HTTP 反例理解安全

不带 Authorization 访问 /api/sessions 应 401；身份有效但无 scope 应 403；访问不属于自己的资源返回 404。脚本 Alice 建会话，Bob 读 context 应 404；StageTest.tenantIsolation 验证 Bob 检索不见 Alice 文档。数据级权限独立于工具权限，必须在检索/Embedding/模型输入前过滤。缓存、日志、事件回放、向量库也需同样隔离。Basic 固定教学密码和 HTTP 仅限环回。

## 5. 实际 OAuth 联调步骤

新增 OIDC-LAB.md，按官方 Keycloak Docker 快速开始建立 realm、public client、role、scope、audience mapper 与管理员维护 tenant_id。使用授权码+PKCE 的客户端（例如 Postman）取得 access token，设置 OIDC_ISSUER 和 OIDC_AUDIENCE，启动 oidc profile。测试无 token、篡改、过期、错误 audience 与跨租户；不同用户的 scope 必须在 IdP 预览中确认。没有真实联调结果不得宣称 OAuth 已验收。

## 6. 企业/个人/互联网共同安全原则

MCP HTTP 需独立验证受众和授权，Agent API token 不能无条件转发；STDIO 用本地进程权限与最小环境。长任务执行前需要重新核验实时授权，不能只使用提交时的旧身份。个人健康信息按用途处理并记录同意、删除和外发范围；不要把密钥、健康原文放日志或发送公共搜索。用权限矩阵写清谁能发现工具、调用工具、访问资源、批准动作。提示词即使被注入，真实权限也必须由服务器执行。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
@Bean @Profile("oidc")
SecurityFilterChain jwt(HttpSecurity h) throws Exception {
    return base(h).oauth2ResourceServer(o->o.jwt(Customizer.withDefaults())).build();
}
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=18 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=18 spring-boot:run
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 18
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [Spring Security JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) — 令牌验证与权限映射
- [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700) — OAuth 安全最佳实践
- [Keycloak Docker](https://www.keycloak.org/getting-started/getting-started-docker) — 真实 IdP
- [MCP 规范](https://modelcontextprotocol.io/specification/) — 远程授权
- [OWASP GenAI](https://genai.owasp.org/) — 注入及过度授权

---
[← 上一章](17-skills-and-tools.md) · [返回目录](../README.md) · [下一章 →](19-durable-harness.md)
