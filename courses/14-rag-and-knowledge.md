# 第 14 章：生产级 RAG：从文档到可追溯答案

> 六、知识与外部能力 · 建议 2–4 小时：讲解、运行、修改、验证

RAG 的核心是先查资料再回答。向量只是检索手段，数据库权限与证据才是企业系统真正的边界。

[完整 Java 工程与运行说明](../enterprise/workshop/README.md) · [本章源码](../enterprise/workshop/src/main/java/lab/agent/Knowledge.java)

## 学习目标

- 理解检索、Embedding、重排、生成的各自职责
- 运行词法检索并按需切换真实 Embedding
- 能够检测未命中与跨租户资料泄漏

## 14.1 先查再回答的区别

模型不知道你公司今天更新的制度。把当前问题转换为检索查询，取回有权限的文档片段及 ID，作为工具结果交给模型，它再回答。这叫 RAG。模型可以决定继续检索时是 Agentic RAG；不需要动态决策时直接检索后调用一次模型更简单。

Embedding 把文本映射成浮点向量。相似语义通常向量距离较近；它不是压缩原文，也不能从向量恢复完整内容。BM25 用词频等统计匹配，Reranker 重新比较候选与问题。三者解决不同问题。

## 14.2 本项目的实现

Knowledge.DOCS 是少量带 tenant、id、标题、正文的合成文档。search 先筛 allowed；再计算字符二元组重叠分数。这不是 BM25，而是可读的词法基线。启用真实 Embedding 时用 Spring AI EmbeddingModel.embed 生成查询向量和文档向量，通过 cosine 计算相似度，并将两种分数混合。

cosine 分子是两个向量点积，分母是长度乘积；你不需要背公式，只需知道相似方向得分更高。向量缓存仅适用于本项目固定合成语料，生产索引要绑定文档版本和 embedding 模型。结果保留 ID，供模型引用。没有命中则返回空列表。

## 14.3 为什么权限必须在检索前

如果先从全公司文档取 topK，再让模型过滤，敏感内容已经泄漏。租户 B 的 private-b 文档只能进入 B 的候选集。跨租户查询即使字符串完全匹配也不能取回。向量检索前也须使用过滤条件；不能让模型自由指定 tenant。

真实数据进入外部 embedding 服务也是一次数据传输。需要确认数据权限、供应商、保留策略与合法用途。当前仅用合成文档，真实记录须单独评审。

## 14.4 实验与生产扩展

直接 GET /api/knowledge?q=研究规范，观察 ID 与分数；再用 research mode 让真实模型自动调用 search_knowledge。用 alice 和 bob 查询 B_ONLY_SYNTHETIC_SECRET，只有 B 能看见。将 EMBEDDING_PROVIDER=openai 后比较同义问题，记录费用。

真正的知识库还需要解析→切片→版本与权限元数据→索引→删除同步。扩展 20 份公开文档，用 PostgreSQL/pgvector 或 Elasticsearch 实现持久索引、BM25/RRF 混合和 rerank。构造 10 个已知正确文档的问题，计算 Recall@k，再比较结果。

## 关键源码（节选；完整文件见顶部链接）

```java
    }
    public List<Hit> search(Identity p,String q){
        p.require("read");if(q==null||q.isBlank()||q.length()>500)throw new IllegalArgumentException("query length");
        // Authorization BEFORE embedding/retrieval. Only synthetic documents are sent to the optional embedding model.
        List<Doc> allowed=DOCS.stream().filter(d->d.tenant().equals(p.tenant())).toList();
        EmbeddingModel model=models.getIfAvailable();float[] query=model==null?null:model.embed(q);
        return allowed.stream().map(d->{
            double score=lexical(q,d.title()+d.text());
            if(query!=null)score=.5*score+.5*Math.max(0,cosine(query,vectors.computeIfAbsent(d.id(),k->model.embed(d.title()+d.text()))));
            return new Hit(d.id(),d.title(),d.text(),score);
        }).filter(h->h.score()>0).sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(3).toList();
    }
}

```

## 动手操作

API 行表示请求方式、路径和可选 JSON；实际可复制 PowerShell 示例见工程 README。

```text
GET /api/knowledge?q=研究规范
GET /api/knowledge?q=B_ONLY_SYNTHETIC_SECRET
```

**预期与验收：** guide-1 可检索；alice 绝不取得 private-b；真实 Embedding 是显式开启的付费能力。

## 官方参考与阅读重点

- [Spring AI RAG](https://docs.spring.io/spring-ai/reference/api/retrieval-augmented-generation.html) — Advisor 与模块化检索
- [EmbeddingModel](https://docs.spring.io/spring-ai/reference/api/embeddings.html) — embed 与文档向量
- [Anthropic 上下文工程](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — 高信号上下文、按需加载、压缩

---
[返回目录](../README.md) · [上一章](13-context-session-memory.md) · [下一章](15-internet-retrieval.md)
