# 企业级 Agent 从零到一 · Java 实战工程

不是一套互不相干的 Demo。这是第 19–22 章的持久化参考版本。第 11–18 章先使用 [独立源码检查点](../build-along/README.md)。这里将同步 chat 接口迁移为异步 runs；内存数据不自动迁移。默认离线适配器明确标记 OFFLINE，真实模型需要 live profile。只使用合成资料；不要输入真实健康记录或企业秘密。代码是教学基线，不是已通过生产评审的产品。

## 环境与启动

安装 [JDK 21](https://adoptium.net/) 和 [Maven](https://maven.apache.org/download.cgi)，确认 java -version、mvn -version。下载仓库后在终端执行：

```bash
cd enterprise/workshop
mvn test
mvn spring-boot:run
```

默认 127.0.0.1:8080，H2 文件数据库 data/agent；本地教学账户 alice、bob（不同租户）、reviewer（与 alice 同租户的审批人），统一教学密码 local-only-change-me，可用 LAB_PASSWORD 修改。**此密码和 HTTP Basic 只适合环回地址教学，不可开放公网。** 浏览器不作为登录客户端；本项目是无 Cookie 的机器 API。生产使用 oidc profile、TLS 和真实用户授权管理。

## 逐章一键实验（PowerShell）

服务启动后，另开终端进入 enterprise/workshop：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 11
# 再依次修改为 12、13、14、17、18、19、20、21
```

15 章需显式开启公网；16 章需启动独立 MCP Server 并以 mcp profile 启动主服务。脚本是本地 Basic 教学账户与离线验证用，真实模型输出不固定，19 章须人工确认或切回离线。首次 CI 发现 2.1 OpenAI Starter 默认创建 Decision 模型，无密钥启动失败；现已明确关闭该模型。

## 第一次真实请求（PowerShell）

```powershell
$pair = 'alice:local-only-change-me'
$auth = @{Authorization='Basic '+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($pair))}
$s = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8080/api/sessions -Headers $auth
$r = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8080/api/sessions/$($s.id)/runs" -Headers $auth -ContentType application/json -Body (@{question='研究规范';mode='research'} | ConvertTo-Json)
Invoke-RestMethod "http://127.0.0.1:8080/api/runs/$($r.id)" -Headers $auth
Invoke-RestMethod "http://127.0.0.1:8080/api/runs/$($r.id)/events" -Headers $auth
```

如果状态是 QUEUED/RUNNING，再查一次。预期 SUCCEEDED，answer 包含 OFFLINE 和 guide-1。SQL 数据与事件持久保存。原始 JSON 字段大小写随 JDBC 驱动而变。

## 启用真实大模型（PowerShell）

```powershell
$env:AI_KEY='你的密钥'
$env:AI_MODEL='你的支持工具调用的模型名'
$env:AI_BASE_URL='https://api.openai.com'
mvn spring-boot:run "-Dspring-boot.run.profiles=live"
```

AI_BASE_URL 是 Spring AI 2.1 OpenAI 客户端配置的服务根地址，默认官方域名；兼容网关按其文档设置并检查是否重复 /v1。不要把密钥写入仓库。此模式真实计费；不支持工具调用的模型可能失败。启用真实 Embedding 额外设置 EMBEDDING_PROVIDER=openai 和 EMBEDDING_MODEL；未启用时只执行字符二元组检索，不假装向量检索。停止旧进程后切换 profile，保留 H2 数据。真实模型输出不固定。

## 逐章操作导航

| 章 | 阅读文件 | 可验证结果 |
|---|---|---|
| 11 | pom.xml、AgentApplication、Api | 建会话，发问，取得 run ID |
| 12 | Runs、AgentRuntime、Api | 多轮工具调用、事件、取消、预算 |
| 13 | ContextBuilder、Store | 连续对话、记忆增删、重启保留 |
| 14 | Knowledge | tenant 过滤、关键词与可选真实向量 |
| 15 | PublicWeb | 固定公网搜索，明确授权 query，不接受任意 URL |
| 16 | mcp-server/ | 独立 MCP Server，Inspector 验证三要素 |
| 17 | AgentRuntime、skills/ | 工具按模式发现，执行时再检查 |
| 18 | Identity、SecurityConfig、Store | Basic 教学、OIDC/JWT 配置、跨租户拒绝 |
| 19 | Runs、Store | 持久化待审批、撤销、重复拒绝、重启保留待审批 |
| 20 | AgentRuntime.skill | 只读并行工作流与两个独立子 run（live 可真实模型执行） |
| 21 | WorkshopTest、Actuator、CI | 离线断言、指标、构建门禁 |
| 22 | Dockerfile、验收矩阵 | 构建 JAR、容器化、生产差距核查 |

## 第 16 章：连接自己的 MCP

先进入 mcp-server 执行 mvn package，然后 java -jar target/knowledge-mcp-1.0.0.jar；另开终端回到 workshop：

```powershell
mvn spring-boot:run "-Dspring-boot.run.profiles=mcp"
# 真实模型使用 live,mcp
```

再用 scripts/lesson.ps1 -Chapter 16。RemoteGuide 只选择唯一 public_guide，外面包本地工具校验权限与预算。只传 {}，不传用户历史或凭证。协议实际结果需联调确认。

## 范围与边界

已提供具体实现：真实 Spring AI ChatModel 工具循环、默认离线适配、H2 会话与任务、完整问答对裁剪、旧轮次抽取式召回、显式记忆、上下文视图、文档入库/切片/删除、租户与文档所有者过滤、可选真实 Embedding、固定公网 API、受审核 Skill 加载、本地 MCP Client 适配、只读并行工作流、工具模式白名单、Basic 与 JWT 配置、审批检查点、取消撤销与同库事务、事件回放 SSE、指标、测试、容器文件、独立 MCP 样例。

尚需学习者实现或验证：模型 token 级流式输出、精确 tokenizer/生成式摘要与历史语义召回、PDF/网页导入和 BM25/持久向量库/重排、通用安全浏览器、MCP 协议实际联调、动态技能发现、真实 IdP token 获取及撤销、跨进程工作流恢复与 Outbox、父级持久化汇总、递归委派与 A2A、生产压测、合规与安全评审。单实例本地实现不保证分布式安全。审批仅覆盖本地无害笔记；不执行真实运维或医疗动作。取消不能撤回已经开始的操作。SSE 是有限批次事件回放，不是实时 token 流。记忆删除不会删除原始问答历史，实际产品须设计完整数据清理。

构建状态以 GitHub Actions 实际结果为准；外部模型、OAuth 和 MCP 必须实际联调后方可宣称通过。
