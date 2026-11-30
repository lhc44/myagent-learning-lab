# 第 18 章：企业与互联网鉴权：身份、委托与数据隔离

> 七、安全与可靠运行 · 建议 2–4 小时（含开发与验证）

把用户权限放在可信后端，而不是提示词。

## 学习目标

- 身份与授权模型：能解释其职责与边界
- OAuth 实际链路：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 18.1 身份与授权模型

OIDC 负责身份认证，OAuth 负责委托访问，JWT 是令牌格式，RBAC 基于角色，ABAC 基于属性，ReBAC 基于关系。企业 SSO 和互联网用户登录可共享资源服务器方案；服务端从已验证的身份提取主体，不接受模型提供的 userId、tenantId 或角色。

## 18.2 OAuth 实际链路

浏览器登录采用授权码与 PKCE；MCP HTTP 按所用协议版本实现授权发现、受众校验和 scope。Resource Server 验证签名、issuer、audience、过期时间；无效凭证返回 401，身份有效但权限不足返回 403。下游令牌使用独立授权或合规 token exchange，禁止 MCP token 原样透传。API Key 适合受控内部集成，STDIO 用本地身份与凭证，不走 HTTP OAuth 握手。

## 18.3 安全执行与隐私

入口认证、工具授权、资源 ACL、行级数据限制、审批与审计分别检查。密钥放 Secret Manager/环境变量，绝不进入模型上下文；按用途限制健康数据、记录同意、删除与导出，明确供应商处理方式和保留期限。合规要求取决于实际产品、地域、主体和数据，不能靠框架自动满足。

## 18.4 动手与过关

Spring Security Resource Server 对接 Keycloak 或现有 IdP，配置 issuer 与 audience。建立双用户、双租户测试；攻击测试包括伪造 tenantId、直接调用隐藏工具、跨会话访问、过期令牌、权限撤销、RAG 越权。验收：任何模型输出都不能改变真实主体；工具执行和数据访问均独立授权。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```java
// 伪代码：Principal 必须来自已验证的认证上下文
Decision d = policy.authorize(principal, toolId, resourceId);
if (!d.allowed()) throw new AccessDeniedException("forbidden");
return repository.findByTenantAndId(principal.tenantId(), resourceId);
```

## 本章参考资料

- [Spring Security OAuth](https://docs.spring.io/spring-security/reference/servlet/oauth2/) — 资源服务器及授权客户端
- [MCP 规范](https://modelcontextprotocol.io/specification/) — 协议及版本
- [OWASP LLM 安全](https://genai.owasp.org/) — 提示词注入和过度授权
- [NIST AI 600-1](https://doi.org/10.6028/NIST.AI.600-1) — 生成式 AI 风险管理
- [WHO 健康 AI 治理](https://www.who.int/publications/b/58847) — 医疗健康场景的伦理治理

---
[← 上一章](17-skills-and-tools.md) · [返回目录](../README.md) · [下一章 →](19-durable-harness.md)
