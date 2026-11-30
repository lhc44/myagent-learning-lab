# 第 22 章：部署、发布与业务迁移毕业项目

> 八、上线与迁移 · 建议 2–4 小时：讲解、运行、修改、验证

把原型部署出去之前，你需要证明它可启动、可隔离、可恢复、可停止，并知道哪里仍然没有实现。

[完整 Java 工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/Dockerfile)

## 学习目标

- 打包并在容器中运行应用
- 理解生产环境与本地教学环境差异
- 能够替换业务领域而保留 Agent 基础架构

## 22.1 从源码到可执行产物

mvn clean verify 先构建与运行测试，再产生 target/agent-workshop-1.0.0.jar。java -jar 启动，Dockerfile 使用 JRE 21、非 root 用户与独立工作目录。模型密钥通过运行环境注入，不烘焙进镜像。

容器内要监听 0.0.0.0 才能由宿主端口映射访问，但只映射到宿主 127.0.0.1。使用 OIDC 与 HTTPS 后才考虑远程访问。默认 H2 文件存储仅用于单实例教学；多实例应迁移 PostgreSQL、Flyway、任务租约与共享存储。

## 22.2 上线的三类条件

功能：真实模型与授权业务工具、知识库与可追溯引用、明确的失败提示。安全：真实身份、细粒度授权、私有数据处理、工具审批、网络边界。运行：并发、限流、超时、备份恢复、日志、监控、灰度回滚与紧急停止。

课程代码仍缺精确 token 管理、自动摘要、真实文档索引、通用联网防护、动态 Skills、MCP Client、分布式任务恢复、完整 OAuth 联调、模型评估与真实压测。清楚列出差距比把 Demo 宣称为生产系统更专业。

## 22.3 换成自己的业务

健康助手：将 Knowledge.Doc 换成经过授权的记录与指南，增加同意、撤回和医疗风险提示，不做自动诊断或处方。互联网助手：增加公开来源核验、报告生成与持续研究任务。企业助手：将 notes 动作换成变更申请、工单或其他有明确权限的业务服务。

迁移步骤：先定义允许与禁止的动作，再替换领域 Service 与 Tool，保持 Runtime、会话、任务与身份边界；为新领域编写真实权限测试和黄金评估案例。复杂业务选择确定性工作流或 Agent，而不是把所有接口都交给模型。

## 22.4 毕业交付与验收

交付 JAR/镜像、源码、依赖版本、架构图、权限矩阵、API、测试数据、评估报告、部署与回滚手册。逐项对照 enterprise/ACCEPTANCE.md，NOT RUN 不得记为 PASS。

先在测试环境完整演示：真实模型调用→RAG 引用→上下文持久化→安全拒绝→审批→取消或恢复→指标与回滚。再由业务、安全与合规负责人评审。完成这些实现和验证才具备企业上线条件，阅读本身不自动获得上线能力。

## 关键源码（节选；完整文件见顶部链接）

```dockerfile
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN mkdir /app/data && chown -R 10001:10001 /app
COPY target/agent-workshop-1.0.0.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]

```

## 动手操作

API 行表示请求方式、路径和可选 JSON；实际可复制 PowerShell 示例见工程 README。

```text
mvn clean verify
docker build -t agent-workshop .
docker run --rm -p 127.0.0.1:8080:8080 -e SERVER_ADDRESS=0.0.0.0 agent-workshop
```

**预期与验收：** 构建与容器启动必须实际测试；默认仅本机演示，不能直接公开。

## 官方参考与阅读重点

- [Spring AI 2.1 发布说明](https://spring.io/blog/2026/11/20/spring-ai-2-1-0-GA-available-now/) — 版本与 Boot 4.2 兼容性
- [NIST AI RMF 生成式 AI 风险指南](https://doi.org/10.6028/NIST.AI.600-1) — 生产风险与治理
- [OWASP GenAI Security](https://genai.owasp.org/) — 注入、过度授权、数据泄露

---
[返回目录](../README.md) · [上一章](21-evals-observability.md)
