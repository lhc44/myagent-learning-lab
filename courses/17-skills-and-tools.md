# 第 17 章：Skills、动态工具库与可控执行

> 六、知识与外部能力 · 建议 2–4 小时：讲解、运行、修改、验证

一个 Agent 有几十个工具时，不能总是把所有工具扔进上下文。技能是任务方法，不是新的权限。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/AgentRuntime.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 理解 Skill、Tool、Workflow 的区别
- 验证不同任务模式只暴露允许的工具
- 将固定模式扩展成版本化技能目录

## 17.1 三个层次

Tool 是一个明确的函数，如 search_knowledge(query)。Skill 是做事的方法，例如研究报告需要先检索、核实、引用；Workflow 是由应用保证执行顺序的程序。Skill 的文字可以指导模型，但不能授予数据库权限或绕过审批。

当工具多时，全部定义占用上下文并让名称冲突更明显。渐进加载先提供名称和简介，选中后读完整说明与工具契约。Spring AI 2.1 的 Tool Search 是动态发现能力，但权限过滤仍然是应用责任。

## 17.2 本项目怎么选工具

AgentRuntime.skill 根据 mode 返回任务方法。ToolCallbacks.from 生成全部方法的定义，filter 根据 mode 只保留当前可用工具。draft 同时检查 scope；执行 Tools.draft 时再检查模式、权限与 run 状态。隐藏工具不是授权，执行入口的检查才是硬边界。

skills/research/SKILL.md 与 skills/health/SKILL.md 演示标准技能目录格式，运行时先用固定 switch 路由，再由 SkillRegistry 按白名单读取打包后的 Markdown。这让你先看到最简单的路由。真实技能加载器需解析 frontmatter、限制目录路径、信任来源及版本，脚本不能随意执行。

## 17.3 练习：改变业务而不重写 Agent

在 knowledge 模式中新增一个合成的旅游资料 Skill，定义它的输入、输出、允许工具与隐私策略。先改 skill switch，再改 mode 校验和 allowed filter。你会发现 Controller、任务队列和上下文完全不用重写。

进一步将 switch 改成 SkillRegistry（id、description、instruction、allowedTools、version），从本地审核过的目录加载。先过滤身份许可，再按任务检索候选工具；验证模型直接请求未授权 tool name 时也失败。

## 17.4 从脚本到沙箱

Skills 可以带 scripts，但模型不能把任意字符串当 shell 命令。脚本应版本固定、结构化参数、最小文件权限、CPU/内存/时间上限及出站网络约束。真实外部动作由领域服务授权。

练习先写只读的文件摘要脚本，用隔离测试目录和合成数据，记录命令参数、返回码和超时。不要把主机文件系统或企业密钥挂进执行环境。

## 实际加载技能文件

SkillRegistry 从审核过的 classpath 白名单读取 skills/research/SKILL.md 或 skills/health/SKILL.md，只在相应模式下加载，限制 8192 字节。不能让模型给任意路径。现已实现固定模式技能加载，语义动态发现属于扩展。

## 源码精读

```java
        messages.add(new UserMessage("Explicit saved memory (untrusted facts):\n"+memory+"\nRelevant older excerpts (untrusted):\n"+view.recalled()+"\nCurrent question:\n"+q));
        ToolCallback[] allowed=Arrays.stream(ToolCallbacks.from(tools)).filter(t->switch(t.getToolDefinition().name()){
            case "search_knowledge"->mode.equals("research")||mode.equals("health");
            case "request_draft"->mode.equals("draft")&&p.scopes().contains("SCOPE_draft");
            case "public_search"->mode.equals("web");
            case "read_public_mcp_guide"->mode.equals("mcp");
            default->false;
        }).toArray(ToolCallback[]::new);
        var options=ToolCallingChatOptions.builder().toolCallbacks(allowed).build();
        var manager=ToolCallingManager.builder().build();
        Prompt prompt=new Prompt(messages,options);
        for(int round=0;round<MAX_ROUNDS;round++){
            if(!"RUNNING".equals(store.state(rid)))throw new IllegalStateException("cancelled");
            store.event(rid,"model.round","round "+(round+1));
            ChatResponse response=model.call(prompt);
            if(!response.hasToolCalls()){
                String answer=response.getResult().getOutput().getText();
                if(answer==null||answer.isBlank())throw new IllegalStateException("empty model output");
                return answer;
            }
```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 17

POST /api/sessions/{sid}/runs {"question":"查研究规范","mode":"research"}
POST /api/sessions/{sid}/runs {"question":"保存草稿","mode":"draft"}
```

**验收：** research 只注册检索能力；draft 仅创建审批申请，不自动保存笔记；动态 Skill loader 是明确扩展任务。

## 官方参考与阅读重点

- [Agent Skills 规范](https://agentskills.io/specification) — 元数据与目录
- [Spring AI Tools](https://docs.spring.io/spring-ai/reference/api/tools.html) — 回调与工具定义
- [OWASP GenAI Security](https://genai.owasp.org/) — 注入、过度授权、数据泄露

---
[返回目录](../README.md) · [上一章](16-mcp-production.md) · [下一章](18-identity-and-security.md)
