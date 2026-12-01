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

从第 11 章三个 Java 类开始。第 11–18 章独立 Maven 检查点，完成后迁移到 19–22 章持久化工程。每章按手写、运行、反例验证的顺序学习。

### [第 11 章：从一次真实模型请求开始](courses/11-production-architecture.md)

- 能够解释一次请求如何从 Controller 到模型再回到客户端
- 能够配置自己的兼容 API 并区分离线适配与真实模型
- 能够说明为什么项目需要一个独立的 Runtime

### [第 12 章：工具调用与 Agent Runtime：从一次问答到多轮执行](courses/12-runtime-and-streaming.md)

- 手画 tool call 的双轮消息流程
- 理解 Spring AI 2.x 的手动与自动执行区别
- 用真实请求观察轮数预算、取消与事件回放

### [第 13 章：上下文工程详解：会话、Token、压缩、记忆与召回](courses/13-context-session-memory.md)

- 区分数据库历史、当前模型上下文、长期记忆和任务状态
- 实现完整问答轮次的裁剪并验证删除
- 了解生产级压缩与 Spring AI Session API 的升级路径

### [第 14 章：生产 RAG 从零开始：切片、向量、混合检索、重排与引用](courses/14-rag-and-knowledge.md)

- 理解检索、Embedding、重排、生成的各自职责
- 运行词法检索并按需切换真实 Embedding
- 能够检测未命中与跨租户资料泄漏

### [第 15 章：联网 Agent：公开搜索、网页证据与第三方 API](courses/15-internet-retrieval.md)

- 分清搜索、抓取、浏览器的职责
- 真实调用固定公网搜索 API
- 设计不会把私有记录自动发送给互联网的边界

### [第 16 章：MCP 完整链路：Server、Client、STDIO、HTTP 与授权](courses/16-mcp-production.md)

- 理解 MCP 与模型 Function Calling 的双链路
- 启动独立 MCP Server 并比较 STDIO/HTTP
- 使用 Inspector 验证工具、资源、提示模板

### [第 17 章：Skills、工具发现与可控执行](courses/17-skills-and-tools.md)

- 理解 Skill、Tool、Workflow 的区别
- 验证不同任务模式只暴露允许的工具
- 将固定模式扩展成版本化技能目录

### [第 18 章：身份与鉴权：OAuth、OIDC、JWT、数据与工具权限](courses/18-identity-and-security.md)

- 从真实认证上下文构建可信 Identity
- 区分 JWT、OAuth、OIDC、RBAC 与资源授权
- 通过双租户越权测试并配置 JWT Resource Server

### [第 19 章：持久化 Harness：后台任务、审批、幂等与恢复](courses/19-durable-harness.md)

- 理解任务、审批与实际副作用的状态差异
- 实际运行审批、改参数、重复提交和跨租户测试
- 理解为什么外部业务写入还需要 Outbox 与对账

### [第 20 章：工作流、子智能体与 A2A：如何选编排方式](courses/20-workflow-and-multi-agent.md)

- 能够判断固定流程、单 Agent 或多 Agent 哪个适用
- 学会把任务状态、工具与模型上下文隔离
- 设计带预算的子任务及结果合并

### [第 21 章：Evals、可观测性与工程质量门禁](courses/21-evals-observability.md)

- 能够区分确定性测试与模型质量评估
- 运行项目测试并定位失败
- 设计业务黄金集、指标和回归门禁

### [第 22 章：部署、灰度、生产验收与业务迁移](courses/22-deployment-and-capstone.md)

- 打包并在容器中运行应用
- 理解生产环境与本地教学环境差异
- 能够替换业务领域而保留 Agent 基础架构

[上线验收矩阵](enterprise/ACCEPTANCE.md)。真实外部环境必须实测。
