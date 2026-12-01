# 从零到一：可运行的 Java Agent 工程检查点

这里不要求第一天读完 workshop 的所有类。第 11–18 章每一章都是一个独立 Maven 源码检查点，后面的检查点包含前面的功能。第 19–22 章进入 workshop，将内存状态迁移为 JDBC、后台任务、审批和生产运维。两套工程共享同一模型调用与工具执行设计，但不是直接原地升级：接口从同步 chat 改为异步 runs，内存数据不自动迁移。

## Windows / Linux / macOS

安装 JDK 21 与 Maven，执行 java -version、mvn -version。下载仓库或 git clone https://github.com/lhc44/myagent-learning-lab.git。进入仓库根目录：

```bash
mvn -f enterprise/build-along/pom.xml -Dlesson=11 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=11 spring-boot:run
```

换成 12、13、14、15、16、17、18 即可选择下一章。每章 target 独立，不会混编。默认仅绑定 127.0.0.1:8080，无需密钥，返回 OFFLINE（确定性测试替身，不是大模型）。停止旧服务再启动下一章。前七个检查点未实现用户登录，只适合本地合成数据，不可公网部署。

另开终端：
```powershell
$r=Invoke-RestMethod http://127.0.0.1:8080/api/chat -Method Post -ContentType 'application/json' -Body '{"question":"Hello","mode":"chat"}'
$r | ConvertTo-Json -Depth 8
```

第 13 章起先 POST /api/sessions，取 id，再 POST /api/sessions/{id}/chat。详见逐章教材。第 18 章加 Basic 教学账号与 oidc profile，所有请求都需要认证；该账号禁止用于公网。

## 一键实验

每章服务启动后，在仓库根目录另开 PowerShell：

```powershell
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 11
```

替换章节号即可；15、16 必须先完成相应联网或 MCP 配置。第 12 章另有独立 `/api/text-stream`，使用 curl.exe -N 发 JSON POST 可观察 SSE；这是文本流，尚不执行流式工具调用。第 13 章 `SessionApiTest` 使用真正的 Spring AI Session API 验证日志与活动视图差异；第 14 章 `RankingTest` 演示 BM25 和 RRF 的排序原理。

## 接入真实模型

在 PowerShell 设置：

```powershell
$env:AI_KEY='实际密钥'
$env:AI_MODEL='支持工具调用的模型名'
$env:AI_BASE_URL='https://api.openai.com'
mvn -f enterprise/build-along/pom.xml -Dlesson=11 spring-boot:run "-Dspring-boot.run.profiles=live"
```

兼容网关的根地址按提供商文档设置。返回 provider=LIVE 才是实际模型调用，产生费用；不要提交密钥或真实个人隐私。第 14 章可以另设 EMBEDDING_PROVIDER=openai 和 EMBEDDING_MODEL=支持的向量模型。第 15 章显式传 -Dspring-boot.run.arguments=--lab.web.enabled=true 才允许固定公网搜索。第 16 章另启动 workshop/mcp-server，并启用 mcp profile。

## 如何学习

先只看本章新增的 Java 文件，按教材手写一遍再比较参考答案。用 git diff --no-index enterprise/build-along/stages/11 enterprise/build-along/stages/12 查看变化（有差异返回码 1 是正常的）。不要一次复制最终工程。每章完成后运行对应 clean test，并亲手修改一个参数验证反例。参考项目不等于生产安全认证。

| 章 | 新增重点 | 本地验证 |
|---|---|---|
| 11 | StageApp / StageApi / StageRuntime | 单次模型请求 |
| 12 | Tool、ToolCallingManager、轮次预算 | 固定指南工具 |
| 13 | ContextState | 多轮、裁剪、召回、记忆删除 |
| 14 | Knowledge | 切片、授权、关键词、可选真实向量 |
| 15 | PublicWeb | 公网查询显式授权 |
| 16 | RemoteGuide、独立 MCP Server | 发现并调用固定远端工具 |
| 17 | SkillRegistry | 经审核的技能与按模式挂载工具 |
| 18 | Identity、SecurityConfig | Basic 与 JWT、跨身份隔离 |
| 19–22 | [workshop](../workshop/README.md) | 数据库、审批、异步、评估、部署 |

阶段项目和 workshop 的差距：内存状态仅用于教学，尚无分布式并发、精确 token 预算、生成式压缩、通用联网、真正长任务恢复。后续课程将逐项讲解这些升级，不以模拟结果冒充真实联调。测试结果见 GitHub Actions，不以文档中的预期值代替实际执行结果。
