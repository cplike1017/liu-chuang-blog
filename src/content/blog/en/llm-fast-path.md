---
title: "Rule-Based Fast Paths and LLM Fallbacks: Call Boundaries in Development Logs"
description: "Using log counts with denominators to analyse which requests in a multi-intent trading agent can bypass a large model."
published: 2026-07-16
tags: ["LangGraph", "LLM", "Observability"]
featured: true
readingTime: "5 min"
lang: en
translationKey: llm-fast-path
---

Adding a large model to a workflow is easy. Deciding when not to call it is harder. Sending deterministic confirmations, cancellations, and structured completion through a model raises cost and introduces randomness where none is required.

The multi-intent fund-purchase and recurring-investment agent uses rule-based fast paths for high-confidence inputs and a structured large-model call only when rules cannot cover the request.

## 1. Start with Counts and Denominators

Saved development logs contain the following branch counts:

| Node | Total calls | Calls that bypassed the large-model branch | Share |
| --- | ---: | ---: | ---: |
| Intent classification | 822 | 430 | 52.3% |
| Response processing | 499 | 428 | 85.8% |

These numbers describe branch distribution in the saved logs. They do not directly establish production traffic, long-term cost reduction, or higher accuracy.

## 2. Which Inputs Fit a Fast Path?

Deterministic paths are usually appropriate when inputs:

- contain explicit keywords or structured fields;
- require no complex semantic inference;
- produce results fully described by the state machine;
- carry a higher cost of misrouting than a benefit from expressive model output.

When a user confirms, cancels, or supplies one explicit field for the current task, a rule path is often more stable than another model request.

## 3. A Fast Path Does Not Bypass the State Machine

Bypassing a large model does not bypass the workflow. The project still coordinates five user-intent classes and eight task states across ten processing nodes. Multi-task inputs are split before serial completion through a queue.

Fast-path output must satisfy downstream state contracts. Otherwise, model uncertainty is merely replaced by inconsistent rule branches.

## 4. What Should Logs Answer?

Saved development material contains 829 request-level trace IDs and 2,175 `NODE_METRIC` entries. An observable system should answer at least four questions:

1. Which nodes did the request visit?
2. Which node chose a rule path or a large-model path?
3. Was each node’s input and output state complete?
4. Did failure occur during dependency initialisation, model invocation, or business validation?

Regression material defines 54 multi-turn cases spanning 157 turns, while the pytest cache records 67 test nodes. These are static indicators of test coverage, not a claim that a fresh run passed `67/67` tests.

## 5. A More Accurate Engineering Objective

The objective should be more complete than “reduce calls”. Acceptance should observe:

- branch coverage;
- misrouting rate on the rule path;
- causes that trigger fallback;
- latency and failure distributions on both paths;
- consistency of state transitions.

Only when these conditions are recorded together does a fast path become a verifiable system policy rather than an ever-growing collection of `if/else` statements.
