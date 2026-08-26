# Natural Language Processing (NLP)

## Overview
NLP is the field of AI focused on enabling computers to understand, interpret, and generate human language. Modern NLP is dominated by transformer-based models that achieve near-human performance on many language tasks.

## Core NLP Tasks

### Text Classification
Assign categories to text:
- Sentiment analysis (positive/negative/neutral)
- Topic classification
- Spam detection
- Intent recognition (for chatbots)

### Named Entity Recognition (NER)
Identify and classify entities in text:
- People, organizations, locations
- Dates, monetary values
- Domain-specific entities (medical terms, product names)

### Question Answering
- Extractive: Find the answer span in a given document
- Generative: Generate an answer from context or knowledge
- Open-domain: Answer questions using large knowledge bases

### Text Summarization
- Extractive: Select important sentences from the document
- Abstractive: Generate new sentences that capture the key points

### Machine Translation
Convert text between languages. Modern systems (Google Translate, DeepL) use transformer models and achieve near-human quality for common language pairs.

### Text Generation
Produce coherent text given a prompt. The core capability of modern LLMs.

## Pre-LLM Era Techniques
- **TF-IDF:** Term frequency × inverse document frequency (keyword importance)
- **Word2Vec/GloVe:** Static word embeddings (one vector per word)
- **RNNs/LSTMs:** Sequential models for language (pre-transformer)
- **CRFs:** Conditional random fields for sequence labeling

## Modern NLP (Transformer Era)

### Encoder Models (BERT-family)
- Bidirectional understanding
- Best for: Classification, NER, semantic similarity
- Examples: BERT, RoBERTa, DeBERTa, ELECTRA

### Decoder Models (GPT-family)
- Autoregressive generation
- Best for: Text generation, conversation, code
- Examples: GPT-4, Claude, Llama, Mistral

### Encoder-Decoder (Seq2Seq)
- Best for: Translation, summarization, reformulation
- Examples: T5, BART, mBART

## Evaluation Benchmarks
- **GLUE/SuperGLUE:** General language understanding
- **SQuAD:** Reading comprehension
- **MMLU:** Multitask language understanding (57 subjects)
- **MT-Bench:** Multi-turn conversation
- **WMT:** Machine translation quality

## Current Trends
- Instruction-tuned models replacing task-specific fine-tuning
- In-context learning (few-shot prompting) instead of training
- Retrieval augmentation for knowledge-intensive tasks
- Multimodal models that handle text + images + audio
- Smaller, efficient models rivaling larger ones (distillation, quantization)
