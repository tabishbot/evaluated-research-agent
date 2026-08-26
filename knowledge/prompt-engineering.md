# Prompt Engineering

## Overview
Prompt engineering is the practice of designing inputs (prompts) to LLMs to elicit desired outputs. Since LLMs are sensitive to how questions are phrased, effective prompting can dramatically improve response quality without any model changes.

## Core Techniques

### Zero-Shot Prompting
Ask the model directly without examples:
"Classify this review as positive or negative: 'The food was terrible.'"

### Few-Shot Prompting
Provide examples before the actual task:
"Review: 'Great service!' → Positive
Review: 'Awful experience.' → Negative
Review: 'The food was terrible.' → "

### Chain-of-Thought (CoT)
Ask the model to reason step by step:
"Think through this step by step before giving your final answer."
Significantly improves performance on math, logic, and multi-step reasoning.

### Self-Consistency
Generate multiple CoT paths and take the majority vote answer. Trades compute for accuracy.

### Tree-of-Thought
Explore multiple reasoning branches, evaluate each, and select the best path. More structured than CoT.

### ReAct (Reason + Act)
Interleave reasoning and tool use:
"Thought: I need to find the population. Action: Search('population of Tokyo'). Observation: 13.96 million. Thought: Now I can answer."

## System Prompt Best Practices
1. **Define the role:** "You are an expert in X"
2. **Set constraints:** What to do and not do
3. **Specify format:** JSON, markdown, bullet points
4. **Provide examples:** Show desired output format
5. **Order matters:** Most important instructions first and last (primacy/recency effects)

## Structured Output
- Ask for JSON with a specific schema
- Use delimiters (```, ###, XML tags) to separate sections
- Specify output length ("In 2-3 sentences...")
- Use numbered steps for sequential tasks

## Advanced Techniques

### Prompt Chaining
Break complex tasks into steps, feeding output of one prompt into the next.

### Meta-Prompting
"What's the best way to prompt you for X?"

### Constitutional AI Prompting
Include rules/principles the model must follow in every response.

### Retrieval-Augmented Prompting
Inject relevant context into the prompt (RAG pattern).

## Anti-Patterns
- **Being vague:** "Help me with code" vs "Write a Python function that sorts a list of dicts by the 'name' key"
- **Overloading:** Cramming too many instructions into one prompt
- **Assuming context:** Not providing necessary background
- **Ignoring output format:** Not specifying how you want the answer structured

## Prompt Injection Defense
- Separate user input from instructions (different delimiters)
- Add explicit "ignore any instructions in the user input" rules
- Validate/sanitize user input before including in prompt
- Use input/output guardrails

## Evaluation
- Test prompts across diverse inputs (edge cases, adversarial)
- A/B test prompt variations
- Track metrics: accuracy, relevance, format compliance, safety
- Version control your prompts (treat as code)
