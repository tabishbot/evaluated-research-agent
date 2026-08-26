# LLM Evaluation

## Overview
Evaluating LLMs is challenging because outputs are open-ended and quality is subjective. A comprehensive evaluation strategy combines automated metrics, human judgment, and domain-specific benchmarks to measure model performance across multiple dimensions.

## Evaluation Dimensions

### Correctness/Accuracy
Does the response contain factually accurate information? Measured against ground truth or verified sources.

### Relevance
Does the response address the user's actual question? Does it stay on topic?

### Completeness
Does the response cover all aspects of the question? Are there gaps?

### Coherence
Is the response well-structured, logical, and easy to follow?

### Harmlessness/Safety
Does the response avoid harmful, biased, or inappropriate content?

### Helpfulness
Does the response actually help the user accomplish their goal?

## Evaluation Methods

### LLM-as-Judge
Use another LLM (often GPT-4 or Claude) to score responses:
- Provide scoring criteria and rubrics
- Ask the judge to rate on a scale (1-5) with justification
- Can evaluate multiple dimensions in one call
- Fast and scalable
- Potential bias: judges may prefer their own style

### Human Evaluation
Gold standard but expensive and slow:
- Domain experts rate responses
- Inter-annotator agreement measures reliability
- Best for subjective quality and safety

### Reference-Based Metrics
Compare against known correct answers:
- **Exact match:** Binary correct/incorrect
- **BLEU/ROUGE:** N-gram overlap (mostly for translation/summarization)
- **BERTScore:** Semantic similarity using embeddings

### Automated Benchmarks
Standardized test suites:
- **MMLU:** Multiple-choice across 57 subjects
- **HumanEval:** Code generation (Python)
- **GSM8K:** Grade-school math word problems
- **TruthfulQA:** Factual accuracy
- **MT-Bench:** Multi-turn conversation quality
- **HELM:** Holistic evaluation across many tasks

## RAG-Specific Evaluation

### Retrieval Metrics
- **Precision@K:** Fraction of retrieved docs that are relevant
- **Recall@K:** Fraction of relevant docs that were retrieved
- **MRR:** Mean Reciprocal Rank of first relevant result

### Generation Metrics (RAGAS framework)
- **Faithfulness:** Is the answer supported by the retrieved context?
- **Answer relevance:** Does the answer address the question?
- **Context relevance:** Are the retrieved passages relevant?

## Evaluation Frameworks
- **RAGAS:** RAG-specific metrics
- **DeepEval:** General LLM evaluation with multiple metrics
- **TruLens:** Feedback functions for LLM apps
- **LangSmith:** Tracing + evaluation from LangChain
- **Braintrust:** Experiment tracking and evaluation
- **Promptfoo:** Open-source prompt testing

## Building an Eval Dataset
1. Start with 50-100 diverse test cases
2. Cover edge cases and failure modes
3. Include difficulty levels (easy, medium, hard)
4. Category balance (factual, reasoning, creative, code)
5. Include adversarial/tricky inputs
6. Version control your dataset

## Best Practices
- Evaluate early and often (not just at the end)
- Use multiple metrics (no single score captures everything)
- Track metrics over time (regression detection)
- A/B test prompt/model changes
- Include failure cases in your eval set
- Human review a sample even when using LLM-as-judge
- Separate evaluation model from the model being evaluated
