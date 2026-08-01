---
title: "From Fixed Top-k to Adaptive Budgets: AB-DyComm via Cumulative Relation Mass"
description: "A breakdown of cumulative-mass budgets, coverage deficit, hard-graph straight-through estimation, structural properties, and complexity boundaries in AB-DyComm."
published: 2026-08-01
tags: ["MARL", "AB-DyComm", "Dynamic Graph", "Adaptive Budget"]
featured: true
readingTime: "10 min"
lang: en
translationKey: adaptive-budget-dynamic-communication
---

DyComm-SAC can already change communication-edge membership with state, but it still retains a preset number of neighbours for every receiver. AB-DyComm (Adaptive-Budget Dynamic Communication) separates “who should communicate now?” from “how many edges are needed now?” The maximum indegree continues to provide a structural cap, while the current relation-score distribution determines the realised indegree.

This article covers only AB-DyComm’s method definition, structural properties, implementation interface, and complexity accounting. Relation scores are internal selection signals; they are not direct measures of causal importance, environmental difficulty, or real communication benefit.

## 1. Fixed Top-k: Dynamic Members, Fixed Budget

For receiver $i$, fixed Top-k retains the $k$ highest-scoring edges from the current sender candidates. Membership can change across states and time, but when candidate-set size is unchanged, the realised indegree is still determined by the preset $k$.

When scores concentrate on a few senders, the fixed budget may continue to retain low-ranked edges. When scores are flatter, the same budget may truncate several similar candidate relations. AB-DyComm does not interpret either pattern as a change in task difficulty. It asks a narrower, auditable question: **within a fixed maximum indegree, what is the shortest ranked prefix that covers a specified fraction of normalised relation mass?**

## 2. Candidate Sets, Budget Bounds, and the Overall Framework

Let $\mathcal I_t$ denote the active agents at time $t$. After masking self-loops and dead or departed nodes, receiver $i$ has candidate senders

$$
\mathcal C_{i,t}
=\{j\in\mathcal I_t\mid j\neq i,\ m^{\mathrm{alive}}_{j,t}=1\},
\qquad d_{i,t}=|\mathcal C_{i,t}|.
$$

If $d_{i,t}=0$, realised indegree is zero. Otherwise, $\underline k_{i,t}$ and $\bar k_{i,t}$ bound the minimum and maximum indegrees:

$$
\underline k_{i,t}=\min(k_{\min},d_{i,t}),
\qquad
\bar k_{i,t}
=\min\!\left(d_{i,t},
\max\!\left(\underline k_{i,t},\left\lceil s d_{i,t}\right\rceil\right)\right).
$$

Here, $s$ is the retention ratio of the fixed baseline. The upper bound inherits its computational cap, and the lower bound preserves the minimum communication requirement. Adaptation allocates the realised budget only between these bounds.

<figure>
  <a href="/images/research/ab-dycomm-framework.svg" target="_blank" rel="noreferrer">
    <img src="/images/research/ab-dycomm-framework.svg" alt="Overall AB-DyComm framework with an adaptive-budget dynamic graph generator, decentralised Actors, a centralised Critic, and SAC updates" />
  </a>
  <figcaption>Overall AB-DyComm framework. Open the original thesis SVG in a new tab for full-size inspection.</figcaption>
</figure>

The architecture retains DyComm-SAC’s edge scorer, graph-message aggregation, decentralised Actors, centralised Critic, and SAC backbone. Only fixed-cardinality selection is replaced by cumulative-mass selection.

## 3. Normalise Relation Scores Per Receiver

For directed edge $j\rightarrow i$, the shared scorer produces

$$
\ell_{ij,t}=f_{\mathrm{score}}(h_t^i,h_t^j).
$$

When training uses Gumbel perturbations,

$$
z_{ij,t}=\frac{\ell_{ij,t}+g_{ij,t}}{\tau_b},
\qquad
q_{ij,t}
=\frac{\exp(z_{ij,t})}
{\sum_{r\in\mathcal C_{i,t}}\exp(z_{ir,t})}.
$$

Normalisation is over candidate senders for each receiver, so

$$
\sum_{j\in\mathcal C_{i,t}}q_{ij,t}=1.
$$

$q_{ij,t}$ is a relative selection preference under the current representation. Temperature $\tau_b$ and the perturbation policy both change distribution concentration, so threshold $\rho$ is comparable only when these conventions are fixed.

## 4. Let the Shortest Cumulative-Mass Prefix Set Indegree

Sort candidate weights in descending order with permutation $\sigma_{i,t}$, and define the cumulative mass of the first $k$ entries:

$$
C_{i,t}(k)
=\sum_{r=1}^{k}q_{i\sigma_{i,t}(r),t},
\qquad C_{i,t}(0)=0.
$$

For threshold $\rho\in(0,1]$, first find the shortest prefix that reaches it:

$$
k^{\rho}_{i,t}
=\min\{k\in\{1,\ldots,d_{i,t}\}\mid C_{i,t}(k)\geq\rho\}.
$$

Then clip this raw budget to the indegree bounds:

$$
k_{i,t}
=\min\!\left(
\bar k_{i,t},
\max\!\left(\underline k_{i,t},k^{\rho}_{i,t}\right)
\right).
$$

A concentrated ranked mass can therefore use a shorter prefix, while a flatter mass can lengthen the prefix within the maximum indegree. “Concentrated” refers specifically to ranked prefix sums, not to an easier environment.

