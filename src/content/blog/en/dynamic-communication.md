---
title: "From Full Connectivity to Dynamic Top-k: How Multi-Agent Communication Graphs Learn"
description: "A breakdown of relation scoring, receiver-side Top-k, temporal smoothing, and complexity boundaries in DyComm-SAC."
published: 2026-07-20
tags: ["MARL", "DyComm-SAC", "Graph Attention"]
featured: true
readingTime: "7 min"
lang: en
translationKey: dynamic-communication
---

Under partial observability, each agent sees only local state. Communication appears to offer a simple remedy: deliver every neighbour’s information to the policy. Full connectivity, however, creates two problems. Redundant messages enter the same aggregator, and the communication structure does not respond to current task state.

DyComm-SAC treats communication topology as a state-conditioned variable that must itself be learned.

## 1. Distinguish Senders from Receivers

For receiver `i` and sender `j`, the relation score is

$$
e_t^{ij} = f_{\mathrm{score}}\!\left(h_t^i, h_t^j\right)
$$

The direction is `j -> i`. The question is not whether two nodes are similar, but whether the message from `j` is useful to `i` at the current step. The relation matrix can therefore be directed.

## 2. Apply Top-k Per Receiver

After scoring edges, retain the `k` highest-scoring senders separately for each receiver:

$$
G_t^{ij} = \mathbb{1}\!\left[j \in \operatorname{TopK}_i(e_t)\right]
$$

Receiver-side selection gives every agent an explicit information budget. For fixed $k$, the number of active edges is at most $N \times k$, so message aggregation scales as $O(Nk)$.

This conclusion has an important boundary. If relation scoring still evaluates every ordered pair of agents, the scoring stage remains $\Theta(N^2)$. Linear active-edge count is not the same as a linear-time algorithm.

## 3. Why Temporal Smoothing Matters

When every step selects Top-k independently, a small score change can repeatedly replace neighbours. DyComm-SAC regularises the difference between adjacent adjacency matrices:

$$
\mathcal{L}_{\mathrm{smooth}}
= \lambda \left\lVert G_t - G_{t-1}\right\rVert_F^2
$$

This constrains topology change, not message content. The policy can update recurrent state against a more stable neighbour set instead of repeatedly mixing history from one sender with current messages from another.

## 4. How Graph Messages Enter the Policy

Selected messages are aggregated with attention weights:

$$
\begin{aligned}
m_t^i &= \sum_j \alpha_t^{ij} W h_t^j, \\
h_t^i &= \operatorname{GRU}\!\left(h_{t-1}^i,\,[\phi(o_t^i), m_t^i]\right).
\end{aligned}
$$

The dynamic graph decides who can send, graph attention decides how much each selected message contributes, and the GRU combines current messages with history.

[![DyComm-SAC learning curves on three MPE tasks](/images/research/mpe-curves.png)](/images/research/mpe-curves.png)

In the current thesis snapshot, recorded DyComm-SAC means on the three MPE tasks are `-72.18 ± 4.57`, `-26.91 ± 0.22`, and `35.76 ± 1.19`. Their margins over the next-best recorded means are `16.16`, `7.21`, and `1.71`.

## 5. Gradient Boundaries of Hard Top-k

Top-k returns a discrete member set. With membership fixed, policy loss can backpropagate through continuous weights on selected edges. Replacing an unselected edge with a selected one is a discrete change, and the current equations do not automatically provide its derivative.

The precise statement is therefore:

> Within a local region with fixed membership, the objective is piecewise differentiable through continuous weights on selected edges. Directly optimising discrete membership requires a straight-through estimator, a continuous relaxation, or an explicit subset distribution.

This boundary is more accurate than a broad claim that Gumbel-Softmax makes Top-k differentiable.
