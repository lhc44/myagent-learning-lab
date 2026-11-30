# 第 19 章：持久化 Harness：长任务、审批与恢复

> 七、安全与可靠运行 · 建议 2–4 小时：讲解、运行、修改、验证

生产系统最怕任务执行一半断电，以及重复审批导致操作执行两次。本章用一个可审查的无害写操作讲透。

[完整工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/Store.java) · [逐章 PowerShell 实验](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 理解任务、审批与实际副作用的状态差异
- 实际运行审批、改参数、重复提交和跨租户测试
- 理解为什么外部业务写入还需要 Outbox 与对账

## 19.1 为什么不能用聊天历史作为任务状态

模型说“我已经保存了”不是数据库事实。任务状态是 QUEUED→RUNNING→SUCCEEDED/FAILED/CANCELLED，审批状态是 PENDING→APPLIED。两个状态独立。Agent 只允许提议保存笔记；审批人决定是否执行，实际 notes 表才是结果。

Runs 启动时标记旧 QUEUED/RUNNING 为 INTERRUPTED，避免不知上一轮执行到哪里就盲目重跑。本项目没有自动从精确 checkpoint 恢复；下一步需要持久化每个任务步骤和消息、Worker lease 与幂等键。

## 19.2 人工审批的真实代码

Store.propose 在事务中锁住 run 行，检查它仍是 RUNNING，然后对动作版本、租户、申请人及草稿计算 SHA-256 摘要，写入 PENDING 与有效期。相同 run 和摘要重复请求复用同一申请。摘要绑定具体参数，不是加密密钥。

reviewer 通过 /approvals 读取待审文本及 digest，再 POST /apply 传回 digest。Store.approve 锁住审批行，检查审批人与申请人不同、租户相同、未过期、状态仍是 PENDING、摘要匹配；在同一数据库事务里 INSERT notes 并 UPDATE approval。这就是本地一次副作用的原子性。

## 19.3 完整动手流程

用 alice 创建 session，提交 mode=draft、question=写一条合成测试笔记。离线适配器也会实际写审批记录。检查 alice /notes，尚无该笔记。用 reviewer 查 /approvals，找到申请 id 和 digest，提交 apply；回到 alice /notes，确认笔记只出现一次。

再次提交同一申请应 409；将 digest 改错也应 409（最好在批准前验证）；用 bob 看笔记应为空。取消任务后不能再生成新申请。已有待审申请并不自动随任务取消撤销，生产需定义撤销策略。

## 19.4 为什么不能直接拿本地事务去调用远程 API

数据库事务不能回滚已发出的邮件、付款或远程服务器命令。应在本地事务写审批消费与 Outbox 执行意图，Worker 按稳定幂等键调用下游，记录执行结果。请求超时标 UNKNOWN，对账确认后决定重试；不是看到异常就再执行。

扩展：增加 steps 表与 checkpoint，模拟进程崩溃、重复投递与下游未知结果。审批时还要重新校验申请人与审批人的当前权限、操作版本和资源状态。只有具备真实恢复与撤销策略才适合生产。

## 源码精读

```java
    @Transactional
    public void approve(Identity p,String id,String hash){
        p.require("approve");
        var rows=db.query("SELECT owner_id,tenant,draft,digest,expires_at,state FROM approvals WHERE id=? AND tenant=? FOR UPDATE",
            (r,i)->new String[]{r.getString(1),r.getString(2),r.getString(3),r.getString(4),r.getString(5),r.getString(6)},id,p.tenant());
        if(rows.isEmpty())throw missing();String[] a=rows.getFirst();
        if(a[0].equals(p.user())||!"PENDING".equals(a[5])||!a[3].equals(hash)||Long.parseLong(a[4])<=Instant.now().toEpochMilli())
            throw new ResponseStatusException(HttpStatus.CONFLICT,"invalid or consumed approval");
        // Local database action: approval consumption + effect in one transaction.
        db.update("INSERT INTO notes VALUES (?,?,?,?)",id,a[0],a[1],a[2]);
        db.update("UPDATE approvals SET state='APPLIED',reviewer=? WHERE id=?",p.user(),id);
    }
    List<Map<String,Object>> notes(Identity p){p.require("read");return db.queryForList("SELECT id,body FROM notes WHERE owner_id=? AND tenant=?",p.user(),p.tenant());}
}

```

## 实践操作

```text
# 在服务启动后，另开终端进入 enterprise/workshop
powershell -ExecutionPolicy Bypass -File scripts/lesson.ps1 -Chapter 19

POST /api/sessions/{sid}/runs {"question":"合成测试笔记","mode":"draft"}
GET /api/approvals  # reviewer
POST /api/approvals/{id}/apply {"digest":"列表里的摘要"}
GET /api/notes  # alice
```

**验收：** 申请与真实笔记分开；一次审批同库原子写入；重复或错误摘要拒绝；重启旧任务标 INTERRUPTED。

## 官方参考与阅读重点

- [Anthropic 长任务 Harness](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) — 持久状态与阶段进度
- [OWASP GenAI Security](https://genai.owasp.org/) — 注入、过度授权、数据泄露
- [Spring Security JWT Resource Server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) — JWT 验证与权限映射

---
[返回目录](../README.md) · [上一章](18-identity-and-security.md) · [下一章](20-workflow-and-multi-agent.md)