## 5. Maximum-Indegree Truncation and Coverage Deficit

If $k^{\rho}_{i,t}>\bar k_{i,t}$, the maximum indegree truncates the prefix before it reaches the threshold. AB-DyComm records the uncovered mass explicitly as the coverage deficit:

$$
\delta_{i,t}
=\left[\rho-C_{i,t}(k_{i,t})\right]_+
=\max\!\left(0,\rho-C_{i,t}(k_{i,t})\right).
$$

The selected edges reach the cumulative-mass threshold only when $\delta_{i,t}=0$. A low average indegree combined with a large coverage deficit indicates stronger truncation; it cannot be presented as more effective budget allocation.

A useful sufficient condition is

$$
C_{i,t}(\bar k_{i,t})\geq\frac{\bar k_{i,t}}{d_{i,t}}.
$$

Thus, if $\rho\leq\bar k_{i,t}/d_{i,t}$, the threshold is guaranteed to be reachable within the cap.

## 6. Construct a Hard Graph with a Biased Straight-Through Estimator

Once the realised budget is known, the hard adjacency matrix retains only the first $k_{i,t}$ candidate edges:

$$
G^{\mathrm{hard}}_{ij,t}
=
\begin{cases}
1, & j=\sigma_{i,t}(r),\ 1\leq r\leq k_{i,t},\\
0, & \text{otherwise}.
\end{cases}
$$

Messages aggregate over the hard graph’s incoming neighbourhood:

$$
m_t^i
=\sum_{j:G^{\mathrm{hard}}_{ij,t}=1}
\alpha_{ij,t}Wh_t^j.
$$

Sorting, threshold comparison, and variable-cardinality selection are discrete. A straight-through construction may use

$$
\widetilde G_t
=G_t^{\mathrm{hard}}-\operatorname{sg}(Q_t)+Q_t.
$$

Its forward value is the hard graph, while its backward pass uses continuous-weight gradients. <mark>This straight-through estimator is biased.</mark> It ignores the true derivatives of rank swaps and threshold crossings; it is not an exact differentiable form of discrete budget selection.

## 7. Temporal Smoothing, the SAC Interface, and Variable-Indegree Batching

After embedding adjacency matrices into a fixed global node-index space and zeroing invalid rows and columns, temporal smoothing becomes

$$
\mathcal L_{\mathrm{smooth}}
=\lambda_s\left\|\widetilde G_t-\widetilde G_{t-1}\right\|_F^2.
$$

The forward value penalises changes in both membership and indegree, while the backward pass still uses the biased proxy gradient. Actors, Critic, replay buffer, target networks, and temperature optimisation keep the SAC interface, concentrating the controlled change in the budgeting rule.

Variable indegree means that rows cannot be assumed to contain equal numbers of valid edges. A batch can first obtain candidates within the fixed cap $\bar k_{i,t}$, pad their indices to the batch maximum, and use a Boolean validity mask after position $k_{i,t}$. Both message aggregation and edge counting must apply this mask so padding is never counted as communication.

## 8. Six Structural Properties and Their Conditions

Each property below has explicit conditions. None should be quoted independently of the candidate set, realised weights, and tie rule.

| Property | Precise boundary |
| --- | --- |
| Minimal cardinality | The ranked prefix is a minimum-cardinality set reaching $\rho$ only when $\underline k_{i,t}\leq k^\rho_{i,t}\leq\bar k_{i,t}$. |
| Subgraph relation | With identical candidates, realised weights, and tie order, $E_t^{\mathrm{AB}}\subseteq E_t^{\mathrm{fixed}}$. |
| Threshold monotonicity | With weights and bounds fixed, increasing $\rho$ cannot decrease $k_{i,t}$. |
| Distribution concentration | If every prefix sum of one sorted vector is at least that of another, it needs no more edges to reach the same threshold. |
| Fixed Top-k degeneration | When $\underline k_{i,t}=\bar k_{i,t}=\min(k,d_{i,t})$, the method degenerates exactly to fixed Top-k. |
| Conditional permutation equivariance | The hard graph permutes consistently only when shared scoring, candidate masks, states, noise, and tie handling all permute with node labels. |

If deterministic evaluation breaks exact score ties with raw array indices, pointwise permutation equivariance fails on those tie boundaries. Independently resampled exchangeable noise generally supports only a distributional statement.

## 9. Complexity and Evidence Boundaries

If all ordered candidate pairs are scored explicitly, edge scoring remains $\Theta(N_t^2)$. Fully sorting candidates for every receiver costs $O(N_t^2\log N_t)$ directly. Reusing the fixed Top-$\bar k$ candidates and accumulating only within the cap can reduce the sorting range, but it **does not remove full-pair scoring**.

When a global maximum indegree $k_{\max}$ is independent of agent count, the number of active message edges and the subsequent sparse aggregation are bounded by $O(N_tk_{\max})$. This accounting excludes node encoding, full-pair scoring, control signalling, message-byte encoding, and physical-network transmission.

AB-DyComm therefore supports analysis of a budgeting rule and its structural properties. Fewer active edges alone do not demonstrate lower wall-clock latency, energy use, or real bandwidth, and they do not establish improved task return. Those claims require separate measurement. Stating that boundary keeps an auditable graph-selection rule distinct from system effects that are not yet evidenced.
