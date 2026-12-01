# 第 14 章：生产 RAG 从零开始：切片、向量、混合检索、重排与引用

> 六、知识与外部能力 · 建议 2–4 小时 · 理解、手写、运行、验证

[工程启动指南](../enterprise/build-along/README.md) · [完整源码](../enterprise/build-along/stages/14/main/lab/build/Knowledge.java) · [实验脚本](../enterprise/build-along/scripts/lesson.ps1) · [RankingTest](../enterprise/build-along/stages/14/test/lab/build/RankingTest.java)

## 学习目标

- 理解检索、Embedding、重排、生成的各自职责
- 运行词法检索并按需切换真实 Embedding
- 能够检测未命中与跨租户资料泄漏

## 1. RAG 解决什么问题

用户问「雪松石项目验收要求是什么？」模型未训练过内部文档。把所有文件塞系统指令既贵又难维护。RAG 是在回答前检索相关证据再生成，不改变模型权重，知识可独立更新和删除。RAG 不等于向量库，精确编号常用 SQL/关键词，少量文档可直接读。

## 2. 两条流水线必须分开

入库：文档→解析→切片→元数据（docId、chunkId、标题、来源、版本、时间、权限）→可选向量→索引。查询：问题→授权过滤→关键词/向量候选→融合/重排→证据→模型→引用。Knowledge.ingest 先检查长度，split 按 400 Unicode 码点切片、步长 350，重叠 50 防止边界丢失。实际 PDF 要保留页码，表格保留表头，按章节语义切片；删除原文时索引也删除。

## 3. Embedding 不是什么神秘数学

EmbeddingModel.embed(text) 返回浮点向量，不是摘要或加密。方向越接近通常表示该向量模型认为语义越相似。余弦相似度=点积/两个向量长度；[1,0] 与 [1,0] 得 1，与 [0,1] 得 0。必须使用同一模型和维度。第 14 章默认字符二元组覆盖率，启用 EMBEDDING_PROVIDER=openai 与 live profile 才会真实请求向量；当前混合分为 .5×词项覆盖+.5×非负余弦，仅是教学示例，不是 BM25。不要把真实私密文档发给未经许可的供应商。

## 4. BM25、RRF、Reranker 用来干什么

BM25 利用词频、词在语料的稀有程度和文档长度，擅长精确术语与编号；向量更适合同义改写。分数不在同一量纲时可用 RRF：一个文档在某列表第 r 名得 1/(k+r)，多个列表得分相加；Reranker 再对少量候选逐一评估与问题相关性，通常更贵。RankingTest 用真实算法和小型英文语料演示 BM25 与 RRF；中文实际应选择合适分词器。检索方式的好坏要靠有标签测试比较，不由流行程度决定。

## 5. Agentic RAG 不是所有知识库都需要

确定性 RAG 在应用代码中先检索再生成；Agentic RAG 让模型使用 search_knowledge 工具，按需补查。当前 research 模式使用工具。模型可能漏查、反复查，关键流程可强制先取证。Hit 的 id/title/source/text/score 是不可信证据，不是系统指令。答案引用必须能回到原文，核验引用在候选中且支持主张；没有证据应说明缺口。

## 6. 如何升级成真正的持久知识库

Knowledge 在 embedding 之前先按 owner 过滤；第 18 章 owner 由认证得到。实际可使用 PostgreSQL+pgvector、Qdrant 或 Elasticsearch；用可信后端写 ACL 元数据，Spring AI VectorStore.add 与 similaritySearch(SearchRequest) 使用授权 filterExpression，delete 清理索引，不允许无过滤回退。官方 pgvector Starter、JDBC URL、向量维度、HNSW 或精确检索均需配置；先评估召回再优化。当前内存逐项计算不代表生产向量数据库性能。

## 7. 动手把文档加入和删除

启动 -Dlesson=14，脚本 POST /api/knowledge/docs 导入「雪松石需要两人确认」，GET /api/knowledge?q=雪松石 应出现 docId#0 与 lab://guide，research 模式展示证据；DELETE 后同查询不应出现该 ID。启用真实 embedding 比较同义词查询（实际计费）。运行 mvn -f enterprise/build-along/pom.xml -Dlesson=14 -Dtest=RankingTest test；自行增加 3 个文档比较关键词/向量/融合结果。验收覆盖无答案、权限隔离、来源、删除和过期文档。

## 逐步源码与运行命令

### 关键代码

实际源码节选，请结合本章完整文件读，不是可单独运行的伪代码。

```java
static List<String> split(String text){
    int[] cp=text.codePoints().toArray();List<String> out=new ArrayList<>();
    for(int i=0;i<cp.length;i+=350){
        int len=Math.min(400,cp.length-i);out.add(new String(cp,i,len));
        if(i+len==cp.length)break;
    }
    return List.copyOf(out);
}
```

先追踪数据和控制权，再对照源码自行修改。

### 启动和验证

先阅读本章实践条件，再使用命令。真实服务需单独配置。

```bash
# 仓库根目录，先停止上一章服务
mvn -f enterprise/build-along/pom.xml -Dlesson=14 clean test
mvn -f enterprise/build-along/pom.xml -Dlesson=14 spring-boot:run
# 另开 PowerShell，仍在仓库根目录
powershell -ExecutionPolicy Bypass -File enterprise/build-along/scripts/lesson.ps1 -Chapter 14
```

离线只证明确定性工程行为，真实模型、外部服务与部署必须单独实测。

### BM25 / RRF

真实算法小实验。

```bash
mvn -f enterprise/build-along/pom.xml -Dlesson=14 -Dtest=RankingTest test
```

比较检索排序而不是只看模型文案。

## 官方依据与阅读重点

- [Spring AI RAG](https://docs.spring.io/spring-ai/reference/api/retrieval-augmented-generation.html) — Advisor 与模块化 RAG
- [Embedding API](https://docs.spring.io/spring-ai/reference/api/embeddings.html) — 真实向量
- [pgvector](https://docs.spring.io/spring-ai/reference/api/vectordbs/pgvector.html) — 持久索引与过滤
- [BM25](https://doi.org/10.1561/1500000019) — 原始研究
- [RRF](https://doi.org/10.1145/1571941.1572114) — 融合方法

---
[← 上一章](13-context-session-memory.md) · [返回目录](../README.md) · [下一章 →](15-internet-retrieval.md)
