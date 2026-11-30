# 学习路线与验收指南（Roadmap）

建议投入 **2–4 周**（每天 45–60 分钟），遵循 **“读懂架构时序 → 跑通本地分步实验 → 接入真实模型验证 → 完成能力自检”** 的节奏推进。

## 第一阶段：认知跃迁（第 1–2 章）
- **核心目标**：跨越从“调聊天 API”到“写 Agent 控制流”的第一道门槛。
- **动手任务**：运行 `lab01_llm_vs_agent.py` 与 `lab02_tool_schema.py --mock`。
- **过关标准**：能脱稿画出 Model、Runtime、Tools 三者的数据流向；能独立手写一份包含 `required` 与 `additionalProperties: false` 的 JSON Schema 工具契约，并解释 `tool_choice="auto"` 与 `"required"` 的评估差异。

## 第二阶段：核心机制（第 3–4 章）
- **核心目标**：亲手实现稳健的工具注册表、单轮往返闭环与多轮 ReAct 运行时。
- **动手任务**：运行 `lab03_tool_execution.py --mock` 与 `lab04_agent_loop.py --mock`（分别切换 `chat`、`responses`、`messages` 三种格式），并配置真实 API Key 实测一次多步查询。
- **过关标准**：能区分四层错误（非法 JSON、未知工具、参数类型错、业务查无记录）各自拦截的位置；能解释为什么必须同时设置 `max_rounds` 与 `max_tool_calls`。

## 第三阶段：连接与扩展（第 5–7 章）
- **核心目标**：掌握企业生产落地必备的安全护栏、标准化协议与上下文管理。
- **动手任务**：依次运行 `lab05_enterprise_safety.py`、`lab06_mcp_bridge.py --demo-protocol` 与 `lab07_context_rag.py`。
- **过关标准**：能说明为什么 `Principal` 身份绝不能放入工具 Schema；理解 SHA-256 事务幂等键与 HITL 待审批状态机；看懂 MCP JSON-RPC 与 LLM Function Calling 的双链路桥接；写出不产生孤儿 `tool` 消息的历史裁剪逻辑。

## 第四阶段：复杂系统与工程落地（第 8–10 章）
- **核心目标**：建立大规模编排、科学评估与主流框架选型视野。
- **动手任务**：对比运行 `lab08_eval_harness.py` 与 `lab08_eval_harness.py --flawed`，执行 `python -m unittest discover -v` 确保全套测试通过。
- **过关标准**：能根据任务确定性选择 Workflow 或 Agent 五大编排模式；能为自己的真实业务编写覆盖五个维度的黄金 Eval 回归测试集，并清晰指出 LangGraph、OpenAI Agents SDK 或 Spring AI 各自封装了哪一层职责。


## 生产工程篇（第 11–22 章）

原理篇结束后，从 Java 工程骨架开始，完成一个可迁移的 Agent 产品。建议每章先理解数据流和边界，再实现、测试、写验收记录。安全从第 11 章开始贯穿，不能等到第 18 章才实现。

### 第 11 章：[产品边界与 Java 工程骨架](courses/11-production-architecture.md)

建立工程，添加模型配置的环境变量，调用 ChatClient 实现一次真实问答；为不同用户创建独立会话。无凭证时启动失败或关闭模型能力，不静默使用假结果。用测试替身验证接口契约，真实模型测试独立运行。验收：能画出各模块依赖图、解释每层为何存在，并完成一次真实调用。

### 第 12 章：[Agent Runtime、流式输出与运行预算](courses/12-runtime-and-streaming.md)

实现 RunController 与 RunService；模拟工具超时、流中断、模型重复调用；使用服务端 runId 串联事件，支持取消及重连。验收：最大预算严格生效；取消后禁止启动新操作；同一工具调用不会因 SSE 重连再次执行；正常流和错误流都有终止事件。

### 第 13 章：[上下文工程：会话、压缩、记忆与召回](courses/13-context-session-memory.md)

构建 ContextBuilder、SessionRepository、MemoryService；使用小预算模拟 50 轮对话；测试摘要错误、权限变化、删除记忆、历史召回和工具消息配对。健康数据不默认进入长期记忆；用户可查看、纠正和撤回。验收：预算不超限、无孤儿工具消息、不同用户不能互相召回、重启后能继续会话。

