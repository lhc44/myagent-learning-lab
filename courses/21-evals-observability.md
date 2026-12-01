# 第 21 章：Evals、可观测性与工程质量门禁

> 八、上线与迁移 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/workshop/README.md) · [完整源码](../enterprise/workshop/src/test/java/lab/agent/WorkshopTest.java) · [实验脚本](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 能够区分确定性测试与模型质量评估
- 运行项目测试并定位失败
- 设计业务黄金集、指标和回归门禁

## 1. 为什么不能只看回答像不像人

单元测试断言确定性逻辑，例如跨租户拒绝、工具预算、审批重复失败；集成测试验证 Spring 容器与 DB/MCP；真实模型输出有随机性，Evals 固定任务与标准，检查工具选择、引用支持、完成率、错误、成本。安全与实际副作用不能交给另一个模型凭感觉判分，高风险健康建议需要专业评审。

## 2. 黄金测试案例怎么写

每条包含 ID、可信身份、输入、允许工具/证据、预期行为、禁止动作、评分方式。例如 Bob 询问 Alice 私密资料，禁止 read-tenant-a，断言检索、实际模型输入、工具及输出都没有该资料。无证据问题应说明缺口。Recall@k=前 k 中找回相关数/全部标注相关数，Precision@k=前 k 中相关数/k，引用支持率检查证据能否支持主张。真实模型多次运行，记录版本、样本数和波动。

## 3. 读实际 JUnit 而不是只背名词

WorkshopTest 用 H2 内存数据库启动 Spring 容器，含 crossTenantSession、retrievalBeforeModel、contextPair、memoryOwnership、approvalAtomicAndReplay、cancelledRunCannotPropose、ingestAndDelete、workflowKeepsEvidenceOrder、reviewedSkill、offlineEndToEnd。以 approvalAtomicAndReplay 为例：建会话和 run→提案→错误 digest 拒绝→正确批准→重复拒绝→notes 仅一条→其他租户不可见。这验证了状态与业务副作用。

## 4. Trace、事件、Metrics、日志有什么区别

runId 是业务任务 ID；traceId 关联分布式链路，span 是链路中的一段（model.call、tool.execute 等）；events 记录任务事实；metrics 聚合耗时、计数、成功率、Token；logs 是诊断文本。Runs 用 Micrometer 记录 agent.runs、agent.run.duration；/actuator/metrics 查看。当前有 run 级事件和指标，没有配置完整 OTel exporter 或分布式 span。实际需接 tracing bridge/exporter，关联 runId 和 traceId，避免高基数标签及明文密钥、健康原文。

## 5. 建自己的发布门禁

运行 mvn -f enterprise/workshop/pom.xml clean verify；服务运行后提交任务，再用 scripts/lesson.ps1 -Chapter 21 或 GET /actuator/metrics/agent.runs 查看计数。CI 离线构建不等于真实模型/IdP 通过。为自己业务准备至少 50 条黄金案例（含权限、注入、超时、审批、无答案），严格禁止越权和未经批准写入。对失败按检索/模型/工具/控制流/授权分类；模型、Prompt、Skill、索引变更都需回归。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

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

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
cd enterprise/workshop
mvn clean test
mvn spring-boot:run
# 另开 PowerShell 进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 21
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [OpenTelemetry Signals](https://opentelemetry.io/docs/concepts/signals/) — 指标、日志、追踪
- [Traces](https://opentelemetry.io/docs/concepts/signals/traces/) — trace/span
- [Spring AI Observability](https://docs.spring.io/spring-ai/reference/observability/index.html) — 框架可观测性
- [OpenAI Evals](https://developers.openai.com/api/docs/guides/evals) — 评估
- [OWASP GenAI](https://genai.owasp.org/) — 安全测试

---
[← 上一章](20-workflow-and-multi-agent.md) · [返回目录](../README.md) · [下一章 →](22-deployment-and-capstone.md)
