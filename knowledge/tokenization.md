# Tokenization

## Overview
Tokenization is the process of converting raw text into tokens — the atomic units that language models process. Each token maps to an integer ID from a vocabulary. Tokenization determines the model's vocabulary, affects sequence length, and influences multilingual performance.

## Tokenization Approaches

### Character-Level
- Each character is a token
- Pros: Small vocabulary, handles any text
- Cons: Very long sequences, no semantic meaning per token

### Word-Level
- Each word is a token
- Pros: Semantically meaningful
- Cons: Huge vocabulary, can't handle unseen words (OOV problem)

### Subword Tokenization
- Splits words into meaningful subunits
- Balance between vocabulary size and sequence length
- Standard approach for modern LLMs

## Subword Algorithms

### BPE (Byte Pair Encoding)
1. Start with individual characters as tokens
2. Iteratively merge the most frequent adjacent pair
3. Repeat until desired vocabulary size reached
- Used by GPT-2, GPT-3, Llama

### WordPiece
- Similar to BPE but merges based on likelihood increase, not frequency
- Used by BERT, DistilBert

### SentencePiece
- Language-agnostic (treats input as raw Unicode)
- Implements BPE or unigram model
- Used by T5, Llama, Gemini

### tiktoken
- OpenAI's fast BPE implementation
- Used by GPT-3.5, GPT-4
- Vocabulary size: ~100K tokens

## Key Metrics
- **Vocabulary size:** 32K-200K tokens (larger = shorter sequences but bigger embedding matrix)
- **Compression ratio:** Characters per token (English averages ~4 chars/token)
- **Fertility:** Tokens per word in a language (indicates multilingual efficiency)

## Tokenization Gotchas
- "tokenization" might be 1-3 tokens depending on the tokenizer
- Numbers and code tokenize differently than natural language
- Spaces are often part of the token (leading space)
- Rare words or non-English text may use many tokens
- Token boundaries don't always align with semantic boundaries
- "4+5" might be 3 tokens ["4", "+", "5"] — explaining why LLMs struggle with math

## Impact on LLM Behavior
- **Context window is in tokens, not words** — a 4K context ≈ 3K words in English
- **Pricing is per token** — matters for API costs
- **Multilingual efficiency varies** — Chinese/Japanese often use more tokens per concept
- **Code tokenization** — variable names may split unexpectedly
- **Token limits on output** — maxTokens controls generation length

## Best Practices
- Use the model's own tokenizer for counting (don't estimate)
- Consider tokenization when designing prompts (especially for structured output)
- For RAG: chunk by token count, not character count
- For multilingual: test token efficiency across target languages
