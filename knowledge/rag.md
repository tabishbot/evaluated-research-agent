# Retrieval-Augmented Generation (RAG)

## Overview
RAG is a technique that enhances LLM responses by retrieving relevant documents from an external knowledge base before generating an answer. It combines the parametric knowledge of the LLM with non-parametric retrieval, reducing hallucination and enabling access to up-to-date or domain-specific information.

## How RAG Works

### Basic Pipeline
1. **Query:** User asks a question
2. **Embed:** Convert the query into a vector embedding
3. **Retrieve:** Search a vector database for semantically similar documents
4. **Augment:** Inject retrieved documents into the LLM's context/prompt
5. **Generate:** LLM produces an answer grounded in the retrieved context

### Components
- **Embedding model:** Converts text to dense vectors (e.g., text-embedding-004, BGE, E5)
- **Vector store:** Stores and indexes embeddings for fast similarity search (pgvector, Pinecone, Weaviate, Chroma)
- **Retriever:** Finds top-K relevant documents using cosine similarity or dot product
- **Generator:** The LLM that produces the final answer

## Chunking Strategies
Documents must be split into chunks before embedding:
- **Fixed-size chunks:** Simple, 256-512 tokens each with overlap
- **Semantic chunking:** Split at natural boundaries (paragraphs, sections)
- **Recursive splitting:** Hierarchical splitting by separator priority
- Overlap between chunks (50-100 tokens) prevents information loss at boundaries

## Advanced RAG Techniques

### Hybrid Search
Combine dense vector search with sparse keyword search (BM25) for better recall.

### Re-ranking
After initial retrieval, use a cross-encoder model to re-score and reorder results by relevance.

### Query Transformation
- **HyDE (Hypothetical Document Embeddings):** Generate a hypothetical answer, embed that instead
- **Multi-query:** Rephrase the question multiple ways for broader retrieval
- **Step-back prompting:** Ask a more general question first

### Contextual Compression
Compress retrieved documents to only the relevant portions before inserting into context.

## Evaluation Metrics
- **Retrieval:** Precision@K, Recall@K, MRR (Mean Reciprocal Rank)
- **Generation:** Faithfulness (grounded in context?), Relevance, Completeness
- **Frameworks:** RAGAS, TruLens, DeepEval

## When to Use RAG
- Domain-specific knowledge not in the LLM's training data
- Frequently updated information (news, docs, APIs)
- When you need citations and source attribution
- When fine-tuning is too expensive or impractical

## RAG vs Fine-Tuning
| Aspect | RAG | Fine-Tuning |
|--------|-----|-------------|
| Knowledge update | Just update the docs | Retrain the model |
| Cost | Low (inference + retrieval) | High (GPU training) |
| Hallucination | Lower (grounded) | Can still hallucinate |
| Use case | Factual Q&A | Style/behavior changes |
