# Reinforcement Learning

## Overview
Reinforcement Learning (RL) is a machine learning paradigm where an agent learns to make decisions by interacting with an environment. The agent receives rewards or penalties for actions and learns a policy that maximizes cumulative reward over time.

## Core Concepts
- **Agent:** The learner/decision-maker
- **Environment:** The world the agent interacts with
- **State (s):** Current situation of the environment
- **Action (a):** Choices available to the agent
- **Reward (r):** Feedback signal after taking an action
- **Policy (π):** Strategy mapping states to actions
- **Value function V(s):** Expected cumulative reward from state s
- **Q-function Q(s,a):** Expected reward of taking action a in state s

## Key Algorithms

### Q-Learning
- Model-free, off-policy
- Learns Q-values for state-action pairs
- Update: Q(s,a) ← Q(s,a) + α[r + γ max Q(s',a') - Q(s,a)]
- Deep Q-Network (DQN): Uses neural network to approximate Q-function

### Policy Gradient Methods
- Directly optimize the policy
- REINFORCE: Simple gradient estimation using episode returns
- Actor-Critic: Combine value estimation with policy optimization

### Proximal Policy Optimization (PPO)
- Most popular policy gradient method
- Clips the objective to prevent too-large updates
- Used for RLHF in LLM training (ChatGPT, etc.)
- Stable and sample-efficient

## RL in LLM Alignment

### RLHF (Reinforcement Learning from Human Feedback)
1. Train a reward model on human preference data (A vs B comparisons)
2. Use PPO to optimize the LLM's policy against the reward model
3. KL penalty prevents diverging too far from the base model

### DPO (Direct Preference Optimization)
- Skips the reward model — optimizes directly on preference pairs
- Simpler and more stable than RLHF
- Mathematically equivalent to a specific reward model + RL setup
- Increasingly preferred over RLHF for alignment

### GRPO (Group Relative Policy Optimization)
- Used by DeepSeek for reasoning models
- Groups responses, ranks them, uses relative advantage
- No need for a separate reward model

## Challenges
- **Sparse rewards:** Agent may need many steps before getting feedback
- **Credit assignment:** Which action caused the reward?
- **Exploration vs exploitation:** Try new things vs stick with what works
- **Sample efficiency:** RL typically needs many interactions to learn
- **Reward hacking:** Agent finds unintended ways to maximize reward

## Applications Beyond LLMs
- Game playing (AlphaGo, AlphaZero, OpenAI Five)
- Robotics (locomotion, manipulation)
- Autonomous driving
- Resource management and scheduling
- Drug discovery and protein folding
