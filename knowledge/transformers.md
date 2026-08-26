# Transformers

## Overview
The Transformer is a neural network architecture introduced in the 2017 paper "Attention Is All You Need" by Vaswani et al. It replaced recurrent architectures (RNNs, LSTMs) as the dominant model for sequence-to-sequence tasks and became the foundation for modern large language models.

## Key Innovation
Transformers rely entirely on self-attention mechanisms instead of recurrence or convolution. This allows parallel processing of all positions in a sequence simultaneously, dramatically improving training speed.

## Architecture Components

### Encoder-Decoder Structure
- **Encoder:** Processes the input sequence and produces contextual representations
- **Decoder:** Generates the output sequence autoregressively, attending to encoder outputs

### Multi-Head Self-Attention
The core mechanism computes attention scores between all pairs of positions:
- Q (Query), K (Key), V (Value) matrices are derived from input embeddings
- Attention(Q, K, V) = softmax(QK^T / sqrt(d_k)) × V
- Multiple heads allow the model to attend to different types of relationships simultaneously

### Position Encoding
Since transformers have no recurrence, positional information is added via sinusoidal functions or learned embeddings.

### Feed-Forward Networks
Each transformer block includes a position-wise feed-forward network (two linear layers with a ReLU/GELU activation).

### Layer Normalization and Residual Connections
Each sub-layer has a residual connection followed by layer normalization for stable training.

## Variants
- **Encoder-only:** BERT (bidirectional, good for classification/NER)
- **Decoder-only:** GPT series (autoregressive, good for generation)
- **Encoder-decoder:** T5, BART (good for translation, summarization)

## Scaling Laws
Transformer performance scales predictably with model size (parameters), dataset size, and compute budget — known as Chinchilla scaling laws.

## Limitations
- Quadratic memory complexity with sequence length (O(n²) for self-attention)
- No inherent understanding of position without explicit encoding
- Requires large amounts of data and compute for training

## Impact
Transformers power GPT-4, Claude, Gemini, Llama, and virtually all modern LLMs. They've also been adapted for vision (ViT), audio (Whisper), and multimodal tasks.
