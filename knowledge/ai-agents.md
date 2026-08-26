# AI Agents

## Overview
An AI agent is a system that uses an LLM as its reasoning engine to autonomously plan and execute tasks by calling tools, making decisions, and iterating until a goal is achieved. Unlike simple chatbots that just respond to prompts, agents can take actions in the real world.

## Core Components

### Planning/Reasoning
The LLM decides what to do next based on:
- The user's goal
- Available tools
- Previous observations and results
- Current context

### Tool Use
Agents interact with external systems:
- Web search, APIs, databases
- Code execution, file operations
- Browser automation
- Communication tools

### Memory
- **Short-term:** Current conversation context
- **Long-term:** Persistent storage of facts, preferences, past interactions
- **Working memory:** Scratchpad for intermediate results

### Observation
After executing an action, the agent observes the result and decides the next step.

## Agent Architectures

### ReAct (Reason + Act)
Interleaves thinking and acting:
Thought → Action → Observation → Thought → ... → Final Answer

### Plan-and-Execute
1. Create a plan (list of steps)
2. Execute each step sequentially
3. Revise plan if needed based on results

### Reflexion
Agent reflects on its mistakes and uses that reflection to improve future attempts.

### Multi-Agent Systems
Multiple specialized agents collaborate:
- Researcher agent + Writer agent + Reviewer agent
- Debate between agents to reach consensus
- Hierarchical: manager agent delegates to worker agents

## Frameworks
- **LangChain/LangGraph:** Popular Python framework with agent abstractions
- **CrewAI:** Multi-agent orchestration
- **AutoGen:** Microsoft's multi-agent framework
- **Vercel AI SDK:** TypeScript-native with streaming tool calling
- **Semantic Kernel:** Microsoft's enterprise agent framework

## Tool Calling Standards
- **OpenAI Function Calling:** JSON schema for tool definitions
- **Anthropic Tool Use:** Similar to OpenAI, with XML-like format
- **Google Gemini:** Native function declarations
- **MCP (Model Context Protocol):** Anthropic's standard for tool/context servers

## Challenges
- **Reliability:** Agents can get stuck in loops or make wrong decisions
- **Cost:** Multiple LLM calls per task adds up quickly
- **Safety:** Autonomous actions need guardrails
- **Latency:** Multi-step reasoning is slow
- **Evaluation:** Hard to measure agent quality systematically

## Design Patterns
1. **Least authority:** Give agents minimal permissions needed
2. **Human-in-the-loop:** Require confirmation for high-risk actions
3. **Retry with backoff:** Handle transient failures gracefully
4. **Structured output:** Use JSON schemas for tool call/response format
5. **Token budgeting:** Limit context window usage per step

## Evaluation
- **Task completion rate:** Did the agent achieve the goal?
- **Efficiency:** Number of steps/tokens used
- **Tool accuracy:** Did it call the right tool with correct args?
- **Safety:** Did it avoid harmful actions?
- **Benchmarks:** SWE-bench, GAIA, WebArena, AgentBench
