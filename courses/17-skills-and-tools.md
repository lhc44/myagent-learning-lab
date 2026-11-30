# 第 17 章：Skills、动态工具库与可控执行

> 六、知识与外部能力 · 建议 2–4 小时（含开发与验证）

让能力能够复用、发现、版本管理与安全升级。

## 学习目标

- Skill 与 Tool 的边界：能解释其职责与边界
- 能力注册表：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 17.1 Skill 与 Tool 的边界

Tool 是程序可调用的原子能力；Skill 是任务方法、约束、参考与可选脚本的组合；Workflow 是确定的控制逻辑。Skill 可以指导 Agent 调用多个工具，但不能扩大真实权限。目录包含 SKILL.md、scripts、references、assets；元数据先加载，正文按需读取。

## 17.2 能力注册表

定义 capabilityId、版本、Schema、用途、风险、权限、超时、执行器、来源与负责人。保存 tool call ID、参数摘要与结果引用。动态发现先过滤授权目录，候选集小再让模型选择；模型不能自行加载未经审核的任意脚本。技能版本与工具 Schema 版本独立维护。

## 17.3 执行与沙箱

脚本需要隔离进程或容器，文件系统最小权限、CPU/内存/时间限制、出站网络策略；执行身份与用户授权绑定。命令执行优先结构化参数和明确 allowlist，而非将模型生成字符串交给 shell。对输出做大小限制、脱敏与数据边界标记。

## 17.4 动手与过关

编写健康记录摘要、公开资料研究、运维故障排查三个 Skill；共享工具目录而非重复运行时。模拟 100 个工具，比较全量和按需加载的 token 与成功率。验收：未授权技能和工具不可发现也不可直接调用；旧技能版本可回滚；脚本超时可终止。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```text
skills/research/
  SKILL.md     # name、description、流程
  references/  # 来源规范
  scripts/     # 经过审核的可选代码
  assets/      # 报告模板
```

## 本章参考资料

- [Agent Skills 规范](https://agentskills.io/specification) — 技能目录格式
- [Spring AI Tool Search](https://docs.spring.io/spring-ai/reference/api/tools/tool-search-tool.html) — 工具按需发现
- [OWASP LLM 安全](https://genai.owasp.org/) — 提示词注入和过度授权

---
[← 上一章](16-mcp-production.md) · [返回目录](../README.md) · [下一章 →](18-identity-and-security.md)
