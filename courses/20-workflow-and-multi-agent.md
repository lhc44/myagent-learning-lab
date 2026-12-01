# 第 20 章：工作流、子智能体与 A2A：如何选编排方式

> 七、安全与可靠运行 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/workshop/README.md) · [完整源码](../enterprise/workshop/src/main/java/lab/agent/Workflow.java) · [实验脚本](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 能够判断固定流程、单 Agent 或多 Agent 哪个适用
- 学会把任务状态、工具与模型上下文隔离
- 设计带预算的子任务及结果合并

## 1. 不要从多 Agent 开始

用户要对比两份固定资料时，可以两个查询并行再汇总，不需要多个模型互相讨论。固定顺序 Prompt chaining、分类 Routing、独立任务 Parallelization、动态 Orchestrator-worker、有限评估改进 Evaluator-optimizer 是不同模式。只有任务需要动态规划时才使用 Agent。

## 2. 读懂真实 Workflow.compare

接收恰好两条短 query，先 p.require(read)，为每条创建 Callable，使用有界线程池与 invokeAll(...,15s)。EvidenceBatch 保存 query/status/evidence；某个失败保留 FAILED_OR_TIMEOUT，其他结果仍返回，不能把失败当成成功或没资料。Api POST /api/workflow/compare。当前是实际并行检索 Workflow，不调用多个模型。

## 3. 从固定 Workflow 扩展真正子 Agent

先抽取 Worker 接口，输入 taskId、question、受信身份引用、工具白名单、独立预算；输出 status、conclusion、evidence IDs、gaps。先用 deterministic Worker 验证契约，再实现 ModelWorker：经授权的独立 run/session 调 AgentRuntime，限制子任务工具，不复制全部用户会话。父任务合并来源并校验证据；限制递归深度、任务数量、全局费用；取消传递至子任务。子 Agent 不能扩大主体权限。新增 Delegation.java 和 POST /api/workflow/delegate：固定两个问题，每个创建独立 session 与 run，服务端锁定 research 模式，通过 Runs 执行真实 AgentRuntime（live 时才调用模型）。客户端分别轮询两个 run；失败单独报告。父级汇总、跨重启父任务状态、递归委派和 A2A 网络协议仍是扩展任务，不能把本地委派冒充完整 A2A。

## 4. A2A 与 MCP 不是竞争关系

MCP 连接工具与资料，A2A 是不同 Agent 之间任务与消息的协议。同进程子任务用方法/线程池足够，跨独立部署的 Agent 才考虑 A2A。真实集成要记录远端 task ID、本地 run ID、任务产物、认证、版本、取消和超时，不为流行而分布式。

## 5. 运行并对照四种方案

执行 workshop scripts/lesson.ps1 -Chapter 20，先得到两条 EvidenceBatch，再启动两个独立子 run 并查询结果；bob 读取子 run 返回 404。预期两条 EvidenceBatch 按输入顺序，状态 OK；临时把超时改短，用测试替身延迟验证单分支失败降级。选同样 10 个业务问题，对比确定性 RAG、单 Agent、并行 Workflow、自己扩展的多 Agent，记录成功率、引用支持率、时间、模型次数和费用。复杂方案须用实际收益证明。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
    record EvidenceBatch(String query,String status,List<Knowledge.Hit> evidence){}
    List<EvidenceBatch> compare(Identity p,List<String> queries){
        p.require("read");
        if(queries==null||queries.size()!=2||queries.stream().anyMatch(q->q==null||q.isBlank()||q.length()>120))throw new IllegalArgumentException("exactly two short queries");
        try{
            List<Callable<EvidenceBatch>> tasks=queries.stream().<Callable<EvidenceBatch>>map(q->()->new EvidenceBatch(q,"OK",knowledge.search(p,q))).toList();
            var jobs=pool.invokeAll(tasks,15,TimeUnit.SECONDS);List<EvidenceBatch> result=new ArrayList<>();
            for(int i=0;i<jobs.size();i++){
                try{result.add(jobs.get(i).get());}
                catch(ExecutionException|CancellationException e){result.add(new EvidenceBatch(queries.get(i),"FAILED_OR_TIMEOUT",List.of()));}
            }
            return List.copyOf(result);
        }catch(InterruptedException e){Thread.currentThread().interrupt();throw new IllegalStateException("interrupted");}
    }
    public void close(){pool.shutdownNow();}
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
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 20
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [Anthropic Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) — 五种编排模式
- [A2A 规范](https://a2a-protocol.org/) — 跨智能体协作
- [Context Engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 上下文隔离

---
[← 上一章](19-durable-harness.md) · [返回目录](../README.md) · [下一章 →](21-evals-observability.md)
