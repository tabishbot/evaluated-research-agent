# LLM Inference Optimization

## Overview
Inference optimization reduces the cost, latency, and memory requirements of running LLMs in production. Since inference is the dominant cost for deployed models, even small improvements can have massive impact at scale.

## Key Bottlenecks
- **Memory bandwidth:** Moving weights from GPU memory to compute units is the bottleneck for batch-size-1 inference
- **KV cache:** Grows linearly with sequence length per active request
- **Quadratic attention:** O(n²) compute for self-attention with sequence length n
- **Autoregressive decoding:** Must generate one token at a time (sequential)

## Optimization Techniques

### Quantization
Reduce weight precision (FP16 → INT8 → INT4):
- 2-4x memory reduction
- 1.5-3x speedup
- Minimal quality loss at INT8, acceptable at INT4
- See: GPTQ, AWQ, GGUF, bitsandbytes

### KV Cache Optimization
- **Multi-Query Attention (MQA):** Shared K,V heads reduce cache size
- **Grouped-Query Attention (GQA):** Groups share K,V (Llama 2, Mistral)
- **PagedAttention (vLLM):** Paged memory management for KV cache
- **Sliding window:** Only cache recent tokens (Mistral)

### Batching Strategies
- **Continuous batching:** Dynamically add/remove requests from a batch
- **vLLM:** Paged attention + continuous batching (standard for serving)
- **Iteration-level scheduling:** Different requests at different generation stages

### Speculative Decoding
- Use a small "draft" model to generate N candidate tokens
- Large "target" model verifies all N in parallel (one forward pass)
- Accept verified tokens, discard wrong ones
- 2-3x speedup for free (no quality loss)

### Flash Attention
- Tiled attention computation using GPU SRAM
- Avoids materializing N×N attention matrix
- 2-4x faster attention, 5-20x less memory
- Standard in all modern inference engines

### Model Parallelism
- **Tensor parallelism:** Split layers across GPUs (for one request)
- **Pipeline parallelism:** Different layers on different GPUs
- **Sequence parallelism:** Split long sequences across GPUs

## Serving Frameworks

| Framework | Best For |
|-----------|----------|
| vLLM | High-throughput serving with PagedAttention |
| TensorRT-LLM | NVIDIA GPU optimization |
| llama.cpp | CPU/consumer GPU inference |
| Ollama | Easy local model deployment |
| TGI (Text Generation Inference) | Hugging Face's serving solution |
| SGLang | High-performance with RadixAttention |

## Key Metrics
- **Time to First Token (TTFT):** Latency before generation starts
- **Tokens per second (TPS):** Generation throughput
- **Requests per second:** Concurrent serving capacity
- **Memory usage:** GPU VRAM required
- **Cost per 1M tokens:** Economic efficiency

## Best Practices
1. Right-size your model (don't use 70B when 7B suffices)
2. Quantize to the lowest precision that meets quality requirements
3. Use continuous batching for production serving
4. Enable Flash Attention (usually default in modern frameworks)
5. Consider speculative decoding for latency-sensitive applications
6. Monitor and tune KV cache memory allocation
7. Use streaming for better perceived latency
