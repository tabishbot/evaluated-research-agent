# Deep Learning Frameworks

## Overview
Deep learning frameworks provide the computational infrastructure for building, training, and deploying neural networks. They handle automatic differentiation (backpropagation), GPU acceleration, distributed training, and model serialization.

## Major Frameworks

### PyTorch
- **Developer:** Meta (Facebook AI Research)
- **Language:** Python (C++ backend)
- **Philosophy:** Eager execution, Pythonic, research-friendly
- **Strengths:** Dominant in research, flexible, excellent debugging
- **Used by:** Most academic papers, Llama, Stable Diffusion, Hugging Face
- **Key features:** torch.compile (JIT), DistributedDataParallel, FSDP
- **Market share:** ~80% of research, growing in production

### TensorFlow / Keras
- **Developer:** Google
- **Language:** Python (C++ backend)
- **Philosophy:** Production-first (originally), now research-friendly via Keras
- **Strengths:** TensorFlow Serving, TFLite for mobile, TPU support
- **Used by:** Google production systems, some enterprise ML
- **Trend:** Declining in research, still strong in production/mobile

### JAX
- **Developer:** Google
- **Language:** Python (XLA backend)
- **Philosophy:** Functional transformations (grad, jit, vmap, pmap)
- **Strengths:** TPU optimization, composable transformations, research
- **Used by:** Google DeepMind (Gemini), some research groups
- **Key features:** Automatic vectorization (vmap), easy parallelism (pmap)

### MLX
- **Developer:** Apple
- **Language:** Python and Swift
- **Philosophy:** Optimized for Apple Silicon (M-series chips)
- **Strengths:** Unified memory, lazy computation, familiar NumPy-like API
- **Used for:** Local LLM inference on Mac, Apple ML research

## Framework Comparison

| Feature | PyTorch | TensorFlow | JAX |
|---------|---------|-----------|-----|
| Dominant use | Research + Production | Production + Mobile | Research (Google) |
| Execution | Eager (+ torch.compile) | Eager (TF2) or Graph (TF1) | Functional + JIT |
| Auto-diff | torch.autograd | tf.GradientTape | jax.grad |
| GPU/TPU | CUDA (strong) | CUDA + TPU | XLA (TPU optimal) |
| Distributed | DDP, FSDP | tf.distribute | pjit, pmap |
| Debugging | Easy (standard Python) | Harder (graph mode) | Harder (functional) |

## Key Libraries and Ecosystem

### Hugging Face Transformers
- Model hub with 500K+ models
- Unified API for loading and using models
- Supports PyTorch, TensorFlow, JAX
- Includes: tokenizers, datasets, evaluate, PEFT, TRL

### PyTorch Lightning
- Structured PyTorch training (reduces boilerplate)
- Handles distributed training, logging, checkpointing
- Good for reproducible research

### DeepSpeed (Microsoft)
- Distributed training optimization
- ZeRO (Zero Redundancy Optimizer): memory-efficient data parallelism
- Offloading to CPU/NVMe for larger models

### FSDP (Fully Sharded Data Parallel)
- PyTorch's native model parallelism
- Shards model parameters, gradients, and optimizer states
- Simpler API than DeepSpeed for many use cases

## Model Format Standards
- **ONNX:** Universal interchange format (cross-framework)
- **SafeTensors:** Safe serialization (no arbitrary code execution)
- **GGUF:** Quantized models for llama.cpp
- **TorchScript:** PyTorch serialized models
- **SavedModel:** TensorFlow's serialization format

## Training Infrastructure
- **Single GPU:** Up to ~7B parameters (with QLoRA)
- **Multi-GPU (one node):** 7B-70B parameters
- **Multi-node:** 70B+ parameters
- **Cloud options:** AWS (p5), Google Cloud (TPU v5), Azure (A100/H100)
- **Rental:** Lambda, RunPod, Vast.ai, Together AI

## Choosing a Framework
- **Research:** PyTorch (overwhelming default)
- **Production (Google):** JAX or TensorFlow
- **Mobile:** TensorFlow Lite or Core ML
- **Apple Silicon:** MLX for local experiments
- **Just using models:** Hugging Face Transformers (abstracts framework choice)
