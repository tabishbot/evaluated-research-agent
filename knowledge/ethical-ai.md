# AI Ethics and Safety

## Overview
AI ethics addresses the moral implications of building and deploying AI systems. As AI becomes more powerful and pervasive, ensuring it is developed responsibly — fairly, safely, transparently — becomes critical to prevent harm.

## Key Concerns

### Bias and Fairness
- Training data reflects historical biases (gender, race, socioeconomic)
- Models can amplify these biases in predictions
- Disparate impact: system performs differently across demographic groups
- Mitigation: diverse datasets, bias audits, fairness metrics, representation testing

### Hallucination and Misinformation
- LLMs generate plausible-sounding but false information
- Users may trust AI-generated content without verification
- Risk amplified when AI content is used for news, education, or health

### Privacy
- Models may memorize training data (including PII)
- Differential privacy: add noise to prevent individual data extraction
- Data governance: consent, right to deletion, anonymization
- Federated learning: train without centralizing data

### Alignment
- Ensuring AI systems do what humans actually want
- Specification problem: hard to fully specify desired behavior
- RLHF/DPO: current approach to aligning LLMs with human preferences
- Scalable oversight: how to supervise AI as it becomes more capable

### Dual Use
- Same technology can be used for good or harm
- Code generation can help developers or write malware
- Image generation can create art or deepfakes
- Need guardrails without preventing legitimate use

## AI Safety Research Areas

### Interpretability/Explainability
- Understanding what models learn internally
- Mechanistic interpretability: reverse-engineer circuits in neural networks
- Feature visualization: what activates specific neurons
- Attribution: which inputs influenced a particular output

### Robustness
- Adversarial attacks: small input perturbations cause wrong outputs
- Distribution shift: model fails on data different from training
- Red teaming: systematically finding model failure modes

### Containment and Control
- Preventing AI from taking unintended actions
- Human-in-the-loop for high-stakes decisions
- Kill switches and monitoring
- Formal verification of AI behavior

## Responsible AI Frameworks
- **EU AI Act:** Risk-based regulation (unacceptable, high, limited, minimal risk)
- **NIST AI Risk Management Framework:** Voluntary US guidelines
- **UNESCO Recommendation on AI Ethics:** International principles
- **Google Responsible AI Practices:** Industry self-regulation
- **Anthropic's RSP:** Responsible Scaling Policy

## Practical Guidelines
1. **Document assumptions:** What is the model expected to do and not do?
2. **Test for bias:** Evaluate across demographic groups
3. **Include diverse perspectives:** In design, training data, and evaluation
4. **Fail gracefully:** Model should acknowledge uncertainty, not confabulate
5. **Enable human oversight:** Especially for consequential decisions
6. **Transparent limitations:** Communicate what the system can't do
7. **Regular audits:** Bias and safety audits on deployed systems
8. **User consent:** Be clear about data collection and AI use

## Open Questions
- How to align superintelligent AI systems
- Who is responsible when AI causes harm (developer, deployer, user)?
- How to balance innovation speed with safety
- Whether AI systems can/should have moral status
- Governance of open-source models (can't "unrelease")
