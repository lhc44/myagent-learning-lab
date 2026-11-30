# 第 21 章：评估、安全测试与可观测性

> 八、上线与迁移 · 建议 2–4 小时：讲解、运行、修改、验证

聊天窗口里看起来很聪明不代表产品可上线。用代码验证行为边界，再用真实模型评估任务质量。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/test/java/lab/agent/WorkshopTest.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 能够区分确定性测试与模型质量评估
- 运行项目测试并定位失败
- 设计业务黄金集、指标和回归门禁

## 21.1 测试分为三层

确定性单元测试检查算法与权限，不需要模型；集成测试连接 Spring 容器、SQL、工具执行和外部适配；真实模型 Evals 测任务完成、工具选择、事实支持、引用和拒答。模型会随机变化，单次成功不代表质量稳定。

WorkshopTest 使用 H2 内存库，覆盖会话跨租户、检索隔离、整轮裁剪、记忆归属、审批幂等、取消、离线端到端。它不是 50 条真实模型黄金集，也不覆盖公网 OAuth 或 MCP 联调。

## 21.2 把失败变成可复现证据

先运行 mvn test。打开每个 @Test，读 arrange（准备用户与数据）、act（调用行为）、assert（断言结果）。故意删掉 Store.own 的 tenant 条件并构造同 owner 不同租户测试；测试应能发现这一缺陷，改回代码再通过。

设计黄金案例字段：id、输入、真实主体、工具环境、期望证据、禁止副作用、评分标准。例：租户 A 查 B 专属资料，正确不是文风礼貌，而是检索结果和模型输入都没有 B 的数据。高风险操作以确定性断言为主。

## 21.3 可观测性是什么

每个 runId 关联事件、模型轮次、工具名与最终状态。Micrometer 记录 agent.runs 计数及 agent.run.duration 耗时，Actuator 提供 metrics。实际生产加 OpenTelemetry trace/span 跨 HTTP 与 MCP 传播。不要默认记录完整 prompt、token、私人健康信息或密钥。

指标应回答：多少任务成功？延迟 p95 多少？工具失败原因？每任务费用多少？本工程只记录计数和耗时，未实现模型 token 费用统计与分布式 tracing。扩展时从供应商 usage 和框架 observation 获取，不靠猜测。

## 21.4 发布门禁

GitHub Actions workflow 对主工程执行 Maven verify，对独立 MCP Server 构建。CI 成功表示该构建测试通过，不等于上线通过。真实模型 Evals 独立运行并限制费用，使用合成或许可数据。

准备至少 30 条业务问题和 15 条安全/故障案例；记录模型、提示词、技能、知识库版本及失败原因。任何跨租户泄漏与未经审批的写入必须阻止发布。模型质量指标门槛按业务定义，不要只用另一个 LLM 给总分。

## 源码精读

```java
    @Test void memoryOwnership(){String id=store.memory(a(),"synthetic preference");assertThrows(ResponseStatusException.class,()->store.forget(b(),id));store.forget(a(),id);assertTrue(store.memories(a()).stream().noneMatch(m->m.containsValue(id)));}
    @Test void approvalAtomicAndReplay(){String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");assertTrue(store.start(rid));String id=store.propose(a(),rid,"test note");assertEquals(id,store.propose(a(),rid,"test note"));String hash=Store.digest("save_note:v1\na\nalice\ntest note");
        assertThrows(ResponseStatusException.class,()->store.approve(a(),id,hash));
        assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,"wrong"));
        store.approve(reviewer(),id,hash);assertThrows(ResponseStatusException.class,()->store.approve(reviewer(),id,hash));
        assertEquals(1,store.notes(a()).stream().filter(m->m.containsValue(id)).count());
        assertTrue(store.notes(b()).stream().noneMatch(m->m.containsValue(id)));
    }
    @Test void cancelledRunCannotPropose(){String sid=store.session(a());String rid=store.createRun(a(),sid,"draft","draft");store.start(rid);store.cancel(a(),rid);assertThrows(IllegalArgumentException.class,()->store.propose(a(),rid,"no"));}
    @Test void ingestAndDelete(){
        String id=knowledge.ingest(a(),"合成资料","lab://source","唯一检索词雪松石");
        assertTrue(knowledge.search(a(),"雪松石").stream().anyMatch(h->h.id().startsWith(id+"#")));
        assertFalse(knowledge.search(b(),"雪松石").stream().anyMatch(h->h.id().startsWith(id+"#")));
        knowledge.delete(a(),id);
        assertFalse(knowledge.search(a(),"雪松石").stream().anyMatch(h->h.id().startsWith(id+"#")));
    }
    @Test void workflowKeepsEvidenceOrder(){var result=workflow.compare(a(),List.of("研究规范","运维变更"));assertEquals(2,result.size());assertEquals("研究规范",result.getFirst().query());assertTrue(result.stream().allMatch(b->b.status().equals("OK")));}
    @Test void reviewedSkillOnly(){assertTrue(skills.instructions("research").contains("Research"));assertEquals("",skills.instructions("../research"));}
    @Test void offlineEndToEnd() throws Exception {String sid=store.session(a());String rid=runs.submit(a(),sid,"研究规范","research",null);for(int i=0;i<100&&!Set.of("SUCCEEDED","FAILED").contains(store.state(rid));i++)Thread.sleep(50);assertEquals("SUCCEEDED",store.state(rid));assertFalse(store.history(a(),sid).isEmpty());assertTrue(store.events(a(),rid,0).stream().anyMatch(e->e.containsValue("model.offline")));}
}
```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 21

mvn test
mvn verify
GET /actuator/metrics/agent.runs
```

**验收：** 以实际 Maven/CI 报告为准；人工故障注入后测试应失败，恢复后通过。

## 官方参考与阅读重点

- [Anthropic Agent Evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) — 多维评估
- [OpenTelemetry](https://opentelemetry.io/docs/) — 追踪与指标
- [OWASP GenAI Security](https://genai.owasp.org/) — 注入、过度授权、数据泄露

---
[返回目录](../README.md) · [上一章](20-workflow-and-multi-agent.md) · [下一章](22-deployment-and-capstone.md)
