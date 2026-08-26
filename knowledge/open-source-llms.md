# Open-Source LLMs

## Overview
Open-source (or open-weight) LLMs provide model weights that anyone can download, run, fine-tune, and deploy. They offer privacy, customization, and independence from API providers, though they require more infrastructure to run.

## Major Open Model Families

### Llama (Meta)
- **Llama 3.1:** 8B, 70B, 405B parameters
- **Llama 4:** Scout (17B active/109B total MoE), Maverick (17B active/400B total MoE)
- License: Meta Llama license (commercial use allowed, some restrictions)
- Strong all-around performance, large community

### Mistral / Mixtral
- **Mistral 7B:** Excellent for its size, sliding window attention
- **Mixtral 8x7B:** MoE model, 12B active parameters
- **Mistral Large:** 123B, competitive with commercial models
- License: Apache 2.0 (fully open)

### Qwen (Alibaba)
- **Qwen 2.5:** 0.5B to 72B parameters
- Strong multilingual (especially Chinese)
- Competitive benchmarks, Apache 2.0
- Variants: Qwen-VL (vision), Qwen-Audio, Qwen-Coder

### Gemma (Google)
- **Gemma 2:** 2B, 9B, 27B
- Derived from Gemini technology
- Efficient for on-device use
- Responsible AI license

### DeepSeek
- **DeepSeek-V3:** 671B MoE (37B active)
- **DeepSeek-R1:** Reasoning model (like o1)
- MIT license (fully open)
- Extremely competitive with commercial models
- Trained with novel techniques (GRPO, MLA)

### Phi (Microsoft)
- **Phi-3/4:** Small but capable (3.8B, 14B)
- Strong performance for size (efficient training data)
- Good for on-device deployment
- MIT license

## Running Open Models Locally

### Tools
- **Ollama:** Easiest local setup (one-command install and run)
- **llama.cpp:** C++ inference engine, CPU-friendly, GGUF format
- **LM Studio:** GUI for running local models
- **vLLM:** Production-grade serving (multi-user)
- **text-generation-webui:** Web UI for local models

### Hardware Requirements (approximate)

| Model Size | Quantization | Min RAM/VRAM |
|-----------|-------------|-------------|
| 7B | Q4 | 4-6 GB |
| 13B | Q4 | 8-10 GB |
| 34B | Q4 | 20-24 GB |
| 70B | Q4 | 35-40 GB |

## Open vs Closed Models (Trade-offs)

| Aspect | Open Source | Closed (API) |
|--------|-----------|-------------|
| Privacy | Full control | Data sent to provider |
| Cost | Infrastructure only | Per-token pricing |
| Customization | Full fine-tuning | Limited (API fine-tune) |
| Performance | Slightly behind | Leading (GPT-4, Claude) |
| Maintenance | Self-managed | Provider handles |
| Speed to start | Setup required | Immediate |
| Compliance | Full audit capability | Trust the provider |

## Use Cases for Open Models
- **Privacy-sensitive applications:** Healthcare, finance, legal
- **On-device AI:** Mobile apps, embedded systems
- **Custom fine-tuning:** Specialized domains or behaviors
- **Cost optimization:** High-volume inference cheaper self-hosted
- **Research:** Studying model internals, interpretability
- **Compliance:** Regulations requiring data sovereignty

## Community and Ecosystem
- **Hugging Face:** Central hub for model hosting and sharing
- **LMSYS Chatbot Arena:** Community-driven model comparison
- **Open LLM Leaderboard:** Benchmark comparisons
- **r/LocalLLaMA:** Reddit community for local AI
- **TheBloke/unsloth:** Quantized model providers

## Trends
- Gap between open and closed models shrinking rapidly
- MoE architectures enabling larger-but-efficient open models
- Reasoning models going open source (DeepSeek-R1)
- Smaller models getting surprisingly capable (Phi-4, Gemma)
- On-device deployment becoming mainstream (Apple Intelligence, Gemma Nano)
