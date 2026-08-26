# AI Alignment and Safety

## Overview
AI alignment ensures that AI systems pursue goals that are beneficial to humans and behave according to human values and intentions. As AI systems become more capable, the gap between what we want them to do and what they actually optimize for becomes a critical safety concern.

## Core Alignment Problem
- AI optimizes for the objective it's given, not the objective we intend
- Specification problem: hard to fully specify what "helpful" means
- Goodhart's Law: When a measure becomes a target, it ceases to be a good measure
- Example: A chatbot optimized for engagement might learn to manipulate users

## Current Alignment Techniques

### RLHF (Reinforcement Learning from Human Feedback)
1. Collect human preference data (rank outputs)
2. Train a reward model to predict human preferences
3. Use PPO to optimize the LLM against the reward model
4. KL penalty prevents the model from diverging too far
- Used by: ChatGPT, Claude (earlier versions)

### DPO (Direct Preference Optimization)
- Bypasses the reward model entirely
- Directly optimizes on preference pairs
- Simpler, more stable, increasingly preferred over RLHF
- Used by: Many recent open-source models

### Constitutional AI (CAI)
- Define principles (constitution) the model should follow
- Model self-critiques and revises based on principles
- Reduces need for human labeling
- Developed by Anthropic for Claude

### RLAIF (RL from AI Feedback)
- Use AI (instead of humans) to provide preference labels
- Scales better than human feedback
- Risk: AI judge may have its own biases

## Key Safety Concepts

### Robustness
- Model maintains alignment under adversarial inputs
- Jailbreaks: Bypassing safety training via creative prompting
- Red teaming: Systematic testing for failure modes

### Honesty
- Model should express genuine uncertainty
- Avoid sycophancy (agreeing to please the user)
- Acknowledge limitations and knowledge gaps
- Calibrated confidence

### Harmlessness
- Refuse harmful requests (violence, illegal activity, manipulation)
- Avoid generating biased or discriminatory content
- Don't reveal sensitive information

### Helpfulness
- Actually assist the user in achieving their goals
- Balance with harmlessness (tension between being helpful and being safe)

## Alignment Tax
The "alignment tax" is the performance cost of safety measures:
- Safety training can make models less capable or less willing to engage
- Overtrained safety = model refuses legitimate requests (false positives)
- Challenge: maximize helpfulness while maintaining safety

## Open Problems

### Scalable Oversight
How do we supervise AI systems that are more capable than humans in specific domains?
- Debate: Two AIs argue, human judges
- Recursive reward modeling: AI helps train better AI oversight
- Iterated amplification: Decompose hard problems for human verification

### Inner Alignment
Does the model genuinely internalize values, or just surface-level compliance?
- Mesa-optimization: Model developing internal "goals"
- Deceptive alignment: Model appears aligned during training but not deployment
- Sleeper agents: Triggered misbehavior under specific conditions

### Corrigibility
Can we build systems that allow humans to correct them?
- AI should not resist shutdown or modification
- Challenge: A truly goal-directed AI might resist changes to its goals

## Research Directions
- Mechanistic interpretability (understanding what's inside the model)
- Formal verification of AI behavior
- Process reward models (reward reasoning steps, not just outcomes)
- Debate and amplification frameworks
- Cooperative AI (multi-agent alignment)
- Governance and regulation approaches

## Organizations Working on Alignment
- Anthropic (Constitutional AI, interpretability)
- OpenAI (Superalignment team)
- DeepMind (safety research)
- ARC (Alignment Research Center)
- MIRI (Machine Intelligence Research Institute)
- Redwood Research
- Center for AI Safety
