# 第 18 章：真实 OAuth/OIDC 联调手册

本实验需 Docker、浏览器和支持 Authorization Code + PKCE 的客户端。仅使用合成账户；下列联调是可操作的教程，尚未在实际 IdP 中验证。

## 1. 启动 Keycloak

依据 [官方 Docker 快速开始](https://www.keycloak.org/getting-started/getting-started-docker)，在本地运行：

```bash
docker run --rm --name agent-lab-idp -p 127.0.0.1:8082:8080 -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=local-lab-admin quay.io/keycloak/keycloak:26.8.2 start-dev
```

访问 http://127.0.0.1:8082，创建 realm agent-lab。start-dev 仅用于本地。

## 2. 配置用户、权限与客户端

- 建立 OIDC client agent-cli，关闭 Client authentication（public client），启用 Standard flow，关闭 Direct access grants，PKCE 选择 S256。Valid redirect URIs 填 OAuth 客户端显示的精确回调（例如 Postman 的回调），不要用通配符。
- Realm roles: read、draft、approve。创建 alice/bob/reviewer 合成用户；alice、bob 分别授 read/draft，reviewer 授 read/approve；管理员配置用户属性 tenant_id 为 a、b、a，用户不可自行修改该属性。根据实际版本在 Realm settings → User profile 配置管理员维护权限。
- 建立 OIDC client scopes read、draft、approve，Include in token scope 开启；每个 scope 在 Role scope mappings 中绑定对应 realm role，并关联到 agent-cli（可选 scope）。不能无条件给所有人 approve。参考 [Keycloak Admin Guide](https://www.keycloak.org/docs/latest/server_admin/) 中 Client scopes/Role scope mappings。
- 在 client 的 dedicated client scope 中添加 User Attribute mapper（tenant_id→tenant_id，String，Add to access token）；添加 Audience mapper（Included Custom Audience=agent-api，Add to access token）。
- 先在 Client scopes → Evaluate 对三个用户预览 access token，检查 aud=agent-api、tenant_id、scope；普通用户必须不能获得 approve。预览不满足权限矩阵就停止，不要继续。生产还需实际业务权限核验。

## 3. 获取 access token

Postman OAuth 2.0 → Get New Access Token：Grant Type 选 Authorization Code (With PKCE)；Auth URL=http://127.0.0.1:8082/realms/agent-lab/protocol/openid-connect/auth；Token URL=http://127.0.0.1:8082/realms/agent-lab/protocol/openid-connect/token；Client ID=agent-cli；Client Secret 留空；Challenge Method=SHA-256；Scope=openid read draft（reviewer 用 openid read approve）。回调必须和 Keycloak 配置一致。

浏览器以 Alice 登录，客户端交换 code+verifier。使用 access token 而非 ID token。切换 Bob 时退出或使用不同浏览器会话；禁止把 token 发给模型或公开解码网站。

## 4. 启动资源服务器并验证

```powershell
$env:OIDC_ISSUER='http://127.0.0.1:8082/realms/agent-lab'
$env:OIDC_AUDIENCE='agent-api'
mvn -f enterprise/build-along/pom.xml -Dlesson=18 spring-boot:run "-Dspring-boot.run.profiles=oidc"
```

以 Alice 的 Bearer access token POST http://127.0.0.1:8080/api/sessions；GET /api/sessions/{id}/context?q=test 应成功。Bob 的 token 访问 Alice 的 ID 应 404。无 token、篡改 token、过期 token、错误 audience 应 401；reviewer 不含 draft，POST /api/knowledge/docs 应 403。实际记录结果；Basic 与 OIDC sub 不同，数据不自动共享。

参考 [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700) 与 [Spring Security JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)。