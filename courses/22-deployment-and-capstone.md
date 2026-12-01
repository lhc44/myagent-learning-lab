# 第 22 章：部署、灰度、生产验收与业务迁移

> 八、上线与迁移 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/workshop/README.md) · [完整源码](../enterprise/workshop/Dockerfile) · [实验脚本](../enterprise/workshop/scripts/lesson.ps1)

## 学习目标

- 打包并在容器中运行应用
- 理解生产环境与本地教学环境差异
- 能够替换业务领域而保留 Agent 基础架构

## 1. 把系统部署边界画出来

客户端→网关/TLS/限流→认证→Agent Runtime/Harness→会话与任务 DB、知识索引→模型供应商、授权 MCP 和搜索服务。先模块化单体，确有隔离和并发需求再拆 Worker、工具服务。开发用环回/H2/合成数据，测试接真实授权模型与隔离业务，生产用 IdP、备份、密钥管理、出站网络、数据治理；不使用教学密码。

## 2. 构建真实 JAR 与镜像

cd enterprise/workshop；mvn clean verify；java -jar target/agent-workshop-1.0.0.jar；访问 /actuator/health。设置真实 AI_KEY、AI_MODEL、AI_BASE_URL 和 live profile；认证加 oidc profile。容器 docker build -t agent-workshop:local .；停止本地进程后 docker run --rm -p 127.0.0.1:8080:8080 -e SERVER_ADDRESS=0.0.0.0 agent-workshop:local。容器内监听与宿主机绑定不是一回事。H2 容器数据默认丢失，生产用受控持久卷或 PostgreSQL。

## 3. 可运行不等于可上线

配置连接池、超时、断路、并发和队列、租户配额、费用预算。持久任务需领取租约、可恢复 checkpoint、外部写操作幂等与 UNKNOWN 对账。数据库迁移用版本化脚本，演练备份恢复；敏感数据保留、删除、模型供应商处理、MCP OAuth、审核日志均需评审。使用版本化 Prompt/模型/Skill/Schema、灰度与只读降级、紧急停止及回滚；模型切换不能重放已发生的写操作。

## 4. 如何独立设计自己的 Agent

健康助手：授权记录整理、公开指南、就医问题清单，不自动诊断或调整药物；研究助手：公开搜索、原文核查、报告引用、预算；企业助手：内网知识、业务工具、角色、审批。共同顺序：定义目标与风险→工具 Schema→最小模型循环→会话→RAG/联网→身份与权限→异步与审批→Evals→部署。复用 Runtime、上下文、安全和评估框架，换业务领域接口而非换模型就重写整个系统。

## 5. 毕业真正的标准

按 enterprise/ACCEPTANCE.md 逐项标 PASS/FAIL/NOT RUN 并记录证据：构建、真实模型、工具、上下文预算、RAG 引用、跨租户拒绝、真实 OAuth/MCP、审批、断点、指标、评估、部署与回滚。当前参考工程包含真实代码与离线测试，精确 Token 全预算、生成式摘要、持久混合索引、原文核查、外部写恢复、真实 A2A、真实 IdP/MCP 和压测仍须按场景完成。生产准入是实际组织的安全与质量评审，不是读完 22 章即自动认证。交付源码、API、架构图、权限矩阵、测试报告与部署回滚手册。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```dockerfile
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN mkdir /app/data && chown -R 10001:10001 /app
COPY target/agent-workshop-1.0.0.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]

```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
cd enterprise/workshop
mvn clean verify
java -jar target/agent-workshop-1.0.0.jar
# 停止服务后可构建镜像
docker build -t agent-workshop:local .
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

## 官方依据与阅读重点

- [Spring Boot Container Images](https://docs.spring.io/spring-boot/reference/packaging/container-images/index.html) — 容器化
- [NIST AI 600-1](https://doi.org/10.6028/NIST.AI.600-1) — 生成式 AI 风险治理
- [OWASP GenAI](https://genai.owasp.org/) — 安全
- [OpenTelemetry](https://opentelemetry.io/docs/) — 可观测性

---
[← 上一章](21-evals-observability.md) · [返回目录](../README.md)
