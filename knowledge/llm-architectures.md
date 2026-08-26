# LLM Architecture Variations

## Overview
While all modern LLMs are based on the transformer architecture, different models make distinct design choices in attention mechanisms, normalization, position encoding, and training approaches. These variations significantly affect performance, efficiency, and capabilities.

## Architecture Comparison

### GPT-style (Decoder-only)
- Causal attention mask (can only see previous tokens)
- Autoregressive generation (one token at a time)
- Pre-LayerNorm (normalize before attention, not after)
- Used by: GPT-4, Claude, Llama, Mistral

### BERT-style (Encoder-only)
- Bidirectional attention (sees full context)
- Masked language modeling (predict masked tokens)
- Used for: Classification, NER, semantic similarity
- Not used for generation

### T5-style (Encoder-Decoder)
- Encoder processes full input bidirectionally
- Decoder generates output autoregressively with cross-attention to encoder
- Used for: Translation, summarization
- Text-to-text framing (all tasks become sequence-to-sequence)

## Key Design Choices

### Attention Variants
| Method | KV Heads | Used In |
|--------|----------|---------|
| Multi-Head Attention (MHA) | Same as Q | GPT-3, BERT |
| Multi-Query Attention (MQA) | 1 shared | PaLM, Falcon |
| Grouped-Query Attention (GQA) | Groups | Llama 2 70B, Mistral |

GQA provides a middle ground: better quality than MQA, less KV cache than full MHA.

### Position Encoding
| Method | Type | Used In |
|--------|------|---------|
| Sinusoidal | Absolute | Original Transformer |
| Learned | Absolute | GPT-2, BERT |
| RoPE | Relative (rotary) | Llama, Mistral, Qwen |
| ALiBi | Relative (bias) | Falcon, BLOOM |

RoPE enables length extrapolation and has become the standard for modern LLMs.

### Normalization
- **LayerNorm:** Standard normalization (BERT, GPT-2)
- **RMSNorm:** Removes mean centering, faster (Llama, Mistral)
- **Pre-norm vs Post-norm:** Pre-norm (normalize before attention) is more stable for deep networks

### Feed-Forward Network
- **Standard:** Two linear layers with ReLU/GELU
- **SwiGLU:** Gated variant with SiLU activation (Llama, PaLM) — better quality
- **MoE (Mixture of Experts):** Route tokens to different expert FFNs (Mixtral, GPT-4 rumored)

## Mixture of Experts (MoE)
- Multiple "expert" FFN layers per transformer block
- Router selects top-K experts per token (typically K=2)
- Total parameters increase, but active parameters stay constant
- Benefits: More capacity with same compute budget
- Challenges: Load balancing, communication overhead
- Models: Mixtral 8x7B, Switch Transformer, GPT-4 (rumored)

## Notable Model Architectures

### Llama (Meta)
- RoPE, RMSNorm, SwiGLU, GQA (for 70B)
- Sizes: 7B, 13B, 70B (Llama 2), 8B-405B (Llama 3)
- Open weights, commercially licensed

### Mistral/Mixtral
- Sliding window attention (efficient long context)
- GQA, RoPE, SwiGLU
- Mixtral: 8 experts, 2 active per token (12B active of 47B total)

### Gemini (Google)
- Natively multimodal (text, image, audio, video)
- Details not fully published
- Long context (up to 2M tokens)
- Multiple sizes (Nano, Flash, Pro, Ultra)

### Claude (Anthropic)
- Architecture details not published
- Constitutional AI for safety
- Long context (200K tokens)
- Strong reasoning and instruction following

## Scaling Trends
- Compute-optimal training (Chinchilla scaling): balance model size with data
- Post-training compute: reasoning at inference time (o1-style)
- Longer contexts: 4K → 32K → 128K → 1M+
- MoE: scale parameters without proportional compute increase
- Smaller expert models outperforming larger dense models
