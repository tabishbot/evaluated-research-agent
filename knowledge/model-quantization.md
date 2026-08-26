# Model Quantization

## Overview
Quantization reduces the precision of a model's weights and/or activations from higher-bit formats (FP32, FP16) to lower-bit formats (INT8, INT4, or even INT2). This decreases model size, reduces memory usage, and speeds up inference with minimal quality loss.

## Data Types

| Type | Bits | Range | Use |
|------|------|-------|-----|
| FP32 | 32 | ±3.4×10^38 | Training (full precision) |
| FP16 | 16 | ±65,504 | Mixed precision training |
| BF16 | 16 | ±3.4×10^38 | Training (larger range than FP16) |
| INT8 | 8 | -128 to 127 | Inference quantization |
| INT4 | 4 | -8 to 7 | Aggressive compression |
| NF4 | 4 | Non-uniform | QLoRA (optimal for normal distribution) |

## Quantization Types

### Post-Training Quantization (PTQ)
Quantize after training is complete:
- **Weight-only:** Only quantize weights (simpler, less speedup)
- **Dynamic:** Quantize weights statically, activations dynamically per-batch
- **Static:** Quantize both weights and activations using calibration data

### Quantization-Aware Training (QAT)
Simulate quantization during training so the model learns to be robust:
- Higher quality than PTQ
- Requires retraining
- Used when PTQ quality is insufficient

## Popular Methods

### GPTQ
- Post-training, weight-only quantization
- Uses second-order information (Hessian) for optimal rounding
- Standard for 4-bit LLM quantization
- Fast inference with specialized kernels

### GGUF (llama.cpp format)
- File format for quantized models
- Multiple quantization levels (Q2_K, Q4_K_M, Q5_K_M, Q8_0)
- CPU-friendly, runs on consumer hardware
- Used by llama.cpp, Ollama, LM Studio

### AWQ (Activation-aware Weight Quantization)
- Identifies salient weights (high-activation channels) and protects them
- 4-bit with quality close to FP16
- Faster than GPTQ for inference

### bitsandbytes
- Library for 8-bit and 4-bit quantization in PyTorch
- Used by QLoRA for fine-tuning quantized models
- NF4 (Normal Float 4-bit) — optimal for normally distributed weights

## Memory Savings

| Model Size | FP16 | INT8 | INT4 |
|-----------|------|------|------|
| 7B params | 14 GB | 7 GB | 3.5 GB |
| 13B params | 26 GB | 13 GB | 6.5 GB |
| 70B params | 140 GB | 70 GB | 35 GB |

## Quality Impact
- INT8: Typically negligible quality loss (<1% on benchmarks)
- INT4: 1-3% quality loss, acceptable for most use cases
- INT3/INT2: Noticeable degradation, useful only for specific scenarios

## Best Practices
1. Start with INT8 — usually no perceptible quality loss
2. For consumer GPUs: INT4 (GPTQ or AWQ) enables running larger models
3. For CPU inference: GGUF Q4_K_M is a good default
4. Always benchmark quantized vs full-precision on your specific use case
5. Larger models quantized to 4-bit often outperform smaller models at full precision
6. Use calibration data that matches your deployment domain

## Tools
- **llama.cpp:** Convert and run GGUF quantized models
- **AutoGPTQ:** Python library for GPTQ quantization
- **AutoAWQ:** Python library for AWQ quantization
- **bitsandbytes:** 4/8-bit for training and inference
- **Hugging Face Optimum:** Unified quantization interface
- **ONNX Runtime:** Cross-platform quantized inference
