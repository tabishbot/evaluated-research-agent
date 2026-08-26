# AI Hardware and Compute

## Overview
AI workloads — particularly training and inference of large neural networks — require specialized hardware optimized for parallel computation. The rapid growth in model size has driven demand for more powerful accelerators and efficient computing strategies.

## GPU (Graphics Processing Units)

### NVIDIA Dominance
NVIDIA GPUs with CUDA are the de facto standard for AI training and inference.

| GPU | Memory | Use Case | Era |
|-----|--------|----------|-----|
| A100 | 40/80 GB HBM2e | Training & Inference | 2020 |
| H100 | 80 GB HBM3 | Current gen training | 2023 |
| H200 | 141 GB HBM3e | High-memory workloads | 2024 |
| B200 | 192 GB HBM3e | Next gen (Blackwell) | 2025 |

### Key Specs That Matter
- **Memory (VRAM):** Determines max model size you can fit
- **Memory bandwidth:** Bottleneck for inference (GB/s)
- **FLOPS:** Compute power (important for training)
- **Tensor Cores:** Specialized units for matrix multiplication
- **Interconnect (NVLink):** GPU-to-GPU bandwidth for multi-GPU

### Consumer GPUs for AI
- RTX 4090: 24GB, good for inference and small fine-tuning
- RTX 4080: 16GB, limited but usable
- Apple M-series: Unified memory (up to 192GB), MLX framework

## Google TPUs (Tensor Processing Units)
- Custom ASICs designed specifically for neural network workloads
- Optimized for matrix multiplication (the core operation)
- Available via Google Cloud
- v5p: Current generation for large-scale training
- Used to train: Gemini, PaLM, BERT
- Advantage: Cost-effective at scale, XLA compiler optimization

## Other Accelerators
- **Intel Gaudi 2/3:** Alternative to NVIDIA, competitive pricing
- **AMD MI300X:** 192GB HBM3, challenger to H100
- **AWS Trainium/Inferentia:** Custom chips for AWS workloads
- **Cerebras WSE:** Wafer-scale chip (entire wafer = one chip)
- **Groq LPU:** Specialized for inference (extreme speed)
- **Apple Neural Engine:** On-device AI inference

## Memory Hierarchy
Understanding memory matters for optimization:
- **SRAM (on-chip):** Fastest, tiny (MB) — used by Flash Attention
- **HBM (GPU memory):** Fast, limited (GB) — model weights, KV cache
- **CPU RAM:** Large (TB) — offloading, data preprocessing
- **Disk/NVMe:** Slow, massive — model storage, datasets

## Training at Scale

### Data Parallelism
- Same model on multiple GPUs, different data batches
- Gradient synchronization (AllReduce)
- Most common, simplest to implement

### Model Parallelism (Tensor)
- Split individual layers across GPUs
- Needed when model doesn't fit on one GPU
- High interconnect bandwidth required

### Pipeline Parallelism
- Different layers on different GPUs
- Process micro-batches through the pipeline
- Lower communication overhead than tensor parallelism

### 3D Parallelism
- Combine data + tensor + pipeline parallelism
- Used for the largest models (100B+ parameters)
- Complex orchestration (Megatron-LM, DeepSpeed)

## Cost Considerations
- H100 rental: ~$2-4/hour (cloud)
- Training GPT-3-scale model: ~$4-12M
- Training GPT-4-scale model: ~$100M+ (estimated)
- Inference cost dominates in production (much more than training cost)
- Optimization (quantization, batching) crucial for viable economics

## Trends
- Memory bandwidth growing slower than compute — increasingly the bottleneck
- Inference-specific hardware gaining importance (Groq, Inferentia)
- Apple Silicon enabling on-device LLMs (MLX, Ollama)
- Energy consumption becoming a major concern
- Wafer-scale and chiplet designs for next generation
