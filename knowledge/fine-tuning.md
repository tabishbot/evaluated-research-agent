# Fine-Tuning LLMs

## Overview
Fine-tuning adapts a pre-trained model to a specific task or domain by continuing training on a curated dataset. It modifies the model's weights to specialize its behavior without training from scratch.

## Types of Fine-Tuning

### Full Fine-Tuning
Updates all model parameters. Produces best results but requires significant GPU memory (often multiple A100/H100 GPUs for large models).

### Parameter-Efficient Fine-Tuning (PEFT)
Updates only a small subset of parameters while freezing the rest:

#### LoRA (Low-Rank Adaptation)
- Adds small trainable rank-decomposition matrices alongside frozen layers
- Typically adds 0.1-1% new parameters
- Can be merged back into base model for inference
- Most popular PEFT method

#### QLoRA
- Quantizes the base model to 4-bit, then applies LoRA adapters
- Allows fine-tuning 65B models on a single 48GB GPU
- Minimal quality loss compared to full fine-tuning

#### Prefix Tuning / Prompt Tuning
- Learns a set of continuous "virtual tokens" prepended to inputs
- Extremely parameter-efficient but less flexible

### Instruction Tuning
Fine-tuning on instruction-response pairs to make models follow instructions better. Used in ChatGPT, Claude, etc.

## Fine-Tuning Pipeline
1. **Prepare dataset:** Instruction/response pairs in JSONL format
2. **Choose base model:** Select appropriate size and architecture
3. **Configure training:** Learning rate (typically 1e-5 to 5e-5), epochs (1-3), batch size
4. **Train:** Run training with appropriate hardware
5. **Evaluate:** Test on held-out data, compare to base model
6. **Merge (if LoRA):** Merge adapters into base model for deployment

## When to Fine-Tune vs RAG

| Scenario | Best Approach |
|----------|--------------|
| Teaching a specific writing style | Fine-tuning |
| Adding domain knowledge | RAG |
| Following specific output formats | Fine-tuning |
| Accessing current information | RAG |
| Reducing hallucination on facts | RAG |
| Adjusting personality/tone | Fine-tuning |

## Tools and Frameworks
- **Hugging Face Transformers + PEFT:** Standard open-source stack
- **Axolotl:** Simplified fine-tuning configurations
- **Unsloth:** 2x faster LoRA training with less memory
- **OpenAI Fine-tuning API:** Managed service for GPT models
- **Google Vertex AI:** Managed Gemini fine-tuning
- **Together AI:** Cloud fine-tuning service

## Best Practices
- Start with 1000+ high-quality examples
- Use a validation set (10-20% of data) to detect overfitting
- Low learning rates (1e-5 to 2e-5) prevent catastrophic forgetting
- Train for 1-3 epochs (more risks overfitting)
- Quality > quantity for training data
- Always compare against the base model and a RAG baseline

## Common Pitfalls
- **Catastrophic forgetting:** Model loses general capabilities — use low LR
- **Overfitting:** Model memorizes training data — use early stopping
- **Data contamination:** Evaluation data leaks into training — verify splits
- **Cost:** Full fine-tuning of large models is expensive ($1K-$100K+)
