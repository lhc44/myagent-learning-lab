# 第 14 章：生产级 RAG：从文档到可追溯答案

> 六、知识与外部能力 · 建议 2–4 小时（含开发与验证）

RAG 不是向量数据库的同义词。

## 学习目标

- 入库流水线：能解释其职责与边界
- 查询流水线：能够独立设计并实现
- 动手与过关：提交可验证的工程结果

## 14.1 入库流水线

文档解析/OCR 按实际需要→清洗→按标题、段落或语义切片→添加文档 ID、版本、来源、权限、时间、页码→Embedding→索引。Embedding 模型、维度、切片策略版本化；原文与索引可独立更新、删除。表格尽量保留表头与行关系。

## 14.2 查询流水线

明确编号优先 SQL 或关键词，语义问题用向量检索；混合检索可合并 BM25 和向量候选，再使用 RRF 或 Reranker 排序。先按租户、ACL、有效时间过滤，再检索，不能先把无权资料交给模型。对结果去重、保留出处，证据不足时澄清或拒绝编造。

## 14.3 检索方案选型

少量资料直接读；常规知识库用确定性 RAG；复杂跨源问题使用有预算的 Agentic RAG；关系密集问题再考虑 GraphRAG。pgvector 可与 PostgreSQL 共享事务生态，独立向量库适合特定规模需求。不要把实时健康指标或订单状态只存进向量库。

## 14.4 动手与过关

实现 IngestionService、Retriever、EvidenceAssembler，准备 20 份带版本与权限的公开/合成文档；记录检索候选、最终引用和更新时间。测 Recall@k（相关文档找回比例）、引用支持率、无答案拒答及权限泄漏。对比关键词、向量、混合方案，用实际测试选择而非盲目堆技术。

## 实现切入点

以下为示例或伪代码，需结合本章任务实现完整模块；不能将示例视为已经测试的生产代码。

```sql
-- 示例：按授权范围取候选；向量距离语法按数据库调整
SELECT doc_id, chunk_id, content
FROM knowledge_chunk
WHERE tenant_id = :tenant
  AND visibility = 'public'
  AND active = true
ORDER BY embedding <=> :query_vector
LIMIT :k;
```

## 本章参考资料

- [Spring AI RAG](https://docs.spring.io/spring-ai/reference/api/retrieval-augmented-generation.html) — 检索模块
- [Anthropic 上下文工程](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 按需加载、压缩与隔离
- [OWASP LLM 安全](https://genai.owasp.org/) — 提示词注入和过度授权

---
[← 上一章](13-context-session-memory.md) · [返回目录](../README.md) · [下一章 →](15-internet-retrieval.md)
