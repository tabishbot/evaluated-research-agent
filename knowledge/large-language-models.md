# Large Language Models (LLMs)

## Overview
Large Language Models are neural networks with billions of parameters trained on vast text corpora to predict the next token in a sequence. They can generate coherent text, answer questions, write code, reason about problems, and perform diverse language tasks through in-context learning.

## How LLMs Work
1. **Pre-training:** Model learns language patterns from internet-scale text data using next-token prediction (causal language modeling)
2. **Supervised Fine-Tuning (SFT):** Model is trained on curated instruction-response pairs
3. **RLHF/DPO:** Model is aligned with human preferences using reinforcement learning or direct preference optimization

## Key Concepts

### Tokenization
Text is split into tokens (subword units) before processing. Common tokenizers: BPE (Byte Pair Encoding), SentencePiece, tiktoken.

### Context Window
The maximum number of tokens an LLM can process at once. Ranges from 4K (older models) to 1M+ (Gemini 1.5 Pro). Longer contexts enable processing of entire documents but increase compute cost quadratically.

### Temperature
Controls randomness in generation:
- 0.0 = deterministic (always picks highest probability token)
- 0.7 = balanced creativity/coherence
- 1.0+ = highly creative/random

### Top-p (Nucleus Sampling)
Only sample from tokens whose cumulative probability exceeds p (e.g., 0.9). Prevents very unlikely tokens from being selected.

## Major LLM Families

| Model | Provider | Parameters | Notes |
|-------|----------|-----------|-------|
| GPT-4o/4.1 | OpenAI | ~1.8T (rumored) | Leading commercial model |
| Claude 3.5/4 | Anthropic | Unknown | Strong reasoning, long context |
| Gemini 2.5 | Google | Unknown | Multimodal native |
| Llama 3/4 | Meta | 8B-405B | Leading open-source |
| Mistral | Mistral AI | 7B-Large | Efficient open-source |
| Qwen 2.5 | Alibaba | 7B-72B | Strong multilingual |

## Emergent Capabilities
As models scale, they exhibit capabilities not explicitly trained:
- Chain-of-thought reasoning
- In-context learning (few-shot)
- Code generation and debugging
- Mathematical reasoning
- Multilingual translation

## Limitations
- **Hallucination:** Generates plausible but false information
- **Knowledge cutoff:** Only knows training data (hence RAG)
- **Context window limits:** Can't process arbitrarily long inputs
- **Reasoning gaps:** Struggles with multi-step logic, math
- **Bias:** Reflects biases in training data
- **Cost:** Large models are expensive to run

## Inference Optimization
- **Quantization:** Reduce precision (FP16 → INT8 → INT4) for smaller/faster models
- **KV Cache:** Cache key-value pairs for faster autoregressive generation
- **Speculative decoding:** Use small model to draft, large model to verify
- **Batching:** Process multiple requests simultaneously
- **Distillation:** Train smaller models to mimic larger ones
