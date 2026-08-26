# Training Data and Datasets

## Overview
The quality and composition of training data fundamentally determines an AI model's capabilities and limitations. "Data is the new code" — model architecture matters, but data quality matters more for practical performance.

## Pre-Training Data

### Web Crawl Data
- **Common Crawl:** Petabytes of raw web data (primary source for most LLMs)
- **The Pile:** 800GB curated dataset from 22 diverse sources (EleutherAI)
- **RefinedWeb:** 5T tokens of filtered web data (Falcon)
- **FineWeb:** Curated web dataset from Hugging Face

### Specialized Sources
- **Books:** Books3, Project Gutenberg (long-form writing)
- **Code:** GitHub, Stack Overflow (programming ability)
- **Academic papers:** arXiv, Semantic Scholar, PubMed
- **Wikipedia:** High-quality factual content
- **Conversations:** Reddit, forums (dialogue ability)

### Data Quality Pipeline
1. **Crawling:** Collect raw text from the web
2. **Deduplication:** Remove near-duplicate content (MinHash, exact match)
3. **Filtering:** Remove low-quality (porn, spam, boilerplate)
4. **Language detection:** Separate by language
5. **PII removal:** Strip personal information
6. **Toxicity filtering:** Remove harmful content
7. **Quality scoring:** Rank by educational/informative value

## Fine-Tuning Datasets

### Instruction Tuning
- **FLAN:** Multi-task instruction dataset (Google)
- **Alpaca:** 52K GPT-4-generated instructions (Stanford)
- **ShareGPT:** Human conversations shared from ChatGPT
- **OpenAssistant:** Crowd-sourced conversation trees
- **Dolly:** 15K human-generated instructions (Databricks)

### Preference Data (for RLHF/DPO)
- Human rankings of response quality (A > B comparisons)
- **HH-RLHF:** Anthropic's helpful/harmless preference data
- **UltraFeedback:** Large-scale AI-annotated preferences

## Evaluation Datasets
- **MMLU:** 57-subject multiple choice (knowledge)
- **HumanEval/MBPP:** Code generation
- **GSM8K:** Math word problems
- **TruthfulQA:** Factual accuracy
- **HellaSwag:** Commonsense reasoning
- **ARC:** Science questions (easy + challenge)
- **WinoGrande:** Coreference resolution

## Data Scaling Laws
- Chinchilla optimal: tokens ≈ 20× parameters for compute-optimal training
- More data generally helps, but quality > quantity
- Diminishing returns after ~1T tokens for most model sizes
- Data repetition hurts (models memorize repeated data)

## Data Challenges
- **Contamination:** Evaluation data appearing in training data (inflates benchmarks)
- **Bias:** Web data reflects societal biases
- **Recency:** Training data has a cutoff date
- **Copyright:** Legal status of training on copyrighted content is unsettled
- **Synthetic data:** Using LLM-generated data for training (model collapse risk)

## Synthetic Data
Using AI to generate training data:
- Can scale cheaply
- Risk of "model collapse" — error amplification across generations
- Best practices: mix synthetic with real data, use stronger model to generate
- Popular for math, code, and instruction-following data

## Best Practices
1. **Quality over quantity** — 1000 great examples beat 100K mediocre ones
2. **Diversity** — cover the distribution of expected inputs
3. **Decontamination** — ensure eval data isn't in training data
4. **Version control** — track dataset versions for reproducibility
5. **Documentation** — data cards describing composition, collection, limitations
