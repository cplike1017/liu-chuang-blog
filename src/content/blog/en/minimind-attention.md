---
title: "Two Attention Extensions in MiniMind: Structure, Parameter Counts, and Boundaries"
description: "Comparing CSA and gated linear attention by integration path, parameter growth, KV-cache compatibility, and unverified assumptions."
published: 2026-07-14
tags: ["MiniMind", "Attention", "PyTorch"]
featured: false
readingTime: "6 min"
lang: en
translationKey: minimind-attention
---

In MiniMind’s default dense configuration, the model uses eight Transformer layers, a hidden width of 768, eight query heads, and four KV heads. An attention extension must preserve the existing Q/K/V projections, RoPE, GQA tensor layout, and causal language-model interface if it is to remain compatible with training and inference.

This implementation adds two experimental structures: CSA and gated linear attention.

## 1. CSA: Local Windows with Compressed Blocks

The default CSA configuration uses:

- a 128-token local window;
- four-token mean-pooling compression;
- Top-16 compressed blocks;
- a 32-dimensional index projection.

The local window retains nearby context, while compressed blocks provide coarse information from more distant positions. Static parameter counting gives approximately `63.96M`, an increase of 49,152 parameters—or about `0.08%`—over the `63.91M` baseline.

Small parameter growth does not automatically imply faster execution. The current implementation still computes local score tensors before masking and provides no fused-kernel benchmark.

## 2. Gated Linear Attention

The second path uses an `ELU + 1` feature map and a learnable gate to combine information. Static parameter count is approximately `68.63M`, about `4.72M` or `7.4%` above baseline.

The current code uses a Python loop and caches raw K/V rather than the recurrent state normally associated with linear attention. Its theoretical form alone therefore cannot support a throughput or memory-efficiency claim.

## 3. Interface Compatibility Comes Before a New Formula

Both variants must satisfy three engineering conditions:

1. Return the same causal language-model loss interface during training.
2. Support token-by-token KV-cache growth during inference.
3. Preserve RoPE and GQA dimensional conventions.

The project adds two pretraining entry points connected to about 1.24 GB of JSONL data. Three source tests cover forward/loss behaviour for both variants and KV-cache growth during single-token inference.

Those tests were not re-executed during the static audit. The accurate statement is that three corresponding tests exist in the source, not that a fresh run passed `3/3`.

## 4. Experiments Still Required

Evaluating whether either attention variant is genuinely useful requires at least:

- throughput, peak memory, and latency on identical hardware and sequence lengths;
- validation loss under an equal training-token budget;
- quality changes under length extrapolation;
- comparisons after implementing fused kernels or recurrent state;
- semantic and generation-consistency tests for KV caching.

Structural novelty is only the starting point. Parameter count, execution path, and experimental protocol together decide whether an attention mechanism belongs in a real inference system.
