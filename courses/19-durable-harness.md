# 第 19 章：持久化 Harness：后台任务、审批、幂等与恢复

> 七、安全与可靠运行 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/workshop/README.md) · [完整源码](../enterprise/workshop/src/main/java/lab/agent/Store.java) · [实验脚本](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 理解任务、审批与实际副作用的状态差异
- 实际运行审批、改参数、重复提交和跨租户测试
- 理解为什么外部业务写入还需要 Outbox 与对账

## 1. 为什么从同步接口升级

第 18 章可以同步聊天，但关闭进程就失去内存；长任务可能多轮检索、等待人工、跨天恢复。Harness 是围绕模型的运行与控制程序，包括任务、上下文、工具、预算、安全、事件和恢复，不是模型参数。迁移到 workshop：StageApi→Api；StageRuntime→AgentRuntime；ContextState→Store+ContextBuilder；Knowledge、Identity 保持职责，数据改为 JDBC。接口从 /chat 变成 /sessions/{sid}/runs 提交任务、返回 run ID，再查 /runs/{id}。内存资料不自动迁移。

## 2. 为什么拆开数据库表

schema.sql：sessions 保存 owner/tenant；turns 存完成问答；memories 存显式记忆；runs 存问题、状态、结果；events 存 run_id 与序号；approvals 存待批准参数和摘要；notes 是无害写入结果；knowledge_docs/chunks 存资料。会话历史不是执行进度。两个 run 在同一 session 的提交顺序不一定等于完成顺序，生产用每会话队列、版本锁。

## 3. 异步状态如何变化

Runs.submit 校验并插入 QUEUED，有界线程池领取；Store.start 使用 UPDATE WHERE state=QUEUED 原子进入 RUNNING；Runtime 执行模型和工具；finish 事务保存回答和事件：无提案则 SUCCEEDED，有提案则 WAITING_APPROVAL；异常 FAILED，取消 CANCELLED。GET /events?after=seq 拉增量，/stream 有限 SSE 事件回放，不是文本 token 流。断线后按 seq 继续，不重复提交任务；取消不能撤回已开始的外部操作。

## 4. 真的写操作怎样审批

request_draft 不直接写 notes；Store.propose 校验 draft scope 和 RUNNING，行锁保护创建，计算包含操作版本、租户、owner、正文的 SHA-256 digest，相同 run+digest 复用。Digest 绑定内容而非授权证明。reviewer 必须具 approve scope、同租户、不是本人；提交 id+digest，Store.approve 检查 PENDING、有效期、摘要，行锁后同一事务插入 notes 并置 APPLIED。再次提交 409。只允许 WAITING_APPROVAL 时批准；批准事务同时置 run 为 SUCCEEDED。取消/失败会撤销 PENDING，启动恢复保留 WAITING_APPROVAL 并中断未检查点的 RUNNING。统一先锁 run 再锁 approval，避免批准和取消交叉。当前只保证同库无害写入，实时权限撤销与外部副作用仍需扩展。

## 5. 为什么不能盲目重试

外部写接口超时可能尚未执行、已执行但回复丢失、仍执行中，应进入 UNKNOWN 并通过业务幂等键或查询实际结果对账。Outbox 把执行意图与业务事务一起持久化，再由 Worker 至少一次投递；下游按稳定业务键幂等，不承诺跨系统 exactly-once。当前启动 interruptOld 将旧 QUEUED/RUNNING 标为 INTERRUPTED，防止未知写入重放，不是自动断点续跑。真正恢复需要保存步骤输入输出引用、模型轮次、工具调用 ID、预算、租约与审批状态，并重查权限。

## 6. 亲手迁移、验证、扩展

进入 enterprise/workshop，先 mvn clean test、mvn spring-boot:run；跑旧第 11、13 章脚本确认接口映射，再跑 scripts/lesson.ps1 -Chapter 19。错误摘要 409、正确审批 notes 出现、重复 409。重启后会话与记录仍可读；模拟旧 RUNNING，确认启动标 INTERRUPTED。不要把示例换为真实付款或删除。测试 cancelledApprovalCannotWrite 和 approvalSurvivesRecoveryWithoutReplay；课后扩展参数 canonical JSON、权限撤销检查，再做 Outbox、稳定幂等键和 UNKNOWN 对账测试；实际可靠恢复与外部副作用需测试环境联调。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
    @Transactional
    public void approve(Identity p,String id,String hash){
        p.require("approve");
        var ids=db.queryForList("SELECT run_id FROM approvals WHERE id=? AND tenant=?",String.class,id,p.tenant());
        if(ids.isEmpty())throw missing();
        String rid=ids.getFirst();
        // Global lock order: run first, approval second (also used by cancellation).
        String current=db.queryForObject("SELECT state FROM runs WHERE id=? FOR UPDATE",String.class,rid);
        if(!"WAITING_APPROVAL".equals(current))throw new ResponseStatusException(HttpStatus.CONFLICT,"run not waiting");
        var rows=db.query("SELECT owner_id,tenant,draft,digest,expires_at,state FROM approvals WHERE id=? AND tenant=? FOR UPDATE",
            (r,i)->new String[]{r.getString(1),r.getString(2),r.getString(3),r.getString(4),r.getString(5),r.getString(6)},id,p.tenant());
        if(rows.isEmpty())throw missing();String[] a=rows.getFirst();
        if(a[0].equals(p.user())||!"PENDING".equals(a[5])||!a[3].equals(hash)||Long.parseLong(a[4])<=Instant.now().toEpochMilli())
            throw new ResponseStatusException(HttpStatus.CONFLICT,"invalid or consumed approval");
        // Local database action: approval consumption + effect in one transaction.
        db.update("INSERT INTO notes VALUES (?,?,?,?)",id,a[0],a[1],a[2]);
        db.update("UPDATE approvals SET state='APPLIED',reviewer=? WHERE id=?",p.user(),id);
        db.update("UPDATE runs SET state='SUCCEEDED' WHERE id=?",rid);
        event(rid,"run.approved","local note committed");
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
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 19
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [Anthropic Effective Harnesses](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) — 任务状态和进度
- [Spring AI Tool Confirmation](https://docs.spring.io/spring-ai/reference/api/tools/tool-call-confirmation.html) — 框架工具确认
- [Spring 事务](https://docs.spring.io/spring-framework/reference/data-access/transaction.html) — 事务边界

---
[← 上一章](18-identity-and-security.md) · [返回目录](../README.md) · [下一章 →](20-workflow-and-multi-agent.md)
