# Neural Networks — Fundamentals

## Overview
A neural network is a computational model inspired by biological neurons. It consists of layers of interconnected nodes (neurons) that learn to map inputs to outputs by adjusting connection weights during training.

## Basic Components

### Neuron (Node)
Computes: output = activation(Σ(weight_i × input_i) + bias)

### Layers
- **Input layer:** Receives raw features
- **Hidden layers:** Transform representations (depth = number of hidden layers)
- **Output layer:** Produces final predictions

### Weights and Biases
Learnable parameters adjusted during training. A model's "size" is measured in parameters (weights + biases).

## Activation Functions

| Function | Formula | Use Case |
|----------|---------|----------|
| ReLU | max(0, x) | Default for hidden layers |
| GELU | x × Φ(x) | Transformers (smoother ReLU) |
| Sigmoid | 1/(1+e^-x) | Binary classification output |
| Softmax | e^xi / Σe^xj | Multi-class output |
| Tanh | (e^x - e^-x)/(e^x + e^-x) | RNNs, bounded output |
| SiLU/Swish | x × sigmoid(x) | Modern architectures |

## Training Process

### Forward Pass
Input flows through layers to produce a prediction.

### Loss Function
Measures how wrong the prediction is:
- **Cross-entropy:** Classification tasks
- **MSE (Mean Squared Error):** Regression tasks
- **Contrastive loss:** Embedding/similarity learning

### Backpropagation
Computes gradients of the loss with respect to each weight using the chain rule.

### Optimization (Gradient Descent)
Updates weights in the direction that reduces loss:
- **SGD:** Simple, momentum helps
- **Adam:** Adaptive learning rates per parameter (most popular)
- **AdamW:** Adam with decoupled weight decay (standard for transformers)

### Learning Rate
Controls step size. Too high = diverge, too low = slow. Learning rate schedulers (cosine decay, warmup) are standard.

## Architecture Types

### Feedforward (MLP)
Layers are fully connected. Good for tabular data, simple classification.

### Convolutional (CNN)
Specialized for spatial data (images). Uses learnable filters that slide across input. Pooling reduces dimensionality.

### Recurrent (RNN/LSTM/GRU)
Processes sequential data with hidden state. Largely replaced by transformers for NLP but still used in some time-series tasks.

### Transformer
Self-attention based. Dominant for NLP, increasingly used in vision and multimodal tasks.

## Regularization
Prevents overfitting:
- **Dropout:** Randomly zero out neurons during training
- **Weight decay:** Penalize large weights (L2 regularization)
- **Layer normalization:** Normalize activations within a layer
- **Data augmentation:** Increase effective training set size
- **Early stopping:** Stop when validation loss stops improving

## Key Concepts
- **Epoch:** One full pass through the training dataset
- **Batch size:** Number of samples processed before weight update
- **Gradient accumulation:** Simulate larger batch sizes on limited memory
- **Mixed precision:** Use FP16 for speed, FP32 for critical operations
