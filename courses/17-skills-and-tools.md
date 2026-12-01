# 第 17 章：Skills、工具发现与可控执行

> 六、知识与外部能力 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/17/main/lab/build/SkillRegistry.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1)

## 学习目标

- 理解 Skill、Tool、Workflow 的区别
- 验证不同任务模式只暴露允许的工具
- 将固定模式扩展成版本化技能目录

## 1. Tool、Skill、Workflow 的关系

健康助手 read_record 是工具；整理记录时间线的说明是 Skill；分享报告前必须审批是工作流/权限策略。Skill 是如何做任务的可复用方法，不能赋予本来没有的权限。Agent Skills 开放格式要求 SKILL.md 含 YAML frontmatter（name、description）和 Markdown 正文，另可带 scripts、references、assets。

## 2. 为什么不能全部加载

假设 100 个工具平均 200 Token 说明，目录就占 20,000 Token（教学假设）。通常先根据用户权限过滤目录，再根据任务加载少量描述，按需加载 Schema 与技能正文，保持上下文有限。工具少时静态路由更易测试，数量大再考虑动态全文/向量检索。

## 3. 本章实际新增哪些文件

SkillRegistry.java 用固定 APPROVED Map 选择 research/health 两个经审核 SKILL.md，读取不超过 8192 字节；不按用户路径任意访问文件。StageRuntime 把技能正文拼入应用指令，并按 mode 挂载工具：health/research 共用 search_knowledge，不同方法说明；Tools.use 再检查实际权限。本章是确定性按 mode 加载，并非自动语义检索技能。

## 4. 如何升级到动态工具发现

Spring AI Tool Search 使用 ToolIndex、ToolReference、ToolSearchToolCallingAdvisor 按需发现定义。索引前先筛选主体有权使用的工具，后续只加载已发现候选；执行时再次授权。采用 ChatClient 的自动循环和 Advisor 时，不再手写另一套 ToolCallingManager 循环。技能版本、工具 Schema、来源、风险、超时和负责人需可管理。若带脚本，用审核过的版本、隔离进程/容器、最小凭证、限制文件与网络；禁止将模型文本直接拼为 shell。

## 5. 实际扩展一个技能

启动 -Dlesson=17，用脚本分别请求 research、health，查看同一个工具因不同说明而用于不同任务。live 才能观察指令对模型行为的影响，离线只验证代码。新增 learning-assistant/SKILL.md，写清 name、description、步骤、引用和禁止项；修改 APPROVED、合法 mode 和工具白名单；StageTest.reviewedSkill 验证未审核路径不加载。比较全量与按需工具的 Token、成功率、误选率，权限不能随技能变化而扩大。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
String path=APPROVED.get(mode);
if(path==null)return "";
try(InputStream in=getClass().getClassLoader().getResourceAsStream(path)){
    if(in==null)throw new IllegalStateException("missing reviewed skill "+mode);
    byte[] bytes=in.readNBytes(8193);
    if(bytes.length>8192)throw new IllegalStateException("skill too large");
    return new String(bytes,StandardCharsets.UTF_8);
}
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=17 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=17 spring-boot:run
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 17
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [Agent Skills 规范](https://agentskills.io/specification) — 目录与元数据
- [Spring AI Tool Search](https://docs.spring.io/spring-ai/reference/api/tools/tool-search-tool.html) — 动态发现
- [Tool Search Guide](https://docs.spring.io/spring-ai/reference/guides/dynamic-tool-search.html) — Advisor 方案
- [OWASP GenAI](https://genai.owasp.org/) — 安全执行

---
[← 上一章](16-mcp-production.md) · [返回目录](../README.md) · [下一章 →](18-identity-and-security.md)
