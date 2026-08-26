# Text Embeddings

## Overview
Text embeddings are dense vector representations of text that capture semantic meaning in a high-dimensional space. Similar texts have vectors that are close together (high cosine similarity), enabling semantic search, clustering, and classification.

## How Embeddings Work
An embedding model maps text of arbitrary length to a fixed-size vector (e.g., 768 or 1536 dimensions). The model is trained so that semantically similar inputs produce similar vectors.

## Key Properties
- **Dimensionality:** Common sizes are 384, 768, 1024, and 1536 dimensions
- **Similarity metrics:** Cosine similarity (most common), dot product, Euclidean distance
- **Normalization:** Many models output unit-normalized vectors, making cosine similarity equivalent to dot product

## Popular Embedding Models

| Model | Dimensions | Provider | Notes |
|-------|-----------|----------|-------|
| text-embedding-004 | 768 | Google | Current Gemini embedding model |
| text-embedding-3-small | 1536 | OpenAI | Good balance of quality/cost |
| text-embedding-3-large | 3072 | OpenAI | Highest quality, most expensive |
| BGE-large-en-v1.5 | 1024 | BAAI | Open source, strong performance |
| E5-large-v2 | 1024 | Microsoft | Open source |
| Cohere embed-v3 | 1024 | Cohere | Supports 100+ languages |

## Use Cases
- **Semantic search:** Find documents similar to a query
- **Clustering:** Group similar documents automatically
- **Classification:** Use embeddings as features for downstream classifiers
- **Anomaly detection:** Find outliers in embedding space
- **Recommendation:** Suggest similar content based on embedding proximity

## Embedding Best Practices
1. **Match the model to your use case** — some models are trained for search (query-document), others for similarity (document-document)
2. **Chunk appropriately** — embedding an entire book produces a worse vector than embedding focused paragraphs
3. **Use the same model** for both query and document embeddings
4. **Consider dimensionality reduction** (e.g., Matryoshka embeddings) for storage optimization
5. **Normalize vectors** before computing cosine similarity

## Vector Databases
Specialized databases for storing and querying embeddings efficiently:
- **pgvector:** PostgreSQL extension (free, integrated with existing DB)
- **Pinecone:** Managed vector DB service
- **Weaviate:** Open-source, supports hybrid search
- **Chroma:** Lightweight, good for prototyping
- **Qdrant:** High-performance, Rust-based
- **Milvus:** Distributed, scalable

## Indexing Algorithms
- **HNSW (Hierarchical Navigable Small World):** Most common, good recall/speed balance
- **IVF (Inverted File Index):** Groups vectors into clusters, searches nearest clusters
- **PQ (Product Quantization):** Compresses vectors for memory efficiency
- **Flat/Brute-force:** Exact search, impractical at scale

## Limitations
- Embeddings don't capture exact word matches well (use hybrid search)
- Single vector per document loses fine-grained information
- Model-specific — can't mix embeddings from different models
- Embedding quality degrades for out-of-domain text
