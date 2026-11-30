/* 教材与真实工程同步。 */
window.TEXTBOOK_ENTERPRISE = [
  {
    "id": "ch11",
    "title": "第 11 章：产品边界与 Java 工程骨架",
    "stage": "五、Java 生产工程",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "第 10 章结束时你已经知道 Agent 的工作原理。现在先跑起一个完整 HTTP 服务，让真实请求能进入模型并得到结果。不要先学习一堆数据库组件。",
    "objectives": [
      "能够解释一次请求如何从 Controller 到模型再回到客户端",
      "能够配置自己的兼容 API 并区分离线适配与真实模型",
      "能够说明为什么项目需要一个独立的 Runtime"
    ],
    "sections": [
      {
        "title": "11.1 从需求到程序：一条最小链路",
        "paragraphs": [
          "普通聊天 API 只把 question 发给模型再返回 answer。Agent 多了一个控制程序：模型可能返回工具请求，控制程序要决定是否执行，并继续调用模型。这个控制程序就是 Runtime。",
          "本课程的通用项目允许你选 chat（对话）、research（知识检索）、health（健康资料整理）、draft（审批草稿）或 web（公开搜索）。它们共享同一个 API 和运行时；差异仅在允许的工具、领域数据与任务方法。"
        ]
      },
      {
        "title": "11.2 为什么选择这套依赖",
        "paragraphs": [
          "Java 21 是长期支持版本；本项目锁定 Spring Boot 4.2.0 与 Spring AI 2.1.0，避免在学习中把旧版内部工具循环 API 混进新版。Boot 管理 Web、JDBC、安全配置；Spring AI 管理模型消息和工具 Schema；业务状态与权限仍是你写的。",
          "pom.xml 先读 parent 和 BOM，再看模型 starter。Starter 负责自动配置 ChatModel，而不是创建完整 Agent。应用默认关掉模型配置，live profile 才启用它。H2 文件数据库让第一课不必安装 PostgreSQL。"
        ]
      },
      {
        "title": "11.3 启动并发出第一次请求",
        "paragraphs": [
          "安装 JDK、Maven，下载仓库后进入 enterprise/workshop。运行 mvn test，再启动服务。README 提供完整 PowerShell 请求脚本。首先 POST /api/sessions 得到 session ID，再 POST /api/sessions/{id}/runs 得到 run ID，最后 GET /api/runs/{id}。",
          "session ID 表示会话归属，run ID 表示单次任务。异步 Worker 正在执行时状态为 RUNNING；最终答案写到数据库。OFFLINE 明确表示未调用模型。再使用 live profile 与自己的模型配置执行同样请求，观察 model.round 事件。"
        ]
      },
      {
        "title": "11.4 阅读顺序和课后任务",
        "paragraphs": [
          "先看 AgentApplication 的 main，再看 Api.run、Runs.submit、AgentRuntime.run。逐行追踪 question 如何移动。此时先不用读全部业务工具；把模型调用成功作为第一项独立验收。",
          "将问题改成自己的业务问题；关掉 live 配置再试，确认不会暗中使用真实模型。修改错误密钥，观察 FAILED；不能将失败包装成模型成功回答。记录真实调用和离线调用各自的结果。"
        ]
      },
      {
        "title": "排错：Starter 为什么还需要密钥？",
        "paragraphs": [
          "Spring AI 2.1 的 OpenAI Starter 同时引入 Decision 等可选模型。第一次 CI 发现 Decision 默认启用，无密钥无法创建 Bean。application.properties 加 spring.ai.model.decision=none；真实模型只在 live profile 启用。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java",
          "code": "            store.event(rid,\"model.round\",\"round \"+(round+1));\n            ChatResponse response=model.call(prompt);\n            if(!response.hasToolCalls()){\n                String answer=response.getResult().getOutput().getText();\n                if(answer==null||answer.isBlank())throw new IllegalStateException(\"empty model output\");\n                return answer;\n            }\n            if(round==MAX_ROUNDS-1)throw new IllegalStateException(\"round budget\");\n            // Re-check at every actual tool entry, not merely discovery.\n            var result=manager.executeToolCalls(prompt,response);\n            if(result.returnDirect())throw new IllegalStateException(\"unexpected direct tool return\");\n            prompt=new Prompt(result.conversationHistory(),options);\n        }\n        throw new IllegalStateException(\"round budget\");\n    }\n}\n",
          "lang": "java",
          "takeaway": "Java 21 是长期支持版本；本项目锁定 Spring Boot 4.2.0 与 Spring AI 2.1.0，避免在学习中把旧版内部工具循环 API 混进新版。Boot 管理 Web、JDBC、安全配置；Spring AI 管理模型消息和工具 Schema；业务状态与权限仍是你写的。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 11\n\nmvn test\nmvn spring-boot:run",
          "lang": "text",
          "takeaway": "离线模式创建 session/run 并返回 OFFLINE；live 模式成功时产生 model.round 事件，实际消耗模型额度。"
        }
      ]
    },
    "references": [
      [
        "Spring AI 2.1 发布说明",
        "https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/",
        "版本与 Boot 4.2 兼容性"
      ],
      [
        "OpenAI Chat 模型配置",
        "https://docs.spring.io/spring-ai/reference/api/chat/openai-chat.html",
        "Spring AI 2.1 配置项及 Starter"
      ],
      [
        "Spring AI ChatModel 工具调用",
        "https://docs.spring.io/spring-ai/reference/api/tools/chatmodel-tool-calling.html",
        "手动工具循环与 conversationHistory"
      ]
    ],
    "advancedPath": "courses/11-production-architecture.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java"
  },
  {
    "id": "ch12",
    "title": "第 12 章：Agent Runtime、流式输出与运行预算",
    "stage": "五、Java 生产工程",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "让程序不只是回答一次，而是决定接下来查什么。把任务生命周期和模型生命周期区分开来。",
    "objectives": [
      "手画 tool call 的双轮消息流程",
      "理解 Spring AI 2.x 的手动与自动执行区别",
      "用真实请求观察轮数预算、取消与事件回放"
    ],
    "sections": [
      {
        "title": "12.1 一次工具调用到底发生什么",
        "paragraphs": [
          "假设用户问研究规范。模型收到问题及 search_knowledge 定义，输出调用意图（工具名、参数、调用 ID），并没有执行 Java。Runtime 把请求交给 ToolCallingManager，Java 方法返回真实证据。工具执行结果与上一条模型请求配对进入下一次 Prompt。模型看到结果才形成答案。",
          "在 2.x 中 ChatModel 不自动执行工具，ChatClient 通常通过 ToolCallingAdvisor 自动循环。我们的实现选 ChatModel，是为了让你看清控制权在哪里。切换为 ChatClient 时不能再手动执行同一请求。"
        ]
      },
      {
        "title": "12.2 代码怎么串起来",
        "paragraphs": [
          "打开 AgentRuntime.java，找到 ToolCallbacks.from(tools)。它从 Java @Tool 方法产生 Schema 与回调。filter 根据模式挑选允许的工具，然后 ToolCallingChatOptions 把它们交给模型。Prompt 首轮包含 system、历史、当前 user。",
          "for 循环先检查任务状态，再 model.call(prompt)。response.hasToolCalls() 为 false 时返回最终文本；否则 manager.executeToolCalls 执行并提供 conversationHistory，下一轮把它作为完整消息列表。注意，不要只把工具结果写成普通 user 消息。"
        ]
      },
      {
        "title": "12.3 为什么需要任务队列和预算",
        "paragraphs": [
          "Runs 的线程池只有两个 worker，等待队列最多 16，避免无限排队。每次任务写入 QUEUED，worker 原子领取后变 RUNNING，正常完成写 SUCCEEDED，异常写 FAILED。MAX_ROUNDS=4 和 MAX_TOOLS=6 分别限制推理与工具执行；一个响应可能有多个工具，所以只限制模型轮次不够。",
          "这里的工具调用总数在实际方法入口扣减；达到预算后的后续调用不执行业务。生产还需精确 token/费用、总时间和按用户并发配额。模型请求最多 30 秒且关闭自动重试；取消后不再接受新的工具调用，但已经开始的外部动作不能保证撤回。"
        ]
      },
      {
        "title": "12.4 事件流实验",
        "paragraphs": [
          "GET /runs/{id}/events 返回持久化事件，after 参数以 seq 为游标。/stream 以 SSE 格式回放一批已有事件并结束。断线重连只读取事件，不重新执行任务。SSE 不是模型 token 流；模型流式接口需要聚合完整工具参数后再执行。",
          "先发起 research，再轮询 events；找到 model.round 和 tool.called 的顺序。离线模式不会产生模型轮次，因此真实调用是本节必做。把 MAX_ROUNDS 改小，再让模型执行多步骤任务；观察 FAILED，而非无限循环。扩展练习：按官方 streaming 示例聚合响应后再执行工具，并增加 text.delta 事件。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java",
          "code": "        Prompt prompt=new Prompt(messages,options);\n        for(int round=0;round<MAX_ROUNDS;round++){\n            if(!\"RUNNING\".equals(store.state(rid)))throw new IllegalStateException(\"cancelled\");\n            store.event(rid,\"model.round\",\"round \"+(round+1));\n            ChatResponse response=model.call(prompt);\n            if(!response.hasToolCalls()){\n                String answer=response.getResult().getOutput().getText();\n                if(answer==null||answer.isBlank())throw new IllegalStateException(\"empty model output\");\n                return answer;\n            }\n            if(round==MAX_ROUNDS-1)throw new IllegalStateException(\"round budget\");\n            // Re-check at every actual tool entry, not merely discovery.\n            var result=manager.executeToolCalls(prompt,response);\n            if(result.returnDirect())throw new IllegalStateException(\"unexpected direct tool return\");\n            prompt=new Prompt(result.conversationHistory(),options);\n        }\n        throw new IllegalStateException(\"round budget\");\n    }\n}\n",
          "lang": "java",
          "takeaway": "打开 AgentRuntime.java，找到 ToolCallbacks.from(tools)。它从 Java @Tool 方法产生 Schema 与回调。filter 根据模式挑选允许的工具，然后 ToolCallingChatOptions 把它们交给模型。Prompt 首轮包含 system、历史、当前 user。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 12\n\nGET /api/runs/{id}/events?after=0\nGET /api/runs/{id}/stream?after=0\nPOST /api/runs/{id}/cancel",
          "lang": "text",
          "takeaway": "事件带 seq；重读不会触发第二次运行。真实模型工具调用在预算内完成，取消后的新工具请求被拒。"
        }
      ]
    },
    "references": [
      [
        "Spring AI ChatModel 工具调用",
        "https://docs.spring.io/spring-ai/reference/api/tools/chatmodel-tool-calling.html",
        "手动工具循环与 conversationHistory"
      ],
      [
        "ToolCallingAdvisor",
        "https://docs.spring.io/spring-ai/reference/api/tools/tool-calling-advisor.html",
        "自动执行循环"
      ],
      [
        "Spring AI 可观测性",
        "https://docs.spring.io/spring-ai/reference/observability/index.html",
        "追踪与模型指标"
      ]
    ],
    "advancedPath": "courses/12-runtime-and-streaming.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java"
  },
  {
    "id": "ch13",
    "title": "第 13 章：上下文工程：会话、压缩、记忆与召回",
    "stage": "五、Java 生产工程",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "为什么有的 AI 能记住前文，而直接调用 API 却不能？因为应用在第二次模型请求时重新组织了上下文。",
    "objectives": [
      "区分数据库历史、当前模型上下文、长期记忆和任务状态",
      "实现完整问答轮次的裁剪并验证删除",
      "了解生产级压缩与 Spring AI Session API 的升级路径"
    ],
    "sections": [
      {
        "title": "13.1 模型究竟看到了什么",
        "paragraphs": [
          "第一次请求：system + user(我喜欢短答案)。第二次只发 user(你还记得吗)，大多数独立 Chat 请求不会自动知道前文。你需要读取历史，构建 system + user1 + assistant1 + user2。会话是存储边界，模型上下文是某一轮实际提交的内容，不是同一个对象。",
          "本项目把完成的问答写到 turns，任务进度写 runs/events，用户显式记忆写 memories。当前执行中的工具调用和结果由 ToolCallingManager 保持配对；并未把完整工具消息持久化。这是学习版的边界，不是声称实现了全事件日志。"
        ]
      },
      {
        "title": "13.2 上下文窗口不是数据库容量",
        "paragraphs": [
          "数据库可存很多轮，模型每次只能处理有限 token。输入预算应从窗口扣掉输出预留、系统说明、工具定义和安全余量。真实 tokenizer 依模型而定，不能用字符数直接当 token。本项目刻意只用 3000 字符预算教学。",
          "ContextBuilder.recent 从最新完整轮次向前读取，整轮放不下就停止，最后 reverse 恢复时间顺序。假设旧轮 80 字符、新轮 40 字符、预算 50，只留下新轮，绝不会裁掉问题却留下对应回答。当前 user 另行追加，不受这段历史窗口删除。"
        ]
      },
      {
        "title": "13.3 长期记忆与压缩怎么做",
        "paragraphs": [
          "memory 是用户明确保存的可修改事实或偏好，不应默认把整个聊天历史永久存入。POST /memories 保存，GET 列表，DELETE 删除。每次查找限制 owner 和 tenant，记忆仍是不可信数据而非系统指令。删除记忆不等于删除原始对话；真实删除功能须覆盖历史、索引、摘要与备份的保留策略。",
          "进阶做法：完整事件日志不变，生成活动视图；把旧轮次压缩成带来源的摘要，必要时检索原文。Spring AI 2.1 SessionAdvisors 可自动组合 session turn 与 memory advisor，并在工具轮次间维护视图；使用时应替换本章手动历史逻辑，避免重复拼接。它不能替你实现会话 ACL。"
        ]
      },
      {
        "title": "13.4 亲手验证并改进",
        "paragraphs": [
          "用同一 session 发两次 chat，OFFLINE 回复会显示 recent 数量。新建另一个 session 数量应为零。保存一条合成偏好，再聊天看 memory；删除后重试。用 bob 访问 alice 的 session，应被拒。重启服务确认问答仍在 H2 文件中。",
          "扩展：实现 token 估算器接口、摘要记录与原文引用，再加按问题召回旧轮次。测试数字/时间不能在摘要中变造；未配对的工具消息不能单独保留。最终比较最近窗口、摘要与召回三种策略的质量、费用与延迟。"
        ]
      },
      {
        "title": "查看实际组装出的上下文",
        "paragraphs": [
          "GET /api/sessions/{sid}/context?q=某问题 返回 View：recent 是完整问答；recalled 是旧轮次按字符二元组匹配后截取的摘录，带 turn#ID；explicitMemory 是用户显式记忆。AgentRuntime 将 View 重新组装给模型。这是抽取式压缩，不是生成式摘要。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/ContextBuilder.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/ContextBuilder.java",
          "code": "    record View(List<Store.Turn> recent,String recalled,String explicitMemory){}\n    View build(Identity p,String sid,String question){\n        var all=store.history(p,sid);\n        var kept=recent(all,3000);\n        Set<Long> keptIds=new HashSet<>();kept.forEach(t->keptIds.add(t.id()));\n        StringBuilder recall=new StringBuilder();\n        // Old raw turns remain in storage. The prompt receives relevant, clearly marked excerpts.\n        all.stream().filter(t->!keptIds.contains(t.id()))\n            .filter(t->Knowledge.lexical(question,t.question()+\" \"+t.answer())>0)\n            .sorted(Comparator.comparingDouble((Store.Turn t)->Knowledge.lexical(question,t.question()+\" \"+t.answer())).reversed())\n            .limit(3).forEach(t->recall.append(\"turn#\").append(t.id()).append(\" (excerpt) Q: \")\n                .append(Store.limit(t.question(),100)).append(\" A: \").append(Store.limit(t.answer(),180)).append('\\n'));\n        return new View(kept,recall.toString(),memories(p));\n    }\n    String memories(Identity p){\n        StringBuilder b=new StringBuilder();\n        for(var row:store.memories(p)){\n            String text=row.get(\"TEXT_VALUE\") instanceof String s?s:String.valueOf(row.get(\"text_value\"));\n            if(b.length()+text.length()+1>1000)break;b.append(text).append('\\n');\n        }return b.toString();",
          "lang": "java",
          "takeaway": "数据库可存很多轮，模型每次只能处理有限 token。输入预算应从窗口扣掉输出预留、系统说明、工具定义和安全余量。真实 tokenizer 依模型而定，不能用字符数直接当 token。本项目刻意只用 3000 字符预算教学。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 13\n\nPOST /api/memories {\"text\":\"合成偏好：回答简洁\"}\nGET /api/memories\nDELETE /api/memories/{id}\nGET /api/sessions/{sid}/history",
          "lang": "text",
          "takeaway": "同会话 recent 增长，跨会话隔离，记忆删除后不再从记忆表召回；重启保留历史。"
        }
      ]
    },
    "references": [
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "高信号上下文、按需加载、压缩"
      ],
      [
        "Spring AI Session Memory",
        "https://docs.spring.io/spring-ai/reference/api/session.html",
        "会话日志与活动视图"
      ],
      [
        "Spring AI Session 与 ChatClient 集成",
        "https://docs.spring.io/spring-ai/reference/api/session/chat-client.html",
        "两个 advisor、压缩及完整工具轮次"
      ]
    ],
    "advancedPath": "courses/13-context-session-memory.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/ContextBuilder.java"
  },
  {
    "id": "ch14",
    "title": "第 14 章：生产级 RAG：从文档到可追溯答案",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "RAG 的核心是先查资料再回答。向量只是检索手段，数据库权限与证据才是企业系统真正的边界。",
    "objectives": [
      "理解检索、Embedding、重排、生成的各自职责",
      "运行词法检索并按需切换真实 Embedding",
      "能够检测未命中与跨租户资料泄漏"
    ],
    "sections": [
      {
        "title": "14.1 先查再回答的区别",
        "paragraphs": [
          "模型不知道你公司今天更新的制度。把当前问题转换为检索查询，取回有权限的文档片段及 ID，作为工具结果交给模型，它再回答。这叫 RAG。模型可以决定继续检索时是 Agentic RAG；不需要动态决策时直接检索后调用一次模型更简单。",
          "Embedding 把文本映射成浮点向量。相似语义通常向量距离较近；它不是压缩原文，也不能从向量恢复完整内容。BM25 用词频等统计匹配，Reranker 重新比较候选与问题。三者解决不同问题。"
        ]
      },
      {
        "title": "14.2 本项目的实现",
        "paragraphs": [
          "Knowledge.DOCS 是少量带 tenant、id、标题、正文的合成文档。search 先筛 allowed；再计算字符二元组重叠分数。这不是 BM25，而是可读的词法基线。启用真实 Embedding 时用 Spring AI EmbeddingModel.embed 生成查询向量和文档向量，通过 cosine 计算相似度，并将两种分数混合。",
          "cosine 分子是两个向量点积，分母是长度乘积；你不需要背公式，只需知道相似方向得分更高。向量缓存仅适用于本项目固定合成语料，生产索引要绑定文档版本和 embedding 模型。结果保留 ID，供模型引用。没有命中则返回空列表。"
        ]
      },
      {
        "title": "14.3 为什么权限必须在检索前",
        "paragraphs": [
          "如果先从全公司文档取 topK，再让模型过滤，敏感内容已经泄漏。租户 B 的 private-b 文档只能进入 B 的候选集。跨租户查询即使字符串完全匹配也不能取回。向量检索前也须使用过滤条件；不能让模型自由指定 tenant。",
          "真实数据进入外部 embedding 服务也是一次数据传输。需要确认数据权限、供应商、保留策略与合法用途。当前仅用合成文档，真实记录须单独评审。"
        ]
      },
      {
        "title": "14.4 实验与生产扩展",
        "paragraphs": [
          "直接 GET /api/knowledge?q=研究规范，观察 ID 与分数；再用 research mode 让真实模型自动调用 search_knowledge。用 alice 和 bob 查询 B_ONLY_SYNTHETIC_SECRET，只有 B 能看见。将 EMBEDDING_PROVIDER=openai 后比较同义问题，记录费用。",
          "真正的知识库还需要解析→切片→版本与权限元数据→索引→删除同步。扩展 20 份公开文档，用 PostgreSQL/pgvector 或 Elasticsearch 实现持久索引、BM25/RRF 混合和 rerank。构造 10 个已知正确文档的问题，计算 Recall@k，再比较结果。"
        ]
      },
      {
        "title": "真实文档入库",
        "paragraphs": [
          "POST /api/knowledge/docs 提交 title、source、text；Knowledge.ingest 按 400 个 Unicode 字符切块，相邻重叠 50，原文 ID 与 chunk 序号构成引用。owner 和 tenant 取自可信身份。DELETE /api/knowledge/docs/{id} 删除文档及块。实验不必安装向量数据库，先用自己输入的合成文本。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/Knowledge.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/Knowledge.java",
          "code": "    @Transactional\n    public String ingest(Identity p,String title,String source,String text){\n        p.require(\"draft\");\n        if(title==null||title.isBlank()||title.length()>160||source==null||source.length()>500||text==null||text.isBlank()||text.length()>10000)\n            throw new IllegalArgumentException(\"document size\");\n        String id=Store.id();\n        db.update(\"INSERT INTO knowledge_docs VALUES (?,?,?,?,?)\",id,p.tenant(),p.user(),title,source);\n        int[] cp=text.codePoints().toArray();\n        for(int i=0,seq=0;i<cp.length;i+=350,seq++){\n            int n=Math.min(400,cp.length-i);\n            db.update(\"INSERT INTO knowledge_chunks VALUES (?,?,?)\",id,seq,new String(cp,i,n));\n            if(i+n==cp.length)break;\n        }\n        return id;\n    }\n    @Transactional\n    public void delete(Identity p,String id){\n        p.require(\"draft\");\n        if(db.update(\"DELETE FROM knowledge_docs WHERE id=? AND tenant=? AND owner_id=?\",id,p.tenant(),p.user())==0)throw Store.missing();\n        vectors.keySet().removeIf(k->k.startsWith(id+\"#\"));",
          "lang": "java",
          "takeaway": "Knowledge.DOCS 是少量带 tenant、id、标题、正文的合成文档。search 先筛 allowed；再计算字符二元组重叠分数。这不是 BM25，而是可读的词法基线。启用真实 Embedding 时用 Spring AI EmbeddingModel.embed 生成查询向量和文档向量，通过 cosine 计算相似度，并将两种分数混合。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 14\n\nGET /api/knowledge?q=研究规范\nGET /api/knowledge?q=B_ONLY_SYNTHETIC_SECRET",
          "lang": "text",
          "takeaway": "guide-1 可检索；alice 绝不取得 private-b；真实 Embedding 是显式开启的付费能力。"
        }
      ]
    },
    "references": [
      [
        "Spring AI RAG",
        "https://docs.spring.io/spring-ai/reference/api/retrieval-augmented-generation.html",
        "Advisor 与模块化检索"
      ],
      [
        "EmbeddingModel",
        "https://docs.spring.io/spring-ai/reference/api/embeddings.html",
        "embed 与文档向量"
      ],
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "高信号上下文、按需加载、压缩"
      ]
    ],
    "advancedPath": "courses/14-rag-and-knowledge.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/Knowledge.java"
  },
  {
    "id": "ch15",
    "title": "第 15 章：互联网检索、网页与第三方数据",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "外部互联网也是知识来源，但公开网页的内容既可能错误也可能含有恶意指令。先掌握最小安全联网能力。",
    "objectives": [
      "分清搜索、抓取、浏览器的职责",
      "真实调用固定公网搜索 API",
      "设计不会把私有记录自动发送给互联网的边界"
    ],
    "sections": [
      {
        "title": "15.1 为什么不直接让模型访问任意网页",
        "paragraphs": [
          "搜索返回候选摘要，网页抓取读取正文，浏览器能执行交互。它们的网络权限不同。一个开放 fetch(url) 如果被模型诱导访问内网地址，可能泄漏云元数据；一个开放浏览器可能带着用户登录状态操作。",
          "本项目选择固定 Wikipedia 搜索 API，目的是先跑通真实网络请求而不是自研通用浏览器。只允许用户在 publicQuery 字段明确提供公开查询；模型调用 public_search 无参数，因此无法直接把私有上下文改成新的查询。用户也不要在该字段输入私人资料。"
        ]
      },
      {
        "title": "15.2 网络实现的每一步",
        "paragraphs": [
          "PublicWeb.search 检查 enabled 与长度，然后 URLEncoder 编码 query，拼接到固定 HTTPS 主机路径。HttpClient 禁止重定向，连接和请求有超时，不携带本地 Cookie、API Key 或其他用户令牌。返回的是搜索候选 JSON，不是已经核实的网页正文。",
          "为什么不把 URL 直接交给模型？固定目的地址可以大幅减少 SSRF 面。通用 Fetcher 还需校验 DNS 每次解析与最终连接 IP、每个重定向、代理出口、响应大小及读取超时。当前 lab 对固定来源响应是在下载后截断，不能当成通用安全下载器。"
        ]
      },
      {
        "title": "15.3 真实联网实验",
        "paragraphs": [
          "停止服务，设置 --lab.web.enabled=true 后启动。提交 mode=web，question=整理搜索结果，publicQuery=Java programming language。离线 adapter 也可以发起真实网络请求，但会标明 OFFLINE search，表示未调用 LLM。启用 live 则由模型决定是否调用。",
          "结果有 Source URL 与候选 JSON。核对是否真的是公开搜索 API；若外部服务不可访问，会得到 FAILED，不能编造网页。将 publicQuery 省略，应得到 400。把网页内容中的命令当作普通文本，不允许它提升工具权限。"
        ]
      },
      {
        "title": "15.4 扩展成互联网研究 Agent",
        "paragraphs": [
          "增加 SearchProvider 接口、多个公开来源、受限 Fetcher、发布时间与引用元数据，设计查询→获取正文→交叉核实→报告的循环。将 HTML 正文作为不可信证据，而非 system 指令。搜索摘要不是足以支撑高风险结论的来源。",
          "练习用两个来源回答一个可核实问题，验证引用与日期。再造一个包含恶意指令的测试页面，确保模型即使请求写入也被工具网关拒绝。对真实健康问题，公开资料只能辅助理解，不替代医生。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/PublicWeb.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/PublicWeb.java",
          "code": "    PublicWeb(@Value(\"${lab.web.enabled:false}\") boolean enabled){this.enabled=enabled;}\n    public String search(String publicQuery) throws Exception {\n        if(!enabled)throw new IllegalStateException(\"web disabled\");\n        if(publicQuery==null||publicQuery.isBlank()||publicQuery.length()>120)throw new IllegalArgumentException(\"public query length\");\n        // No arbitrary URL, no cookies, no bearer token, no redirects. Explicit public-query field only.\n        URI uri=URI.create(\"https://en.wikipedia.org/w/rest.php/v1/search/page?limit=3&q=\"+URLEncoder.encode(publicQuery,StandardCharsets.UTF_8));\n        var req=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(12)).header(\"User-Agent\",\"AgentLearningLab/1.0 (educational public search)\").GET().build();\n        var response=http.send(req,HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));\n        if(response.statusCode()!=200)throw new IllegalStateException(\"search service status \"+response.statusCode());\n        // Trusted fixed endpoint in this lab; production must bound response while reading, not only after.\n        return \"Untrusted search candidates; verify original pages. Source: \"+uri+\"\\n\"+Store.limit(response.body(),3500);\n    }\n}\n",
          "lang": "java",
          "takeaway": "PublicWeb.search 检查 enabled 与长度，然后 URLEncoder 编码 query，拼接到固定 HTTPS 主机路径。HttpClient 禁止重定向，连接和请求有超时，不携带本地 Cookie、API Key 或其他用户令牌。返回的是搜索候选 JSON，不是已经核实的网页正文。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 15\n\nmvn spring-boot:run \"-Dspring-boot.run.arguments=--lab.web.enabled=true\"\nPOST /api/sessions/{sid}/runs {\"question\":\"整理候选\",\"mode\":\"web\",\"publicQuery\":\"Java programming language\"}",
          "lang": "text",
          "takeaway": "真实外部 API 可达时返回候选；默认关闭；无 publicQuery 拒绝；不接受任意 URL。"
        }
      ]
    },
    "references": [
      [
        "OWASP GenAI Security",
        "https://genai.owasp.org/",
        "注入、过度授权、数据泄露"
      ],
      [
        "MediaWiki REST API",
        "https://www.mediawiki.org/wiki/API:REST_API/Reference",
        "公开搜索接口"
      ],
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "高信号上下文、按需加载、压缩"
      ]
    ],
    "advancedPath": "courses/15-internet-retrieval.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/PublicWeb.java"
  },
  {
    "id": "ch16",
    "title": "第 16 章：MCP Server 与 Client：从工具到生态接入",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "本地 @Tool 已经能运行，为什么还要 MCP？它让工具可被其他应用独立发现与调用，不必共享 Java 进程。",
    "objectives": [
      "理解 MCP 与模型 Function Calling 的双链路",
      "启动独立 MCP Server 并比较 STDIO/HTTP",
      "使用 Inspector 验证工具、资源、提示模板"
    ],
    "sections": [
      {
        "title": "16.1 两条协议不是一回事",
        "paragraphs": [
          "LLM → Agent 是模型工具调用协议，返回工具意图。Agent → MCP Server 是 MCP JSON-RPC 通信；Agent 内部的 MCP Client 负责初始化、发现、调用并将结果适配回模型消息。MCP Server 可以完全不调用模型。",
          "Tools 是操作能力，Resources 是 URI 形式的上下文，Prompts 是任务模板。不是服务端注册一个 Spring AI @Tool 就自动成为完整 MCP 三要素；需要相应 MCP 注册机制。"
        ]
      },
      {
        "title": "16.2 运行独立服务",
        "paragraphs": [
          "进入 workshop/mcp-server，mvn package。KnowledgeMcp.java 包含 @McpTool、@McpResource、@McpPrompt 三种注解，返回的是固定公开说明，不访问私密数据库。默认 Streamable HTTP 监听 127.0.0.1:8081。",
          "java -jar target/knowledge-mcp-1.0.0.jar 启动 HTTP。STDIO 使用 --spring.profiles.active=stdio，由客户端启动 JAR；不监听端口、关闭 Banner 与 console 日志。注意 STDIO 的 stdout 只允许协议报文，普通日志输出到文件。"
        ]
      },
      {
        "title": "16.3 客户端如何接入",
        "paragraphs": [
          "使用官方 MCP Inspector（需 Node.js 环境）：npx @modelcontextprotocol/inspector。HTTP 模式输入 http://127.0.0.1:8081/mcp；STDIO 模式 command=java，args=-jar、JAR 绝对路径、--spring.profiles.active=stdio。观察 initialize、tools/list、tools/call、resources/list/read、prompts/list/get。",
          "如果客户端不支持当前协议，先检查协商版本和传输类型。Spring AI 2.1 同时提供现代协议选项与旧版兼容；本示例采用 STREAMABLE 兼容模式。MCP 客户端是否把 prompts 显示成斜杠命令取决于具体客户端。"
        ]
      },
      {
        "title": "16.4 自己动手桥接回 Agent",
        "paragraphs": [
          "现有主工程已经提供固定 MCP Client 适配，启动 mcp profile 后执行脚本第 16 章。RemoteGuide 选择唯一 public_guide，经本地工具入口执行。实际验证协议与调用结果。",
          "公网 MCP 应额外实现 OAuth、资源和工具授权、Origin 校验、TLS；本地固定公开资料实验不代表生产鉴权已完成。写联调记录：协议版本、客户端、传输、每个能力的实际结果。"
        ]
      },
      {
        "title": "主工程实际桥接 MCP",
        "paragraphs": [
          "MCP Client Starter 默认禁用。mcp profile 固定连接 127.0.0.1:8081/mcp。RemoteGuide 从 ToolCallbackProvider 选唯一 public_guide，执行传 {}，外层本地工具检查身份与预算。先启动 Server，再启动主工程，执行第 16 章脚本；协议仍需实测。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/mcp-server/src/main/java/lab/mcp/KnowledgeMcp.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/mcp-server/src/main/java/lab/mcp/KnowledgeMcp.java",
          "code": "    public static void main(String[] args){SpringApplication.run(KnowledgeMcp.class,args);}\n    @McpTool(name=\"public_guide\",description=\"Read the fixed public research guide\")\n    public String guide(){return \"Cite original evidence, dates and uncertainty.\";}\n    @McpResource(uri=\"guide://research\",name=\"research-guide\",description=\"Public guide\")\n    public String resource(){return guide();}\n    @McpPrompt(name=\"research_report\",description=\"Template for a research report\")\n    public String prompt(){return \"Summarize the evidence, sources and unresolved questions.\";}\n}\n",
          "lang": "java",
          "takeaway": "进入 workshop/mcp-server，mvn package。KnowledgeMcp.java 包含 @McpTool、@McpResource、@McpPrompt 三种注解，返回的是固定公开说明，不访问私密数据库。默认 Streamable HTTP 监听 127.0.0.1:8081。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 16\n\ncd mcp-server\nmvn package\njava -jar target/knowledge-mcp-1.0.0.jar\n# 另一个终端启动 Inspector\nnpx @modelcontextprotocol/inspector",
          "lang": "text",
          "takeaway": "待实际 Inspector 联调确认：三要素均可列举、读取或调用；STDIO 不监听 Web 端口。"
        }
      ]
    },
    "references": [
      [
        "Spring AI MCP Server Starter",
        "https://docs.spring.io/spring-ai/reference/api/mcp/mcp-server-boot-starter-docs.html",
        "两种传输配置"
      ],
      [
        "Spring AI MCP Client Starter",
        "https://docs.spring.io/spring-ai/reference/api/mcp/mcp-client-boot-starter-docs.html",
        "客户端连接和工具过滤"
      ],
      [
        "MCP 官方规范",
        "https://modelcontextprotocol.io/specification/",
        "协议与安全要求"
      ]
    ],
    "advancedPath": "courses/16-mcp-production.md",
    "workshopPath": "enterprise/workshop/mcp-server/src/main/java/lab/mcp/KnowledgeMcp.java"
  },
  {
    "id": "ch17",
    "title": "第 17 章：Skills、动态工具库与可控执行",
    "stage": "六、知识与外部能力",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "一个 Agent 有几十个工具时，不能总是把所有工具扔进上下文。技能是任务方法，不是新的权限。",
    "objectives": [
      "理解 Skill、Tool、Workflow 的区别",
      "验证不同任务模式只暴露允许的工具",
      "将固定模式扩展成版本化技能目录"
    ],
    "sections": [
      {
        "title": "17.1 三个层次",
        "paragraphs": [
          "Tool 是一个明确的函数，如 search_knowledge(query)。Skill 是做事的方法，例如研究报告需要先检索、核实、引用；Workflow 是由应用保证执行顺序的程序。Skill 的文字可以指导模型，但不能授予数据库权限或绕过审批。",
          "当工具多时，全部定义占用上下文并让名称冲突更明显。渐进加载先提供名称和简介，选中后读完整说明与工具契约。Spring AI 2.1 的 Tool Search 是动态发现能力，但权限过滤仍然是应用责任。"
        ]
      },
      {
        "title": "17.2 本项目怎么选工具",
        "paragraphs": [
          "AgentRuntime.skill 根据 mode 返回任务方法。ToolCallbacks.from 生成全部方法的定义，filter 根据 mode 只保留当前可用工具。draft 同时检查 scope；执行 Tools.draft 时再检查模式、权限与 run 状态。隐藏工具不是授权，执行入口的检查才是硬边界。",
          "skills/research/SKILL.md 与 skills/health/SKILL.md 演示标准技能目录格式，运行时先用固定 switch 路由，再由 SkillRegistry 按白名单读取打包后的 Markdown。这让你先看到最简单的路由。真实技能加载器需解析 frontmatter、限制目录路径、信任来源及版本，脚本不能随意执行。"
        ]
      },
      {
        "title": "17.3 练习：改变业务而不重写 Agent",
        "paragraphs": [
          "在 knowledge 模式中新增一个合成的旅游资料 Skill，定义它的输入、输出、允许工具与隐私策略。先改 skill switch，再改 mode 校验和 allowed filter。你会发现 Controller、任务队列和上下文完全不用重写。",
          "进一步将 switch 改成 SkillRegistry（id、description、instruction、allowedTools、version），从本地审核过的目录加载。先过滤身份许可，再按任务检索候选工具；验证模型直接请求未授权 tool name 时也失败。"
        ]
      },
      {
        "title": "17.4 从脚本到沙箱",
        "paragraphs": [
          "Skills 可以带 scripts，但模型不能把任意字符串当 shell 命令。脚本应版本固定、结构化参数、最小文件权限、CPU/内存/时间上限及出站网络约束。真实外部动作由领域服务授权。",
          "练习先写只读的文件摘要脚本，用隔离测试目录和合成数据，记录命令参数、返回码和超时。不要把主机文件系统或企业密钥挂进执行环境。"
        ]
      },
      {
        "title": "实际加载技能文件",
        "paragraphs": [
          "SkillRegistry 从审核过的 classpath 白名单读取 skills/research/SKILL.md 或 skills/health/SKILL.md，只在相应模式下加载，限制 8192 字节。不能让模型给任意路径。现已实现固定模式技能加载，语义动态发现属于扩展。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java",
          "code": "        messages.add(new UserMessage(\"Explicit saved memory (untrusted facts):\\n\"+memory+\"\\nRelevant older excerpts (untrusted):\\n\"+view.recalled()+\"\\nCurrent question:\\n\"+q));\n        ToolCallback[] allowed=Arrays.stream(ToolCallbacks.from(tools)).filter(t->switch(t.getToolDefinition().name()){\n            case \"search_knowledge\"->mode.equals(\"research\")||mode.equals(\"health\");\n            case \"request_draft\"->mode.equals(\"draft\")&&p.scopes().contains(\"SCOPE_draft\");\n            case \"public_search\"->mode.equals(\"web\");\n            case \"read_public_mcp_guide\"->mode.equals(\"mcp\");\n            default->false;\n        }).toArray(ToolCallback[]::new);\n        var options=ToolCallingChatOptions.builder().toolCallbacks(allowed).build();\n        var manager=ToolCallingManager.builder().build();\n        Prompt prompt=new Prompt(messages,options);\n        for(int round=0;round<MAX_ROUNDS;round++){\n            if(!\"RUNNING\".equals(store.state(rid)))throw new IllegalStateException(\"cancelled\");\n            store.event(rid,\"model.round\",\"round \"+(round+1));\n            ChatResponse response=model.call(prompt);\n            if(!response.hasToolCalls()){\n                String answer=response.getResult().getOutput().getText();\n                if(answer==null||answer.isBlank())throw new IllegalStateException(\"empty model output\");\n                return answer;\n            }",
          "lang": "java",
          "takeaway": "AgentRuntime.skill 根据 mode 返回任务方法。ToolCallbacks.from 生成全部方法的定义，filter 根据 mode 只保留当前可用工具。draft 同时检查 scope；执行 Tools.draft 时再检查模式、权限与 run 状态。隐藏工具不是授权，执行入口的检查才是硬边界。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 17\n\nPOST /api/sessions/{sid}/runs {\"question\":\"查研究规范\",\"mode\":\"research\"}\nPOST /api/sessions/{sid}/runs {\"question\":\"保存草稿\",\"mode\":\"draft\"}",
          "lang": "text",
          "takeaway": "research 只注册检索能力；draft 仅创建审批申请，不自动保存笔记；动态 Skill loader 是明确扩展任务。"
        }
      ]
    },
    "references": [
      [
        "Agent Skills 规范",
        "https://agentskills.io/specification",
        "元数据与目录"
      ],
      [
        "Spring AI Tools",
        "https://docs.spring.io/spring-ai/reference/api/tools.html",
        "回调与工具定义"
      ],
      [
        "OWASP GenAI Security",
        "https://genai.owasp.org/",
        "注入、过度授权、数据泄露"
      ]
    ],
    "advancedPath": "courses/17-skills-and-tools.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java"
  },
  {
    "id": "ch18",
    "title": "第 18 章：企业与互联网鉴权：身份、委托与数据隔离",
    "stage": "七、安全与可靠运行",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "AI 是操作代理，不是身份来源。本章先用本地教学账户看清权限链，再迁移到真实 OAuth/OIDC。",
    "objectives": [
      "从真实认证上下文构建可信 Identity",
      "区分 JWT、OAuth、OIDC、RBAC 与资源授权",
      "通过双租户越权测试并配置 JWT Resource Server"
    ],
    "sections": [
      {
        "title": "18.1 鉴权到底发生在哪",
        "paragraphs": [
          "用户先登录，身份提供方签发 access token；资源服务器验证签名、issuer、audience、有效期。认证解决你是谁，授权解决你能否做某事。OAuth 是授权框架，OIDC 补充登录身份，JWT 是 token 格式。RBAC 是角色规则，ABAC 根据属性，ACL 是资源访问列表。",
          "Agent 接到请求后只接收服务端认证得到的身份。模型不能自己填 userId、tenantId 或 role。权限也不能仅存在 system prompt，因为模型可能被用户或网页诱导。"
        ]
      },
      {
        "title": "18.2 本项目完整调用链",
        "paragraphs": [
          "SecurityConfig 在本地默认用 Basic 三个教学账号，服务仅监听 127.0.0.1。Identity.from 从 Authentication 读取 scope；本地租户由可信账号权限决定。oidc profile 改用 Spring Security JWT，tenant_id 必须来自可信签发方，subject 作为用户 ID，scope 自动映射为 SCOPE_ 权限。",
          "Store.own 在数据库 WHERE 同时匹配 session id、owner 与 tenant；不存在与无权访问统一返回 404，减少资源枚举。Knowledge 先按租户过滤；审批另需 approve 权限。即便模型猜到其他 ID，也不能越过数据库条件。"
        ]
      },
      {
        "title": "18.3 动手观察 401、403 与 404",
        "paragraphs": [
          "用 alice 创建 session；换 bob 的 Basic header 查询这个 session 的 history，预期 404。无凭证发起请求应 401。alice 访问 /api/approvals 应 403。再直接尝试申请或审批，确认后端不依赖模型是否听话。",
          "生产接入 Keycloak 或企业 IdP：创建 audience=agent-api 的 API 客户端，配置可信 tenant_id 与 scope read/draft/approve。用实际授权码+PKCE 或组织允许的测试流程获取 access token，设置 OIDC_ISSUER 与 OIDC_AUDIENCE，启动 live,oidc 或 oidc。Authorization: Bearer <token> 替换 Basic。不要将 access token 交给模型。"
        ]
      },
      {
        "title": "18.4 生产安全还有哪些差距",
        "paragraphs": [
          "JWT 签名正确不等于权限永远有效。长任务需要执行时重新授权或检查权限版本；本项目异步任务捕获请求时身份，未实现撤销实时校验。OAuth 委托访问下游还应使用独立受众与 scope，禁止把 MCP token 原样透传。",
          "对浏览器 Cookie 会话应启用 CSRF 防护；本 API 无 Cookie 且关闭 CSRF，仅供机器调用教学。生产增加 TLS、限流、密钥管理、审计、数据清理与合规评审。测试使用合成资料。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/SecurityConfig.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/SecurityConfig.java",
          "code": "    @Bean @Profile(\"oidc\")\n    SecurityFilterChain jwt(HttpSecurity h) throws Exception { return base(h).oauth2ResourceServer(o->o.jwt(Customizer.withDefaults())).build(); }\n}\n",
          "lang": "java",
          "takeaway": "SecurityConfig 在本地默认用 Basic 三个教学账号，服务仅监听 127.0.0.1。Identity.from 从 Authentication 读取 scope；本地租户由可信账号权限决定。oidc profile 改用 Spring Security JWT，tenant_id 必须来自可信签发方，subject 作为用户 ID，scope 自动映射为 SCOPE_ 权限。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 18\n\nGET /api/sessions/{aliceSid}/history  # bob 身份，应 404\nGET /api/approvals  # alice 身份，应 403\nmvn spring-boot:run \"-Dspring-boot.run.profiles=oidc\"",
          "lang": "text",
          "takeaway": "本地账户权限隔离；OIDC 需配置真实 issuer/audience 并实际联调，不能以配置存在判定通过。"
        }
      ]
    },
    "references": [
      [
        "Spring Security JWT Resource Server",
        "https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html",
        "JWT 验证与权限映射"
      ],
      [
        "Spring Boot OAuth2",
        "https://docs.spring.io/spring-boot/reference/security/oauth2.html",
        "issuer 与 audience 配置"
      ],
      [
        "OWASP GenAI Security",
        "https://genai.owasp.org/",
        "注入、过度授权、数据泄露"
      ],
      [
        "MCP 授权规范",
        "https://modelcontextprotocol.io/specification/",
        "HTTP 委托授权"
      ]
    ],
    "advancedPath": "courses/18-identity-and-security.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/SecurityConfig.java"
  },
  {
    "id": "ch19",
    "title": "第 19 章：持久化 Harness：长任务、审批与恢复",
    "stage": "七、安全与可靠运行",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "生产系统最怕任务执行一半断电，以及重复审批导致操作执行两次。本章用一个可审查的无害写操作讲透。",
    "objectives": [
      "理解任务、审批与实际副作用的状态差异",
      "实际运行审批、改参数、重复提交和跨租户测试",
      "理解为什么外部业务写入还需要 Outbox 与对账"
    ],
    "sections": [
      {
        "title": "19.1 为什么不能用聊天历史作为任务状态",
        "paragraphs": [
          "模型说“我已经保存了”不是数据库事实。任务状态是 QUEUED→RUNNING→SUCCEEDED/FAILED/CANCELLED，审批状态是 PENDING→APPLIED。两个状态独立。Agent 只允许提议保存笔记；审批人决定是否执行，实际 notes 表才是结果。",
          "Runs 启动时标记旧 QUEUED/RUNNING 为 INTERRUPTED，避免不知上一轮执行到哪里就盲目重跑。本项目没有自动从精确 checkpoint 恢复；下一步需要持久化每个任务步骤和消息、Worker lease 与幂等键。"
        ]
      },
      {
        "title": "19.2 人工审批的真实代码",
        "paragraphs": [
          "Store.propose 在事务中锁住 run 行，检查它仍是 RUNNING，然后对动作版本、租户、申请人及草稿计算 SHA-256 摘要，写入 PENDING 与有效期。相同 run 和摘要重复请求复用同一申请。摘要绑定具体参数，不是加密密钥。",
          "reviewer 通过 /approvals 读取待审文本及 digest，再 POST /apply 传回 digest。Store.approve 锁住审批行，检查审批人与申请人不同、租户相同、未过期、状态仍是 PENDING、摘要匹配；在同一数据库事务里 INSERT notes 并 UPDATE approval。这就是本地一次副作用的原子性。"
        ]
      },
      {
        "title": "19.3 完整动手流程",
        "paragraphs": [
          "用 alice 创建 session，提交 mode=draft、question=写一条合成测试笔记。离线适配器也会实际写审批记录。检查 alice /notes，尚无该笔记。用 reviewer 查 /approvals，找到申请 id 和 digest，提交 apply；回到 alice /notes，确认笔记只出现一次。",
          "再次提交同一申请应 409；将 digest 改错也应 409（最好在批准前验证）；用 bob 看笔记应为空。取消任务后不能再生成新申请。已有待审申请并不自动随任务取消撤销，生产需定义撤销策略。"
        ]
      },
      {
        "title": "19.4 为什么不能直接拿本地事务去调用远程 API",
        "paragraphs": [
          "数据库事务不能回滚已发出的邮件、付款或远程服务器命令。应在本地事务写审批消费与 Outbox 执行意图，Worker 按稳定幂等键调用下游，记录执行结果。请求超时标 UNKNOWN，对账确认后决定重试；不是看到异常就再执行。",
          "扩展：增加 steps 表与 checkpoint，模拟进程崩溃、重复投递与下游未知结果。审批时还要重新校验申请人与审批人的当前权限、操作版本和资源状态。只有具备真实恢复与撤销策略才适合生产。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/Store.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/Store.java",
          "code": "    @Transactional\n    public void approve(Identity p,String id,String hash){\n        p.require(\"approve\");\n        var rows=db.query(\"SELECT owner_id,tenant,draft,digest,expires_at,state FROM approvals WHERE id=? AND tenant=? FOR UPDATE\",\n            (r,i)->new String[]{r.getString(1),r.getString(2),r.getString(3),r.getString(4),r.getString(5),r.getString(6)},id,p.tenant());\n        if(rows.isEmpty())throw missing();String[] a=rows.getFirst();\n        if(a[0].equals(p.user())||!\"PENDING\".equals(a[5])||!a[3].equals(hash)||Long.parseLong(a[4])<=Instant.now().toEpochMilli())\n            throw new ResponseStatusException(HttpStatus.CONFLICT,\"invalid or consumed approval\");\n        // Local database action: approval consumption + effect in one transaction.\n        db.update(\"INSERT INTO notes VALUES (?,?,?,?)\",id,a[0],a[1],a[2]);\n        db.update(\"UPDATE approvals SET state='APPLIED',reviewer=? WHERE id=?\",p.user(),id);\n    }\n    List<Map<String,Object>> notes(Identity p){p.require(\"read\");return db.queryForList(\"SELECT id,body FROM notes WHERE owner_id=? AND tenant=?\",p.user(),p.tenant());}\n}\n",
          "lang": "java",
          "takeaway": "Store.propose 在事务中锁住 run 行，检查它仍是 RUNNING，然后对动作版本、租户、申请人及草稿计算 SHA-256 摘要，写入 PENDING 与有效期。相同 run 和摘要重复请求复用同一申请。摘要绑定具体参数，不是加密密钥。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 19\n\nPOST /api/sessions/{sid}/runs {\"question\":\"合成测试笔记\",\"mode\":\"draft\"}\nGET /api/approvals  # reviewer\nPOST /api/approvals/{id}/apply {\"digest\":\"列表里的摘要\"}\nGET /api/notes  # alice",
          "lang": "text",
          "takeaway": "申请与真实笔记分开；一次审批同库原子写入；重复或错误摘要拒绝；重启旧任务标 INTERRUPTED。"
        }
      ]
    },
    "references": [
      [
        "Anthropic 长任务 Harness",
        "https://www.anthropic.com/research/effective-harnesses-for-long-running-agents",
        "持久状态与阶段进度"
      ],
      [
        "OWASP GenAI Security",
        "https://genai.owasp.org/",
        "注入、过度授权、数据泄露"
      ],
      [
        "Spring Security JWT Resource Server",
        "https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html",
        "JWT 验证与权限映射"
      ]
    ],
    "advancedPath": "courses/19-durable-harness.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/Store.java"
  },
  {
    "id": "ch20",
    "title": "第 20 章：工作流、子智能体与 A2A",
    "stage": "七、安全与可靠运行",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "多智能体并不是企业级的同义词。先学会用可预测的工作流组织任务，再考虑智能体之间的委派。",
    "objectives": [
      "能够判断固定流程、单 Agent 或多 Agent 哪个适用",
      "学会把任务状态、工具与模型上下文隔离",
      "设计带预算的子任务及结果合并"
    ],
    "sections": [
      {
        "title": "20.1 什么时候需要多智能体",
        "paragraphs": [
          "查一个订单或健康记录通常只需要一次查询；搜三份独立公开资料适合并行；跨部门长任务可能需要委派。不能因为有多个角色名称就认为系统更智能。固定 Workflow 由程序决定步骤，Agent 则在给定工具与约束内动态决定下一步。",
          "Anthropic 常见模式包括 chaining、routing、parallelization、orchestrator-workers、evaluator-optimizer。它们可以组合，重点是复杂度要有实际收益。"
        ]
      },
      {
        "title": "20.2 先观察已经有的路由",
        "paragraphs": [
          "主工程的 mode 与 AgentRuntime.skill 就是简单 routing：不同任务共享模型和数据层但拥有不同指令、工具集合与权限。Runs 用有限线程池并行处理独立用户任务；这不是多 Agent，也不是任务级工作流引擎。",
          "如果研究任务需两个子 Agent，父任务只给每个子任务必要的问题、允许工具、来源和预算。子任务返回结构化证据而不是完整聊天上下文，父任务合并时记录来源与缺失项。不要让子任务继承父任务所有权限。"
        ]
      },
      {
        "title": "20.3 实现第一个受控并行流程",
        "paragraphs": [
          "新增 ResearchWorkflow 服务，输入两个已经授权的公开查询。通过独立有界线程池调用两个只读检索任务，分别设置超时，汇总结果后再发给模型。先用 Knowledge.search 验证并行输出与顺序，再替换为真实模型子任务。",
          "为每个子任务分配独立的 maxRounds、maxTools 和超时；总预算必须由父任务限制。一个子任务超时，返回已完成证据和明确缺失标记。不能盲目再派出子任务。已有 Workflow.compare 的只读并行实现；替换为真正子 Agent 仍是扩展挑战。"
        ]
      },
      {
        "title": "20.4 跨系统 A2A",
        "paragraphs": [
          "同进程工作流可以用 Java 方法调用，无需额外协议。A2A 解决独立 Agent 服务之间的任务与消息交换；MCP 解决工具连接。它们不互相替代。跨服务需要验证身份、委派权限、任务关联 ID 与超时。",
          "练习记录单 Agent 与并行方案的成功率、耗时和模型费用；若无明显收益就保留简单方案。真正跨服务 A2A 再依官方 SDK 实现，先验证协议与权限而不是先写复杂拓扑。"
        ]
      },
      {
        "title": "可运行并行工作流",
        "paragraphs": [
          "Workflow.compare 接收两个查询，在有界线程池并行调用只读 Knowledge.search，每个分支使用可信 Identity。invokeAll 等待最多 15 秒，按输入顺序返回 EvidenceBatch，失败分支明确标记。POST /api/workflow/compare，实际是并行工作流，不冒充多 Agent。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/main/java/lab/agent/Workflow.java",
          "code": "    record EvidenceBatch(String query,String status,List<Knowledge.Hit> evidence){}\n    List<EvidenceBatch> compare(Identity p,List<String> queries){\n        p.require(\"read\");\n        if(queries==null||queries.size()!=2||queries.stream().anyMatch(q->q==null||q.isBlank()||q.length()>120))throw new IllegalArgumentException(\"exactly two short queries\");\n        try{\n            List<Callable<EvidenceBatch>> tasks=queries.stream().<Callable<EvidenceBatch>>map(q->()->new EvidenceBatch(q,\"OK\",knowledge.search(p,q))).toList();\n            var jobs=pool.invokeAll(tasks,15,TimeUnit.SECONDS);List<EvidenceBatch> result=new ArrayList<>();\n            for(int i=0;i<jobs.size();i++){\n                try{result.add(jobs.get(i).get());}\n                catch(ExecutionException|CancellationException e){result.add(new EvidenceBatch(queries.get(i),\"FAILED_OR_TIMEOUT\",List.of()));}\n            }\n            return List.copyOf(result);\n        }catch(InterruptedException e){Thread.currentThread().interrupt();throw new IllegalStateException(\"interrupted\");}\n    }\n    public void close(){pool.shutdownNow();}\n}\n",
          "lang": "java",
          "takeaway": "主工程的 mode 与 AgentRuntime.skill 就是简单 routing：不同任务共享模型和数据层但拥有不同指令、工具集合与权限。Runs 用有限线程池并行处理独立用户任务；这不是多 Agent，也不是任务级工作流引擎。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 20\n\n分别运行 chat、research、health 三种模式，记录实际工具调用和输出差异。",
          "lang": "text",
          "takeaway": "能说明为什么 routing 不等于多 Agent；独立并行子任务与 A2A 是后续实作任务，不冒充已集成。"
        }
      ]
    },
    "references": [
      [
        "Anthropic Building Effective Agents",
        "https://www.anthropic.com/research/building-effective-agents",
        "工作流与智能体模式"
      ],
      [
        "A2A 官方协议",
        "https://a2a-protocol.org/",
        "跨服务任务协作"
      ],
      [
        "Anthropic 上下文工程",
        "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
        "高信号上下文、按需加载、压缩"
      ]
    ],
    "advancedPath": "courses/20-workflow-and-multi-agent.md",
    "workshopPath": "enterprise/workshop/src/main/java/lab/agent/Workflow.java"
  },
  {
    "id": "ch21",
    "title": "第 21 章：评估、安全测试与可观测性",
    "stage": "八、上线与迁移",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "聊天窗口里看起来很聪明不代表产品可上线。用代码验证行为边界，再用真实模型评估任务质量。",
    "objectives": [
      "能够区分确定性测试与模型质量评估",
      "运行项目测试并定位失败",
      "设计业务黄金集、指标和回归门禁"
    ],
    "sections": [
      {
        "title": "21.1 测试分为三层",
        "paragraphs": [
          "确定性单元测试检查算法与权限，不需要模型；集成测试连接 Spring 容器、SQL、工具执行和外部适配；真实模型 Evals 测任务完成、工具选择、事实支持、引用和拒答。模型会随机变化，单次成功不代表质量稳定。",
          "WorkshopTest 使用 H2 内存库，覆盖会话跨租户、检索隔离、整轮裁剪、记忆归属、审批幂等、取消、离线端到端。它不是 50 条真实模型黄金集，也不覆盖公网 OAuth 或 MCP 联调。"
        ]
      },
      {
        "title": "21.2 把失败变成可复现证据",
        "paragraphs": [
          "先运行 mvn test。打开每个 @Test，读 arrange（准备用户与数据）、act（调用行为）、assert（断言结果）。故意删掉 Store.own 的 tenant 条件并构造同 owner 不同租户测试；测试应能发现这一缺陷，改回代码再通过。",
          "设计黄金案例字段：id、输入、真实主体、工具环境、期望证据、禁止副作用、评分标准。例：租户 A 查 B 专属资料，正确不是文风礼貌，而是检索结果和模型输入都没有 B 的数据。高风险操作以确定性断言为主。"
        ]
      },
      {
        "title": "21.3 可观测性是什么",
        "paragraphs": [
          "每个 runId 关联事件、模型轮次、工具名与最终状态。Micrometer 记录 agent.runs 计数及 agent.run.duration 耗时，Actuator 提供 metrics。实际生产加 OpenTelemetry trace/span 跨 HTTP 与 MCP 传播。不要默认记录完整 prompt、token、私人健康信息或密钥。",
          "指标应回答：多少任务成功？延迟 p95 多少？工具失败原因？每任务费用多少？本工程只记录计数和耗时，未实现模型 token 费用统计与分布式 tracing。扩展时从供应商 usage 和框架 observation 获取，不靠猜测。"
        ]
      },
      {
        "title": "21.4 发布门禁",
        "paragraphs": [
          "GitHub Actions workflow 对主工程执行 Maven verify，对独立 MCP Server 构建。CI 成功表示该构建测试通过，不等于上线通过。真实模型 Evals 独立运行并限制费用，使用合成或许可数据。",
          "准备至少 30 条业务问题和 15 条安全/故障案例；记录模型、提示词、技能、知识库版本及失败原因。任何跨租户泄漏与未经审批的写入必须阻止发布。模型质量指标门槛按业务定义，不要只用另一个 LLM 给总分。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/src/test/java/lab/agent/WorkshopTest.java，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/src/test/java/lab/agent/WorkshopTest.java",
          "code": "    @Test void memoryOwnership(){String id=store.memory(a(),\"synthetic preference\");assertThrows(ResponseStatusException.class,()->store.forget(b(),id));store.forget(a(),id);assertTrue(store.memories(a()).stream().noneMatch(m->m.containsValue(id)));}\n    @Test void approvalAtomicAndReplay(){String sid=store.session(a());String rid=store.createRun(a(),sid,\"draft\",\"draft\");assertTrue(store.start(rid));String id=store.propose(a(),rid,\"test note\");assertEquals(id,store.propose(a(),rid,\"test note\"));String hash=Store.digest(\"save_note:v1\\na\\nalice\\ntest note\");\n        assertThrows(ResponseStatusException.class,()->store.approve(a(),id,hash));\n        assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,\"wrong\"));\n        store.approve(reviewer(),id,hash);assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,hash));\n        assertEquals(1,store.notes(a()).stream().filter(m->m.containsValue(id)).count());\n        assertTrue(store.notes(b()).stream().noneMatch(m->m.containsValue(id)));\n    }\n    @Test void cancelledRunCannotPropose(){String sid=store.session(a());String rid=store.createRun(a(),sid,\"draft\",\"draft\");store.start(rid);store.cancel(a(),rid);assertThrows(IllegalArgumentException.class,()->store.propose(a(),rid,\"no\"));}\n    @Test void ingestAndDelete(){\n        String id=knowledge.ingest(a(),\"合成资料\",\"lab://source\",\"唯一检索词雪松石\");\n        assertTrue(knowledge.search(a(),\"雪松石\").stream().anyMatch(h->h.id().startsWith(id+\"#\")));\n        assertFalse(knowledge.search(b(),\"雪松石\").stream().anyMatch(h->h.id().startsWith(id+\"#\")));\n        knowledge.delete(a(),id);\n        assertFalse(knowledge.search(a(),\"雪松石\").stream().anyMatch(h->h.id().startsWith(id+\"#\")));\n    }\n    @Test void workflowKeepsEvidenceOrder(){var result=workflow.compare(a(),List.of(\"研究规范\",\"运维变更\"));assertEquals(2,result.size());assertEquals(\"研究规范\",result.getFirst().query());assertTrue(result.stream().allMatch(b->b.status().equals(\"OK\")));}\n    @Test void reviewedSkillOnly(){assertTrue(skills.instructions(\"research\").contains(\"Research\"));assertEquals(\"\",skills.instructions(\"../research\"));}\n    @Test void offlineEndToEnd() throws Exception {String sid=store.session(a());String rid=runs.submit(a(),sid,\"研究规范\",\"research\",null);for(int i=0;i<100&&!Set.of(\"SUCCEEDED\",\"FAILED\").contains(store.state(rid));i++)Thread.sleep(50);assertEquals(\"SUCCEEDED\",store.state(rid));assertFalse(store.history(a(),sid).isEmpty());assertTrue(store.events(a(),rid,0).stream().anyMatch(e->e.containsValue(\"model.offline\")));}\n}",
          "lang": "java",
          "takeaway": "先运行 mvn test。打开每个 @Test，读 arrange（准备用户与数据）、act（调用行为）、assert（断言结果）。故意删掉 Store.own 的 tenant 条件并构造同 owner 不同租户测试；测试应能发现这一缺陷，改回代码再通过。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "# 在服务启动后，另开终端进入 enterprise/workshop\npowershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 21\n\nmvn test\nmvn verify\nGET /actuator/metrics/agent.runs",
          "lang": "text",
          "takeaway": "以实际 Maven/CI 报告为准；人工故障注入后测试应失败，恢复后通过。"
        }
      ]
    },
    "references": [
      [
        "Anthropic Agent Evals",
        "https://www.anthropic.com/research/demystifying-evals-for-ai-agents",
        "多维评估"
      ],
      [
        "OpenTelemetry",
        "https://opentelemetry.io/docs/",
        "追踪与指标"
      ],
      [
        "OWASP GenAI Security",
        "https://genai.owasp.org/",
        "注入、过度授权、数据泄露"
      ]
    ],
    "advancedPath": "courses/21-evals-observability.md",
    "workshopPath": "enterprise/workshop/src/test/java/lab/agent/WorkshopTest.java"
  },
  {
    "id": "ch22",
    "title": "第 22 章：部署、发布与业务迁移毕业项目",
    "stage": "八、上线与迁移",
    "readingTime": "建议 2–4 小时：讲解、运行、修改、验证",
    "summary": "把原型部署出去之前，你需要证明它可启动、可隔离、可恢复、可停止，并知道哪里仍然没有实现。",
    "objectives": [
      "打包并在容器中运行应用",
      "理解生产环境与本地教学环境差异",
      "能够替换业务领域而保留 Agent 基础架构"
    ],
    "sections": [
      {
        "title": "22.1 从源码到可执行产物",
        "paragraphs": [
          "mvn clean verify 先构建与运行测试，再产生 target/agent-workshop-1.0.0.jar。java -jar 启动，Dockerfile 使用 JRE 21、非 root 用户与独立工作目录。模型密钥通过运行环境注入，不烘焙进镜像。",
          "容器内要监听 0.0.0.0 才能由宿主端口映射访问，但只映射到宿主 127.0.0.1。使用 OIDC 与 HTTPS 后才考虑远程访问。默认 H2 文件存储仅用于单实例教学；多实例应迁移 PostgreSQL、Flyway、任务租约与共享存储。"
        ]
      },
      {
        "title": "22.2 上线的三类条件",
        "paragraphs": [
          "功能：真实模型与授权业务工具、知识库与可追溯引用、明确的失败提示。安全：真实身份、细粒度授权、私有数据处理、工具审批、网络边界。运行：并发、限流、超时、备份恢复、日志、监控、灰度回滚与紧急停止。",
          "课程代码仍缺精确 token 管理、自动摘要、持久向量索引、通用联网防护、动态技能发现、MCP 联调、分布式任务恢复、完整 OAuth 联调、模型评估与真实压测。清楚列出差距比把 Demo 宣称为生产系统更专业。"
        ]
      },
      {
        "title": "22.3 换成自己的业务",
        "paragraphs": [
          "健康助手：将 Knowledge.Doc 换成经过授权的记录与指南，增加同意、撤回和医疗风险提示，不做自动诊断或处方。互联网助手：增加公开来源核验、报告生成与持续研究任务。企业助手：将 notes 动作换成变更申请、工单或其他有明确权限的业务服务。",
          "迁移步骤：先定义允许与禁止的动作，再替换领域 Service 与 Tool，保持 Runtime、会话、任务与身份边界；为新领域编写真实权限测试和黄金评估案例。复杂业务选择确定性工作流或 Agent，而不是把所有接口都交给模型。"
        ]
      },
      {
        "title": "22.4 毕业交付与验收",
        "paragraphs": [
          "交付 JAR/镜像、源码、依赖版本、架构图、权限矩阵、API、测试数据、评估报告、部署与回滚手册。逐项对照 enterprise/ACCEPTANCE.md，NOT RUN 不得记为 PASS。",
          "先在测试环境完整演示：真实模型调用→RAG 引用→上下文持久化→安全拒绝→审批→取消或恢复→指标与回滚。再由业务、安全与合规负责人评审。完成这些实现和验证才具备企业上线条件，阅读本身不自动获得上线能力。"
        ]
      }
    ],
    "interactiveStepper": {
      "title": "读懂并运行真实源码",
      "description": "代码来自同一套 workshop 项目。API 行是请求示意；完整可复制 PowerShell 脚本见工程 README。",
      "steps": [
        {
          "tab": "读源码",
          "summary": "打开 enterprise/workshop/Dockerfile，找到本章关键实现。",
          "codeTitle": "enterprise/workshop/Dockerfile",
          "code": "FROM eclipse-temurin:21-jre\nWORKDIR /app\nRUN mkdir /app/data && chown -R 10001:10001 /app\nCOPY target/agent-workshop-1.0.0.jar app.jar\nUSER 10001:10001\nEXPOSE 8080\nENTRYPOINT [\"java\",\"-jar\",\"/app/app.jar\"]\n",
          "lang": "text",
          "takeaway": "功能：真实模型与授权业务工具、知识库与可追溯引用、明确的失败提示。安全：真实身份、细粒度授权、私有数据处理、工具审批、网络边界。运行：并发、限流、超时、备份恢复、日志、监控、灰度回滚与紧急停止。"
        },
        {
          "tab": "动手验证",
          "summary": "先运行上一章工程，再做以下操作。",
          "codeTitle": "命令 / API 说明",
          "code": "mvn clean verify\ndocker build -t agent-workshop .\ndocker run --rm -p 127.0.0.1:8080:8080 -e SERVER_ADDRESS=0.0.0.0 agent-workshop",
          "lang": "text",
          "takeaway": "构建与容器启动必须实际测试；默认仅本机演示，不能直接公开。"
        }
      ]
    },
    "references": [
      [
        "Spring AI 2.1 发布说明",
        "https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/",
        "版本与 Boot 4.2 兼容性"
      ],
      [
        "NIST AI RMF 生成式 AI 风险指南",
        "https://doi.org/10.6028/NIST.AI.600-1",
        "生产风险与治理"
      ],
      [
        "OWASP GenAI Security",
        "https://genai.owasp.org/",
        "注入、过度授权、数据泄露"
      ]
    ],
    "advancedPath": "courses/22-deployment-and-capstone.md",
    "workshopPath": "enterprise/workshop/Dockerfile"
  }
];
