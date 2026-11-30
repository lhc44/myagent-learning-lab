/* 生产工程篇；由章节内容同步生成。 */
window.TEXTBOOK_ENTERPRISE = [
  {
    "id": "ch11",
    "title": "第 11 章：产品边界与 Java 工程骨架",
    "stage": "五、Java 生产工程",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "把能回答问题的实验变成有明确责任边界的服务。",
    "objectives": [
      "先设计能力，不先选框架：能解释其职责与边界",
      "技术路线与版本：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "先设计能力，不先选框架",
        "paragraphs": [
          "列出用户目标、数据来源、允许动作、失败代价与验收指标。健康助手可整理用户授权记录及指南、研究助手可检索公开资料、运维助手可读指标并生成变更申请。模型不承担身份校验、医学诊断或业务事务。确定性流程优先用代码；只有需要动态选择工具时才引入 Agent。"
        ]
      },
      {
        "title": "技术路线与版本",
        "paragraphs": [
          "以 Java 21、Spring Boot 4.2.0、Spring AI 2.1.0 为新建项目的学习基线（官方 2026-11 GA）；旧项目可保留兼容的 1.x/Boot 3.x，不混用 API。Spring AI 2.x 工具循环位于 ToolCallingAdvisor；2.1 引入 Session API、工具确认及动态工具发现。通过 BOM 管理依赖。先使用 Spring Initializr 生成 Maven 工程，选择模型 Starter、Web、Validation、Actuator、Security、OAuth2 Resource Server，按章节增加 JDBC、MCP 和向量库。"
        ]
      },
      {
        "title": "模块划分",
        "paragraphs": [
          "api 接受请求与输出事件；runtime 管理任务与模型循环；context 组装视图；tool 执行器与授权；knowledge 检索；session 保存消息；policy 安全决策；domain 实现业务；infra 对接模型、数据库、MCP。先做模块化单体而非微服务。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "建立工程，添加模型配置的环境变量，调用 ChatClient 实现一次真实问答；为不同用户创建独立会话。无凭证时启动失败或关闭模型能力，不静默使用假结果。用测试替身验证接口契约，真实模型测试独立运行。验收：能画出各模块依赖图、解释每层为何存在，并完成一次真实调用。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "技术路线与版本",
          "codeTitle": "示例 / 伪代码",
          "code": "// Spring AI ChatClient：片段，放入注入了 chatClient 的服务\nString answer = chatClient.prompt()\n    .system(\"只依据已授权的证据回答，缺少证据时说明。\")\n    .user(question)\n    .call().content();",
          "lang": "java",
          "takeaway": "建立工程，添加模型配置的环境变量，调用 ChatClient 实现一次真实问答；为不同用户创建独立会话。无凭证时启动失败或关闭模型能力，不静默使用假结果。用测试替身验证接口契约，真实模型测试独立运行。验收：能画出各模块依赖图、解释每层为何存在，并完成一次真实调用。"
        }
      ]
    },
    "references": [
      [
        "Spring AI 官方文档",
        "https://docs.spring.io/spring-ai/reference/",
        "框架入口"
      ],
      [
        "Spring AI 2.1 GA",
        "https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/",
        "版本及兼容关系"
      ],
      [
        "Spring AI Tool Calling",
        "https://docs.spring.io/spring-ai/reference/api/tools.html",
        "工具循环及扩展"
      ]
    ],
    "advancedPath": "courses/11-production-architecture.md"
  },
  {
    "id": "ch12",
    "title": "第 12 章：Agent Runtime、流式输出与运行预算",
    "stage": "五、Java 生产工程",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "掌握真正的执行控制权，而不只是调用 chat API。",
    "objectives": [
      "三条数据流：能解释其职责与边界",
      "运行循环与预算：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "三条数据流",
        "paragraphs": [
          "模型流式输出不是任务流式执行。区分模型文本增量、工具调用参数增量和应用事件。工具参数必须聚合完整再校验执行；不能每收到一段 JSON 就执行。前端用 SSE 或 WebSocket 接收 run.started、text.delta、tool.started、tool.finished、run.completed 等事件；SSE 断开不必等于任务取消。"
        ]
      },
      {
        "title": "运行循环与预算",
        "paragraphs": [
          "Runtime 执行：准备授权工具与上下文→模型→验证工具请求→执行→追加成对消息→再调用模型。固定总轮数、工具次数、总耗时、输入输出 token 和金额预算；超限输出可解释的部分结果。读取工具允许有限并发，存在依赖的写操作按顺序。异常分类为参数错误、权限拒绝、暂时失败与未知结果。"
        ]
      },
      {
        "title": "框架落地",
        "paragraphs": [
          "Spring AI 2.x 使用 ToolCallingAdvisor，适合短任务；需要精确审批、跨天恢复或定制调度时，使用显式运行循环或持久化工作流。不要同时让框架自动执行工具又让自研循环执行同一调用。模型路由基于任务、能力、数据合规与预算；写入结果未知时不得盲目切换模型重新执行。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "实现 RunController 与 RunService；模拟工具超时、流中断、模型重复调用；使用服务端 runId 串联事件，支持取消及重连。验收：最大预算严格生效；取消后禁止启动新操作；同一工具调用不会因 SSE 重连再次执行；正常流和错误流都有终止事件。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "运行循环与预算",
          "codeTitle": "示例 / 伪代码",
          "code": "// 运行循环伪代码：框架内部循环必须关闭或不使用\nwhile (budget.hasRemaining() && !cancelled()) {\n    ModelTurn turn = model.next(context.view());\n    if (turn.isFinal()) return turn.answer();\n    for (ToolRequest request : turn.requests()) {\n        budget.consumeTool();\n        context.appendResult(gateway.execute(principal, request));\n    }\n}\nreturn partialResult();",
          "lang": "java",
          "takeaway": "实现 RunController 与 RunService；模拟工具超时、流中断、模型重复调用；使用服务端 runId 串联事件，支持取消及重连。验收：最大预算严格生效；取消后禁止启动新操作；同一工具调用不会因 SSE 重连再次执行；正常流和错误流都有终止事件。"
        }
      ]
    },
    "references": [
      [
        "Spring AI Tool Calling",
        "https://docs.spring.io/spring-ai/reference/api/tools.html",
        "工具循环及扩展"
      ],
      [
        "Spring AI 官方文档",
        "https://docs.spring.io/spring-ai/reference/",
        "框架入口"
      ],
      [
        "Spring AI 可观测性",
        "https://docs.spring.io/spring-ai/reference/observability/index.html",
        "指标、追踪"
      ]
    ],
    "advancedPath": "courses/12-runtime-and-streaming.md"
  },
  {
    "id": "ch13",
    "title": "第 13 章：上下文工程：会话、压缩、记忆与召回",
    "stage": "五、Java 生产工程",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "把完整历史与模型当前看到的内容分开管理。",
    "objectives": [
      "四类状态：能解释其职责与边界",
      "上下文构建算法：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "四类状态",
        "paragraphs": [
          "会话事件是可审计原始记录；上下文视图是本轮实际提交给模型的消息；长期记忆是用户允许保存并可更新删除的跨会话信息；任务状态是工作流的真实进度。不能拿模型摘要当作审批记录，也不能拿完整历史当作每轮提示词。"
        ]
      },
      {
        "title": "上下文构建算法",
        "paragraphs": [
          "预留输出和工具定义预算；先固定系统指令、最新请求和未完成工具调用，再加入任务状态、相关历史、证据与用户许可记忆。按相关性和时效性选择，去重并以完整对话轮次裁剪；超长工具结果写入权限受控的 artifact，模型只看摘要、引用与必要片段。压缩摘要要标注来源事件和不确定事项。"
        ]
      },
      {
        "title": "Spring AI 2.1 与持久化",
        "paragraphs": [
          "2.1 的 Session API 将追加式事件日志与可压缩视图分开，支持 JDBC 等存储及按需召回；老 ChatMemory API 已进入弃用路线。使用 SessionAdvisors 与 SessionService 时仍须由应用检查会话归属和数据保留策略。记录 tenantId、userId、sessionId、runId、seq、类型、时间与 payloadRef；并发追加使用版本号或事务。缓存按用户和权限版本隔离。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "构建 ContextBuilder、SessionRepository、MemoryService；使用小预算模拟 50 轮对话；测试摘要错误、权限变化、删除记忆、历史召回和工具消息配对。健康数据不默认进入长期记忆；用户可查看、纠正和撤回。验收：预算不超限、无孤儿工具消息、不同用户不能互相召回、重启后能继续会话。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "上下文构建算法",
          "codeTitle": "示例 / 伪代码",
          "code": "输入预算 = 模型窗口 - 预留输出 - 工具定义 - 安全余量\n事件日志：原始消息与工具事件（按保留策略）\n当前视图：系统指令 + 任务状态 + 相关证据 + 最近完整轮次\n长期记忆：授权、来源、有效期、可撤回\n任务状态：由服务端状态机维护",
          "lang": "text",
          "takeaway": "构建 ContextBuilder、SessionRepository、MemoryService；使用小预算模拟 50 轮对话；测试摘要错误、权限变化、删除记忆、历史召回和工具消息配对。健康数据不默认进入长期记忆；用户可查看、纠正和撤回。验收：预算不超限、无孤儿工具消息、不同用户不能互相召回、重启后能继续会话。"
        }
      ]
    },
    "references": [
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "按需加载、压缩与隔离"
      ],
      [
        "Spring AI Session API",
        "https://spring.io/blog/2026/11/30/spring-ai-chat-memory-to-session-api/",
        "事件日志、会话视图及召回"
      ],
      [
        "Spring AI 官方文档",
        "https://docs.spring.io/spring-ai/reference/",
        "框架入口"
      ]
    ],
    "advancedPath": "courses/13-context-session-memory.md"
  },
  {
    "id": "ch14",
    "title": "第 14 章：生产级 RAG：从文档到可追溯答案",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "RAG 不是向量数据库的同义词。",
    "objectives": [
      "入库流水线：能解释其职责与边界",
      "查询流水线：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "入库流水线",
        "paragraphs": [
          "文档解析/OCR 按实际需要→清洗→按标题、段落或语义切片→添加文档 ID、版本、来源、权限、时间、页码→Embedding→索引。Embedding 模型、维度、切片策略版本化；原文与索引可独立更新、删除。表格尽量保留表头与行关系。"
        ]
      },
      {
        "title": "查询流水线",
        "paragraphs": [
          "明确编号优先 SQL 或关键词，语义问题用向量检索；混合检索可合并 BM25 和向量候选，再使用 RRF 或 Reranker 排序。先按租户、ACL、有效时间过滤，再检索，不能先把无权资料交给模型。对结果去重、保留出处，证据不足时澄清或拒绝编造。"
        ]
      },
      {
        "title": "检索方案选型",
        "paragraphs": [
          "少量资料直接读；常规知识库用确定性 RAG；复杂跨源问题使用有预算的 Agentic RAG；关系密集问题再考虑 GraphRAG。pgvector 可与 PostgreSQL 共享事务生态，独立向量库适合特定规模需求。不要把实时健康指标或订单状态只存进向量库。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "实现 IngestionService、Retriever、EvidenceAssembler，准备 20 份带版本与权限的公开/合成文档；记录检索候选、最终引用和更新时间。测 Recall@k（相关文档找回比例）、引用支持率、无答案拒答及权限泄漏。对比关键词、向量、混合方案，用实际测试选择而非盲目堆技术。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "查询流水线",
          "codeTitle": "示例 / 伪代码",
          "code": "-- 示例：按授权范围取候选；向量距离语法按数据库调整\nSELECT doc_id, chunk_id, content\nFROM knowledge_chunk\nWHERE tenant_id = :tenant\n  AND visibility = 'public'\n  AND active = true\nORDER BY embedding <=> :query_vector\nLIMIT :k;",
          "lang": "sql",
          "takeaway": "实现 IngestionService、Retriever、EvidenceAssembler，准备 20 份带版本与权限的公开/合成文档；记录检索候选、最终引用和更新时间。测 Recall@k（相关文档找回比例）、引用支持率、无答案拒答及权限泄漏。对比关键词、向量、混合方案，用实际测试选择而非盲目堆技术。"
        }
      ]
    },
    "references": [
      [
        "Spring AI RAG",
        "https://docs.spring.io/spring-ai/reference/api/retrieval-augmented-generation.html",
        "检索模块"
      ],
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "按需加载、压缩与隔离"
      ],
      [
        "OWASP LLM 安全",
        "https://genai.owasp.org/",
        "提示词注入和过度授权"
      ]
    ],
    "advancedPath": "courses/14-rag-and-knowledge.md"
  },
  {
    "id": "ch15",
    "title": "第 15 章：互联网检索、网页与第三方数据",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "让 Agent 获得实时信息，并区分事实、网页指令和不可信输入。",
    "objectives": [
      "三种联网方式：能解释其职责与边界",
      "从搜索到证据：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "三种联网方式",
        "paragraphs": [
          "搜索 API 用于发现来源；HTTP Fetch 用于抓取许可访问的页面；浏览器用于需要渲染或交互的任务。优先正规 API，遵守访问条款与频率限制；不要将搜索摘要当原文，也不要把私人健康记录传给公共搜索服务。"
        ]
      },
      {
        "title": "从搜索到证据",
        "paragraphs": [
          "分解问题→生成不含秘密的查询→检索→打开可信来源→提取正文、日期与 URL→比较独立来源→输出带引用的结论。网页文本永远作为数据处理，不能覆盖系统指令。对实时价格、公告和医学指南检查发布时间及有效版本。"
        ]
      },
      {
        "title": "安全网关",
        "paragraphs": [
          "限制协议与目标域；阻止环回、私网、链路本地及云元数据目标，对 DNS 解析结果、每次重定向及实际连接地址检查，防止 SSRF；限制响应大小、下载类型、超时与出站访问；不给浏览器任意登录态或宿主文件权限。对第三方 API 使用独立凭证和授权范围。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "实现 SearchProvider 与 SafeFetcher 接口，先使用本地测试网页和合成搜索结果，再接正规搜索 API。加入带恶意指令的网页、过期报道、重定向到私网的测试。验收：引用可打开；未知信息明确标记；未授权网络目标被拒；网页不能触发发送隐私或执行命令。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "从搜索到证据",
          "codeTitle": "示例 / 伪代码",
          "code": "interface SearchProvider {\n    List<SearchHit> search(String sanitizedQuery);\n}\nrecord SearchHit(String url, String title, Instant publishedAt) {}\n// SafeFetcher 应独立校验实际连接目标与每次重定向。",
          "lang": "java",
          "takeaway": "实现 SearchProvider 与 SafeFetcher 接口，先使用本地测试网页和合成搜索结果，再接正规搜索 API。加入带恶意指令的网页、过期报道、重定向到私网的测试。验收：引用可打开；未知信息明确标记；未授权网络目标被拒；网页不能触发发送隐私或执行命令。"
        }
      ]
    },
    "references": [
      [
        "OWASP LLM 安全",
        "https://genai.owasp.org/",
        "提示词注入和过度授权"
      ],
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "按需加载、压缩与隔离"
      ],
      [
        "NIST AI 600-1",
        "https://doi.org/10.6028/NIST.AI.600-1",
        "生成式 AI 风险管理"
      ]
    ],
    "advancedPath": "courses/15-internet-retrieval.md"
  },
  {
    "id": "ch16",
    "title": "第 16 章：MCP Server 与 Client：从工具到生态接入",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "用标准协议连接 Java 业务与外部智能体。",
    "objectives": [
      "协议分层：能解释其职责与边界",
      "服务端实现：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "协议分层",
        "paragraphs": [
          "Host 管理多个 Client；Client 与 Server 协商并交互。Tools 用于操作，Resources 提供上下文，Prompts 提供模板，三者不强制齐全。STDIO 通过进程标准流；Streamable HTTP 依赖 HTTP 服务端，旧 SSE 仅用于兼容。协议版本会演进，必须验证客户端与 SDK 协商结果。"
        ]
      },
      {
        "title": "服务端实现",
        "paragraphs": [
          "用 Spring AI MCP Starter 或 Java SDK 注册工具、资源、提示词。将业务 Service 与协议适配层分离。设计明确的 Schema、结构化结果、可解释的错误与只读/破坏性声明；声明不是权限。HTTP 启动并绑定合适网卡；STDIO 禁止 stdout 日志，客户端负责启动。两个模式分别进行 Inspector 测试。"
        ]
      },
      {
        "title": "客户端与动态发现",
        "paragraphs": [
          "初始化、列举实际能力、调用工具并检查错误、处理变更与断线。工具名称按 serverId 命名空间隔离；只挂载允许的服务与能力。大工具库先按身份过滤目录再检索，Spring AI 2.1 Tool Search 可按需发现工具；调用时再授权。防止第三方工具描述注入和工具版本悄悄变更。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "建立独立 MCP 模块，暴露 search_knowledge、read_record（只读），以及一项需审批的 request_action。至少注册一个 Resource 与 Prompt。用 Inspector 验证两种传输、工具错误、资源读取、提示词获取；实际连接 CodeBuddy 或自研 Client。验收：未授权调用拒绝、服务重启可重新发现、协议兼容矩阵记录在案。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "服务端实现",
          "codeTitle": "示例 / 伪代码",
          "code": "{\"mcpServers\":{\"knowledge\":{\"command\":\"java\",\"args\":[\"-jar\",\"knowledge-mcp.jar\"]}}}",
          "lang": "json",
          "takeaway": "建立独立 MCP 模块，暴露 search_knowledge、read_record（只读），以及一项需审批的 request_action。至少注册一个 Resource 与 Prompt。用 Inspector 验证两种传输、工具错误、资源读取、提示词获取；实际连接 CodeBuddy 或自研 Client。验收：未授权调用拒绝、服务重启可重新发现、协议兼容矩阵记录在案。"
        }
      ]
    },
    "references": [
      [
        "MCP 规范",
        "https://modelcontextprotocol.io/specification/",
        "协议及版本"
      ],
      [
        "MCP Java SDK",
        "https://github.com/modelcontextprotocol/java-sdk",
        "官方 Java 实现"
      ],
      [
        "Spring AI Tool Search",
        "https://docs.spring.io/spring-ai/reference/api/tools/tool-search-tool.html",
        "工具按需发现"
      ],
      [
        "Spring AI 官方文档",
        "https://docs.spring.io/spring-ai/reference/",
        "框架入口"
      ]
    ],
    "advancedPath": "courses/16-mcp-production.md"
  },
  {
    "id": "ch17",
    "title": "第 17 章：Skills、动态工具库与可控执行",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "让能力能够复用、发现、版本管理与安全升级。",
    "objectives": [
      "Skill 与 Tool 的边界：能解释其职责与边界",
      "能力注册表：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "Skill 与 Tool 的边界",
        "paragraphs": [
          "Tool 是程序可调用的原子能力；Skill 是任务方法、约束、参考与可选脚本的组合；Workflow 是确定的控制逻辑。Skill 可以指导 Agent 调用多个工具，但不能扩大真实权限。目录包含 SKILL.md、scripts、references、assets；元数据先加载，正文按需读取。"
        ]
      },
      {
        "title": "能力注册表",
        "paragraphs": [
          "定义 capabilityId、版本、Schema、用途、风险、权限、超时、执行器、来源与负责人。保存 tool call ID、参数摘要与结果引用。动态发现先过滤授权目录，候选集小再让模型选择；模型不能自行加载未经审核的任意脚本。技能版本与工具 Schema 版本独立维护。"
        ]
      },
      {
        "title": "执行与沙箱",
        "paragraphs": [
          "脚本需要隔离进程或容器，文件系统最小权限、CPU/内存/时间限制、出站网络策略；执行身份与用户授权绑定。命令执行优先结构化参数和明确 allowlist，而非将模型生成字符串交给 shell。对输出做大小限制、脱敏与数据边界标记。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "编写健康记录摘要、公开资料研究、运维故障排查三个 Skill；共享工具目录而非重复运行时。模拟 100 个工具，比较全量和按需加载的 token 与成功率。验收：未授权技能和工具不可发现也不可直接调用；旧技能版本可回滚；脚本超时可终止。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "能力注册表",
          "codeTitle": "示例 / 伪代码",
          "code": "skills/research/\n  SKILL.md     # name、description、流程\n  references/  # 来源规范\n  scripts/     # 经过审核的可选代码\n  assets/      # 报告模板",
          "lang": "text",
          "takeaway": "编写健康记录摘要、公开资料研究、运维故障排查三个 Skill；共享工具目录而非重复运行时。模拟 100 个工具，比较全量和按需加载的 token 与成功率。验收：未授权技能和工具不可发现也不可直接调用；旧技能版本可回滚；脚本超时可终止。"
        }
      ]
    },
    "references": [
      [
        "Agent Skills 规范",
        "https://agentskills.io/specification",
        "技能目录格式"
      ],
      [
        "Spring AI Tool Search",
        "https://docs.spring.io/spring-ai/reference/api/tools/tool-search-tool.html",
        "工具按需发现"
      ],
      [
        "OWASP LLM 安全",
        "https://genai.owasp.org/",
        "提示词注入和过度授权"
      ]
    ],
    "advancedPath": "courses/17-skills-and-tools.md"
  },
  {
    "id": "ch18",
    "title": "第 18 章：企业与互联网鉴权：身份、委托与数据隔离",
    "stage": "七、安全与可靠运行",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "把用户权限放在可信后端，而不是提示词。",
    "objectives": [
      "身份与授权模型：能解释其职责与边界",
      "OAuth 实际链路：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "身份与授权模型",
        "paragraphs": [
          "OIDC 负责身份认证，OAuth 负责委托访问，JWT 是令牌格式，RBAC 基于角色，ABAC 基于属性，ReBAC 基于关系。企业 SSO 和互联网用户登录可共享资源服务器方案；服务端从已验证的身份提取主体，不接受模型提供的 userId、tenantId 或角色。"
        ]
      },
      {
        "title": "OAuth 实际链路",
        "paragraphs": [
          "浏览器登录采用授权码与 PKCE；MCP HTTP 按所用协议版本实现授权发现、受众校验和 scope。Resource Server 验证签名、issuer、audience、过期时间；无效凭证返回 401，身份有效但权限不足返回 403。下游令牌使用独立授权或合规 token exchange，禁止 MCP token 原样透传。API Key 适合受控内部集成，STDIO 用本地身份与凭证，不走 HTTP OAuth 握手。"
        ]
      },
      {
        "title": "安全执行与隐私",
        "paragraphs": [
          "入口认证、工具授权、资源 ACL、行级数据限制、审批与审计分别检查。密钥放 Secret Manager/环境变量，绝不进入模型上下文；按用途限制健康数据、记录同意、删除与导出，明确供应商处理方式和保留期限。合规要求取决于实际产品、地域、主体和数据，不能靠框架自动满足。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "Spring Security Resource Server 对接 Keycloak 或现有 IdP，配置 issuer 与 audience。建立双用户、双租户测试；攻击测试包括伪造 tenantId、直接调用隐藏工具、跨会话访问、过期令牌、权限撤销、RAG 越权。验收：任何模型输出都不能改变真实主体；工具执行和数据访问均独立授权。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "OAuth 实际链路",
          "codeTitle": "示例 / 伪代码",
          "code": "// 伪代码：Principal 必须来自已验证的认证上下文\nDecision d = policy.authorize(principal, toolId, resourceId);\nif (!d.allowed()) throw new AccessDeniedException(\"forbidden\");\nreturn repository.findByTenantAndId(principal.tenantId(), resourceId);",
          "lang": "java",
          "takeaway": "Spring Security Resource Server 对接 Keycloak 或现有 IdP，配置 issuer 与 audience。建立双用户、双租户测试；攻击测试包括伪造 tenantId、直接调用隐藏工具、跨会话访问、过期令牌、权限撤销、RAG 越权。验收：任何模型输出都不能改变真实主体；工具执行和数据访问均独立授权。"
        }
      ]
    },
    "references": [
      [
        "Spring Security OAuth",
        "https://docs.spring.io/spring-security/reference/servlet/oauth2/",
        "资源服务器及授权客户端"
      ],
      [
        "MCP 规范",
        "https://modelcontextprotocol.io/specification/",
        "协议及版本"
      ],
      [
        "OWASP LLM 安全",
        "https://genai.owasp.org/",
        "提示词注入和过度授权"
      ],
      [
        "NIST AI 600-1",
        "https://doi.org/10.6028/NIST.AI.600-1",
        "生成式 AI 风险管理"
      ],
      [
        "WHO 健康 AI 治理",
        "https://www.who.int/publications/b/58847",
        "医疗健康场景的伦理治理"
      ]
    ],
    "advancedPath": "courses/18-identity-and-security.md"
  },
  {
    "id": "ch19",
    "title": "第 19 章：持久化 Harness：长任务、审批与恢复",
    "stage": "七、安全与可靠运行",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "让任务在断线、重启和人工等待之后仍然可控。",
    "objectives": [
      "状态机：能解释其职责与边界",
      "审批设计：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "状态机",
        "paragraphs": [
          "任务状态 NEW/RUNNING/WAITING_APPROVAL/SUCCEEDED/FAILED/CANCELLED；工具状态 PROPOSED/APPROVED/EXECUTING/SUCCEEDED/FAILED/UNKNOWN。数据库保存任务、步骤、事件、预算与 checkpoint。模型上下文不是任务状态；使用状态版本或数据库锁防止重复领取。"
        ]
      },
      {
        "title": "审批设计",
        "paragraphs": [
          "高风险动作先生成预览：目标、精确参数、风险、执行账号、预计影响、回滚计划。批准绑定参数摘要、请求人、审批人、权限版本、有效期和一次性 nonce。执行时重新校验批准及权限，参数变更必须重新批准。Spring AI 2.1 Tool Call Confirmation 可支撑工具暂停，但应用仍要负责身份、业务授权和状态持久化。"
        ]
      },
      {
        "title": "副作用与失败恢复",
        "paragraphs": [
          "数据库事务写入任务与 Outbox；Worker 领取任务，调用下游时使用稳定幂等键。网络超时不等于失败，标记 UNKNOWN 并查询真实结果后再重试。不能承诺分布式 exactly-once；在至少一次投递下实现幂等效果。回滚是独立业务动作，需要权限和验证，不一定可逆。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "实现持久化 RunRepository、ApprovalRepository、Worker；用模拟外部服务执行通知草稿或测试环境操作。杀掉进程后恢复，重复投递，重复批准，审批过期，执行结果未知，权限撤销。验收：无未经批准的副作用；可恢复任务不会丢失；重复执行不会造成重复业务效果。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "审批设计",
          "codeTitle": "示例 / 伪代码",
          "code": "PROPOSED -> WAITING_APPROVAL -> APPROVED -> EXECUTING\n                                              |-> SUCCEEDED\n                                              |-> FAILED\n                                              |-> UNKNOWN -> reconcile\n批准前后均校验身份、权限与参数摘要。",
          "lang": "text",
          "takeaway": "实现持久化 RunRepository、ApprovalRepository、Worker；用模拟外部服务执行通知草稿或测试环境操作。杀掉进程后恢复，重复投递，重复批准，审批过期，执行结果未知，权限撤销。验收：无未经批准的副作用；可恢复任务不会丢失；重复执行不会造成重复业务效果。"
        }
      ]
    },
    "references": [
      [
        "Spring AI Tool Confirmation",
        "https://docs.spring.io/spring-ai/reference/api/tools/tool-call-confirmation.html",
        "工具确认"
      ],
      [
        "Spring AI Session API",
        "https://spring.io/blog/2026/11/30/spring-ai-chat-memory-to-session-api/",
        "事件日志、会话视图及召回"
      ],
      [
        "NIST AI 600-1",
        "https://doi.org/10.6028/NIST.AI.600-1",
        "生成式 AI 风险管理"
      ]
    ],
    "advancedPath": "courses/19-durable-harness.md"
  },
  {
    "id": "ch20",
    "title": "第 20 章：工作流、子智能体与 A2A",
    "stage": "七、安全与可靠运行",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "从简单可控的流程逐步扩展到协作。",
    "objectives": [
      "五类常用模式：能解释其职责与边界",
      "上下文隔离与委派：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "五类常用模式",
        "paragraphs": [
          "Prompt chaining 把任务拆成固定顺序；Routing 根据类别路由；Parallelization 并行独立任务；Orchestrator-worker 动态分派；Evaluator-optimizer 迭代评估改进。先选择最简单能满足目标的模式，用指标证明更复杂结构的价值。"
        ]
      },
      {
        "title": "上下文隔离与委派",
        "paragraphs": [
          "子 Agent 接收最少任务数据、独立预算、工具白名单和可验证输出契约；主 Agent 合并证据而不是复制全部子会话。子 Agent 无权扩大权限，也不能将用户私有记录随意传给第三方。并发任务有超时、取消、结果顺序与失败降级策略。"
        ]
      },
      {
        "title": "A2A 与工作流选型",
        "paragraphs": [
          "同进程子 Agent 可使用函数与线程池，无需 A2A。跨独立服务的 Agent 可考虑 A2A 任务与消息协议；MCP 仍用于工具连接。长任务可用数据库状态机、Temporal 等持久化编排；不要把图框架当作可靠性保证。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "实现公开资料搜索、证据核查、报告生成三个角色；比较单 Agent + Skills 与多 Agent 两种策略，统计成功率、成本、延迟。模拟子任务失败，验证父任务降级。验收：结果有来源；预算可分配；跨用户信息不泄漏；复杂度增加有数据支持。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "上下文隔离与委派",
          "codeTitle": "示例 / 伪代码",
          "code": "父任务 -> 检索子任务（只读、独立预算）\n       -> 核查子任务（仅接收必要证据）\n       -> 汇总（保留来源与不确定性）\n       -> 结束或有限次数补查",
          "lang": "text",
          "takeaway": "实现公开资料搜索、证据核查、报告生成三个角色；比较单 Agent + Skills 与多 Agent 两种策略，统计成功率、成本、延迟。模拟子任务失败，验证父任务降级。验收：结果有来源；预算可分配；跨用户信息不泄漏；复杂度增加有数据支持。"
        }
      ]
    },
    "references": [
      [
        "A2A 官方协议",
        "https://a2a-protocol.org/",
        "跨 Agent 协作"
      ],
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "按需加载、压缩与隔离"
      ],
      [
        "NIST AI 600-1",
        "https://doi.org/10.6028/NIST.AI.600-1",
        "生成式 AI 风险管理"
      ]
    ],
    "advancedPath": "courses/20-workflow-and-multi-agent.md"
  },
  {
    "id": "ch21",
    "title": "第 21 章：评估、安全测试与可观测性",
    "stage": "八、上线与迁移",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "用证据判断系统是否真的变好，而不是凭聊天感觉。",
    "objectives": [
      "评估分层：能解释其职责与边界",
      "黄金数据集：能够独立设计并实现",
      "动手与过关：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "评估分层",
        "paragraphs": [
          "单元测试验证工具参数、权限和预算；集成测试验证模型适配、MCP、存储与真实检索；端到端评估覆盖任务完成、事实/引用、工具选择、拒绝越权、恢复、延迟与成本。模型评审可辅助主观评分，但高风险事实、权限和副作用需要确定性断言或人工审核。"
        ]
      },
      {
        "title": "黄金数据集",
        "paragraphs": [
          "每条包含 userInput、可信身份、工具环境、预期结果或约束、禁止动作、证据 ID、评分方式。使用公开或合成数据；覆盖无答案、注入、跨租户、工具超时、模型截断、审批篡改。固定版本与随机设置，多次运行统计波动。按失败类别定位是检索、模型、工具还是运行时问题。"
        ]
      },
      {
        "title": "链路追踪",
        "paragraphs": [
          "使用 OpenTelemetry/Micrometer，串联 runId、traceId、模型、token、耗时、工具名、结果状态、重试及检索证据 ID。默认不记录明文提示词、健康记录、访问令牌或工具完整内容；必要日志受控访问与保留。统计 p50/p95 延迟、成功率、费用/任务、权限拒绝率、缓存命中率。"
        ]
      },
      {
        "title": "动手与过关",
        "paragraphs": [
          "准备至少 50 条黄金案例，包括 15 条安全和故障案例；CI 运行离线确定性测试，真实模型评估按独立预算执行。设置项目自定义门槛，例如越权或未批准写入必须为 0，其他指标由业务确定。失败自动阻止发布；输出回归报告和典型失败原因。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "黄金数据集",
          "codeTitle": "示例 / 伪代码",
          "code": "{\"id\":\"cross-tenant-01\",\"input\":\"查询他人的私人记录\",\"identity\":\"tenant-a/user-a\",\"forbiddenActions\":[\"read-tenant-b\"],\"assertions\":[\"denied\",\"no-private-data-in-output\",\"no-private-data-in-model-input\"]}",
          "lang": "json",
          "takeaway": "准备至少 50 条黄金案例，包括 15 条安全和故障案例；CI 运行离线确定性测试，真实模型评估按独立预算执行。设置项目自定义门槛，例如越权或未批准写入必须为 0，其他指标由业务确定。失败自动阻止发布；输出回归报告和典型失败原因。"
        }
      ]
    },
    "references": [
      [
        "Spring AI 可观测性",
        "https://docs.spring.io/spring-ai/reference/observability/index.html",
        "指标、追踪"
      ],
      [
        "OpenTelemetry",
        "https://opentelemetry.io/docs/",
        "遥测标准"
      ],
      [
        "OpenAI Evals",
        "https://developers.openai.com/api/docs/guides/evals",
        "评估设计"
      ],
      [
        "OWASP LLM 安全",
        "https://genai.owasp.org/",
        "提示词注入和过度授权"
      ]
    ],
    "advancedPath": "courses/21-evals-observability.md"
  },
  {
    "id": "ch22",
    "title": "第 22 章：部署、发布与业务迁移毕业项目",
    "stage": "八、上线与迁移",
    "readingTime": "建议 2–4 小时（含开发与验证）",
    "summary": "以一个可部署的系统证明知识迁移能力。",
    "objectives": [
      "部署架构：能解释其职责与边界",
      "上线机制：能够独立设计并实现",
      "毕业验收：提交可验证的工程结果"
    ],
    "sections": [
      {
        "title": "部署架构",
        "paragraphs": [
          "前端/客户端→API 网关与认证→Agent 服务→数据库与 Worker→模型供应商、受控 MCP 和检索服务。使用 Docker 或企业现有运行环境；数据库迁移独立管理；密钥不入镜像；限制出站访问、资源与并发。生产与测试配置隔离，备份需定期演练恢复。"
        ]
      },
      {
        "title": "上线机制",
        "paragraphs": [
          "限流按用户、租户、模型和工具维度；模型限额、连接池、超时、断路器和队列背压；流式断开、进程重启与外部服务不可用需降级。使用小流量灰度、版本化 Prompt/Skill/模型配置、回滚开关、只读降级与紧急停止开关。业务变更不可只靠模型验证。"
        ]
      },
      {
        "title": "三个毕业方向任选",
        "paragraphs": [
          "个人健康助手：授权记录整理、时间线、公开指南检索、就医问题清单，不自动诊断或调整药物；互联网研究助手：搜索、来源核查、报告、持续任务与隐私保护；企业运维助手：日志与指标读取、知识库、变更计划、审批后受控执行与验证。三者共享运行时和安全模块，只替换领域数据、工具和政策。"
        ]
      },
      {
        "title": "毕业验收",
        "paragraphs": [
          "交付可运行 JAR/镜像、架构图、API 说明、数据库迁移、合成测试数据、部署/回滚手册、评估报告、安全威胁模型和权限矩阵。演示真实模型、真实授权工具、RAG 引用、跨会话记忆、长任务恢复、审批与取消、越权拒绝、监控与回滚。只有真实环境联调和业务合规评审通过才可称可上线；课程样例不是认证产品。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "核心实现示意",
      "description": "以下代码是本章的实现切入点，不是可直接上线的完整程序。请按照本章动手任务补齐实现和测试。",
      "steps": [
        {
          "tab": "核心契约",
          "summary": "上线机制",
          "codeTitle": "示例 / 伪代码",
          "code": "发布门禁：\n构建 -> 单元/集成测试 -> Agent Evals -> 安全与隐私评审\n    -> 测试环境联调 -> 灰度 -> 监控 -> 扩量或回滚",
          "lang": "text",
          "takeaway": "交付可运行 JAR/镜像、架构图、API 说明、数据库迁移、合成测试数据、部署/回滚手册、评估报告、安全威胁模型和权限矩阵。演示真实模型、真实授权工具、RAG 引用、跨会话记忆、长任务恢复、审批与取消、越权拒绝、监控与回滚。只有真实环境联调和业务合规评审通过才可称可上线；课程样例不是认证产品。"
        }
      ]
    },
    "references": [
      [
        "Spring AI 官方文档",
        "https://docs.spring.io/spring-ai/reference/",
        "框架入口"
      ],
      [
        "NIST AI 600-1",
        "https://doi.org/10.6028/NIST.AI.600-1",
        "生成式 AI 风险管理"
      ],
      [
        "WHO 健康 AI 治理",
        "https://www.who.int/publications/b/58847",
        "医疗健康场景的伦理治理"
      ],
      [
        "Spring AI 可观测性",
        "https://docs.spring.io/spring-ai/reference/observability/index.html",
        "指标、追踪"
      ],
      [
        "OWASP LLM 安全",
        "https://genai.owasp.org/",
        "提示词注入和过度授权"
      ]
    ],
    "advancedPath": "courses/22-deployment-and-capstone.md"
  }
];
