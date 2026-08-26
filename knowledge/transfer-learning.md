# Transfer Learning

## Overview
Transfer learning applies knowledge learned from one task (source) to improve performance on a different but related task (target). It's the foundation of modern AI — pre-trained models are fine-tuned for specific applications rather than training from scratch.

## Why Transfer Learning Works
- Lower layers learn general features (edges, textures, syntax)
- Higher layers learn task-specific features
- General features transfer across tasks/domains
- Reduces data requirements for the target task dramatically

## Types of Transfer Learning

### Feature Extraction
- Use pre-trained model as a fixed feature extractor
- Freeze all layers, add new classification head
- Train only the new head on your data
- Best when: small dataset, similar domain to pre-training

### Fine-Tuning
- Unfreeze some or all layers of pre-trained model
- Train end-to-end on target data with low learning rate
- More powerful but risks overfitting on small datasets
- Best when: moderate dataset, somewhat different domain

### Domain Adaptation
- Adapt model from source domain (e.g., news text) to target domain (e.g., medical text)
- Techniques: continued pre-training on target domain data, adversarial training

## Transfer Learning in NLP

### The Pre-train → Fine-tune Paradigm
1. **Pre-train** a large model on massive unlabeled text (self-supervised)
2. **Fine-tune** on a small labeled dataset for the specific task

### Evolution
- Word2Vec/GloVe (2013-2014): Transfer word-level features
- ELMo (2018): Contextual embeddings
- BERT (2018): Full transformer pre-training → task-specific fine-tuning
- GPT-3 (2020): In-context learning (no fine-tuning needed for many tasks)
- GPT-4/Claude (2023+): Instruction-tuned generalists

### Modern Approaches
- **Prompt tuning:** Learn soft prompts instead of modifying the model
- **Adapter layers:** Insert small trainable modules between frozen layers
- **LoRA:** Low-rank weight updates (most popular for LLMs)
- **In-context learning:** Provide examples in the prompt (no weight updates)

## Transfer Learning in Computer Vision

### Standard Pipeline
1. Start with ImageNet pre-trained model (ResNet, ViT, etc.)
2. Replace final classification layer
3. Fine-tune with domain-specific images
4. Optional: freeze early layers, only train later layers

### Foundation Models
- CLIP: Transfer to any visual task via text prompts
- DINOv2: Self-supervised visual features that transfer broadly
- SAM: Segmentation foundation model (segment anything)

## When Transfer Learning Helps
- Limited labeled data in target domain
- Source and target domains share underlying structure
- Computational budget doesn't allow training from scratch
- You need good performance quickly (prototype stage)

## When Transfer Learning Fails
- Source and target domains are very different (negative transfer)
- Target task requires completely different features
- Pre-trained model is biased and biases transfer to target

## Best Practices
1. **Choose the right pre-trained model** — match domain if possible
2. **Start with feature extraction** — only fine-tune if needed
3. **Use low learning rates** for fine-tuning (10-100x lower than training)
4. **Gradual unfreezing** — unfreeze layers from top to bottom progressively
5. **Evaluate on target task** — source task performance doesn't guarantee transfer
6. **Data augmentation** — helps when target data is limited
