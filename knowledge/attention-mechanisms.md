# Attention Mechanisms

## Overview
Attention is a mechanism that allows neural networks to focus on different parts of the input when producing each part of the output. It computes a weighted sum of values, where weights are determined by the compatibility between a query and corresponding keys.

## Self-Attention (Scaled Dot-Product)
The fundamental attention operation:

```
Attention(Q, K, V) = softmax(Q × K^T / √d_k) × V
```

Where:
- Q (Query): What am I looking for?
- K (Key): What do I contain?
- V (Value): What information do I provide?
- d_k: Dimension of keys (scaling factor prevents softmax saturation)

## Multi-Head Attention
Instead of one attention operation, perform multiple in parallel:
1. Project Q, K, V into h different subspaces (heads)
2. Compute attention independently for each head
3. Concatenate results and project back

Benefits: Different heads can attend to different types of relationships (syntactic, semantic, positional).

## Types of Attention

### Causal (Masked) Self-Attention
Used in decoder models (GPT). Each position can only attend to previous positions — enforced by masking future positions with -infinity before softmax. Enables autoregressive generation.

### Cross-Attention
Used in encoder-decoder models. Decoder attends to encoder outputs:
- Q comes from the decoder
- K, V come from the encoder
- Allows decoder to "look at" the full input while generating

### Bidirectional Self-Attention
Used in encoder models (BERT). Each position attends to all other positions. Better for understanding tasks but can't generate autoregressively.

## Efficient Attention Variants

### Flash Attention
- Computes attention in blocks using GPU SRAM (fast memory)
- Avoids materializing the full N×N attention matrix in HBM
- 2-4x faster, uses 5-20x less memory
- Now standard in most LLM implementations

### Multi-Query Attention (MQA)
- All heads share the same K and V projections
- Reduces KV cache size during inference
- Used in PaLM, Falcon

### Grouped-Query Attention (GQA)
- Middle ground: groups of heads share K, V
- Better quality than MQA, more efficient than full MHA
- Used in Llama 2 70B, Mistral

### Sparse Attention
- Only compute attention for a subset of positions (local window + global tokens)
- Reduces O(n²) to O(n√n) or O(n log n)
- Used in Longformer, BigBird

### Linear Attention
- Approximate attention with linear complexity O(n)
- Methods: Performer, Random Feature Attention
- Trade-off: faster but slightly lower quality

## KV Cache
During autoregressive inference, previously computed K and V values are cached so they don't need to be recomputed for each new token. This is the main memory bottleneck during long-sequence generation.

## Rotary Position Embeddings (RoPE)
Modern alternative to absolute/learned position embeddings:
- Encodes position by rotating Q and K vectors
- Naturally captures relative positions
- Enables length extrapolation
- Used in Llama, Mistral, Qwen