### 第 14 章：[生产级 RAG：从文档到可追溯答案](courses/14-rag-and-knowledge.md)

实现 IngestionService、Retriever、EvidenceAssembler，准备 20 份带版本与权限的公开/合成文档；记录检索候选、最终引用和更新时间。测 Recall@k（相关文档找回比例）、引用支持率、无答案拒答及权限泄漏。对比关键词、向量、混合方案，用实际测试选择而非盲目堆技术。

### 第 15 章：[互联网检索、网页与第三方数据](courses/15-internet-retrieval.md)

实现 SearchProvider 与 SafeFetcher 接口，先使用本地测试网页和合成搜索结果，再接正规搜索 API。加入带恶意指令的网页、过期报道、重定向到私网的测试。验收：引用可打开；未知信息明确标记；未授权网络目标被拒；网页不能触发发送隐私或执行命令。

### 第 16 章：[MCP Server 与 Client：从工具到生态接入](courses/16-mcp-production.md)

建立独立 MCP 模块，暴露 search_knowledge、read_record（只读），以及一项需审批的 request_action。至少注册一个 Resource 与 Prompt。用 Inspector 验证两种传输、工具错误、资源读取、提示词获取；实际连接 CodeBuddy 或自研 Client。验收：未授权调用拒绝、服务重启可重新发现、协议兼容矩阵记录在案。

### 第 17 章：[Skills、动态工具库与可控执行](courses/17-skills-and-tools.md)

编写健康记录摘要、公开资料研究、运维故障排查三个 Skill；共享工具目录而非重复运行时。模拟 100 个工具，比较全量和按需加载的 token 与成功率。验收：未授权技能和工具不可发现也不可直接调用；旧技能版本可回滚；脚本超时可终止。

### 第 18 章：[企业与互联网鉴权：身份、委托与数据隔离](courses/18-identity-and-security.md)

Spring Security Resource Server 对接 Keycloak 或现有 IdP，配置 issuer 与 audience。建立双用户、双租户测试；攻击测试包括伪造 tenantId、直接调用隐藏工具、跨会话访问、过期令牌、权限撤销、RAG 越权。验收：任何模型输出都不能改变真实主体；工具执行和数据访问均独立授权。

### 第 19 章：[持久化 Harness：长任务、审批与恢复](courses/19-durable-harness.md)

实现持久化 RunRepository、ApprovalRepository、Worker；用模拟外部服务执行通知草稿或测试环境操作。杀掉进程后恢复，重复投递，重复批准，审批过期，执行结果未知，权限撤销。验收：无未经批准的副作用；可恢复任务不会丢失；重复执行不会造成重复业务效果。

### 第 20 章：[工作流、子智能体与 A2A](courses/20-workflow-and-multi-agent.md)

实现公开资料搜索、证据核查、报告生成三个角色；比较单 Agent + Skills 与多 Agent 两种策略，统计成功率、成本、延迟。模拟子任务失败，验证父任务降级。验收：结果有来源；预算可分配；跨用户信息不泄漏；复杂度增加有数据支持。

### 第 21 章：[评估、安全测试与可观测性](courses/21-evals-observability.md)

准备至少 50 条黄金案例，包括 15 条安全和故障案例；CI 运行离线确定性测试，真实模型评估按独立预算执行。设置项目自定义门槛，例如越权或未批准写入必须为 0，其他指标由业务确定。失败自动阻止发布；输出回归报告和典型失败原因。

### 第 22 章：[部署、发布与业务迁移毕业项目](courses/22-deployment-and-capstone.md)

交付可运行 JAR/镜像、架构图、API 说明、数据库迁移、合成测试数据、部署/回滚手册、评估报告、安全威胁模型和权限矩阵。演示真实模型、真实授权工具、RAG 引用、跨会话记忆、长任务恢复、审批与取消、越权拒绝、监控与回滚。只有真实环境联调和业务合规评审通过才可称可上线；课程样例不是认证产品。


毕业依据：[验收矩阵](enterprise/ACCEPTANCE.md)，不是完成阅读或勾选章节。
