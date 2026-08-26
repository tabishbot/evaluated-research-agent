# Vector Databases

## Overview
Vector databases are specialized storage systems designed to efficiently store, index, and query high-dimensional vector embeddings. They enable similarity search at scale — finding the nearest neighbors to a query vector among millions or billions of stored vectors.

## Why Vector Databases
Traditional databases use exact matching (WHERE name = 'X'). Vector databases find semantically similar items even without exact keyword overlap. "How do I fix a slow API?" matches "Optimizing API response times" through vector similarity.

## How They Work
1. **Store:** Accept vectors (arrays of floats) with associated metadata
2. **Index:** Build data structures (HNSW, IVF) for fast approximate search
3. **Query:** Given a query vector, find K nearest neighbors efficiently
4. **Filter:** Combine vector search with metadata filtering

## Similarity Metrics
- **Cosine similarity:** Measures angle between vectors (most common for text)
- **Euclidean distance (L2):** Straight-line distance in vector space
- **Dot product:** Unnormalized similarity (faster when vectors are normalized)
- **Manhattan distance (L1):** Sum of absolute differences

## Indexing Algorithms

### HNSW (Hierarchical Navigable Small World)
- Graph-based index with multiple layers
- O(log n) search time
- Best recall-speed trade-off for most use cases
- Higher memory usage (stores graph structure)

### IVF (Inverted File Index)
- Clusters vectors using k-means
- Searches only nearest clusters during query
- Lower memory than HNSW
- Requires re-clustering when data changes significantly

### Product Quantization (PQ)
- Compresses vectors by splitting into subvectors and quantizing each
- 4-64x memory reduction
- Some accuracy loss
- Often combined with IVF (IVF-PQ)

### Flat (Brute Force)
- Compares query against every vector
- Perfect recall, O(n) time
- Only practical for small datasets (<100K vectors)

## Popular Vector Databases

| Database | Type | Best For |
|----------|------|----------|
| pgvector | PostgreSQL extension | Existing Postgres users, free |
| Pinecone | Managed cloud | Production, serverless |
| Weaviate | Open source | Hybrid search, multi-modal |
| Chroma | Lightweight | Prototyping, local dev |
| Qdrant | Open source | Performance, Rust-based |
| Milvus | Distributed | Large-scale, GPU support |
| FAISS | Library (not DB) | Research, local experiments |

## pgvector Specifics
- PostgreSQL extension — no separate service needed
- Supports HNSW and IVF-Flat indexes
- Can combine vector search with regular SQL (JOIN, WHERE, etc.)
- Free on Supabase (500MB storage limit)
- Syntax: `SELECT * FROM docs ORDER BY embedding <=> query_vector LIMIT 5`
- Operators: `<=>` (cosine distance), `<->` (L2), `<#>` (inner product)

## Best Practices
1. **Choose dimensions wisely** — higher isn't always better (768 vs 1536)
2. **Build indexes after bulk insert** — faster than incremental indexing
3. **Use metadata filters** to reduce search space before vector comparison
4. **Monitor recall** — approximate search can miss relevant results
5. **Batch upserts** for better write performance
6. **Consider hybrid search** — combine with BM25 for keyword matching
