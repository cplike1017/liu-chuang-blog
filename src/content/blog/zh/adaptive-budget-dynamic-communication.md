---
title: "从固定 Top-k 到自适应预算：AB-DyComm 如何按累计关系质量选择通信边"
description: "拆解 AB-DyComm 的累计质量预算、覆盖缺口、硬图直通估计、方法性质与复杂度边界。"
published: 2026-08-01
tags: ["MARL", "AB-DyComm", "Dynamic Graph", "Adaptive Budget"]
featured: true
readingTime: "10 分钟"
lang: zh-CN
translationKey: adaptive-budget-dynamic-communication
---

DyComm-SAC 已经能够随状态改变通信边成员，但它仍为每个接收端保留预设数量的邻居。AB-DyComm（Adaptive-Budget Dynamic Communication）进一步把“当前选择谁”与“当前需要多少条边”分开：最大入度继续给出结构上限，实际入度则由当前关系得分的分布决定。

本文只讨论 AB-DyComm 的方法定义、结构性质、实现接口与复杂度口径。关系得分是模型内部的选择信号，不能直接解释为因果重要性、环境难度或真实通信收益。

## 1. 固定 Top-k：边成员动态，预算仍然固定

对于接收端 $i$，固定 Top-k 会从当前候选发送端中保留分数最高的 $k$ 条边。边成员能够随状态和时刻改变，但候选规模不变时，实际入度仍由预设的 $k$ 决定。

当分数集中在少数发送端时，固定预算可能继续保留低排序边；当分数较平坦时，同一预算又可能截断多个接近的候选关系。AB-DyComm 不把这种现象解释为任务难度变化，而只问一个可审计的问题：**在固定最大入度内，需要多少条排序前缀边才能覆盖指定比例的归一化关系质量？**

## 2. 有效候选集、预算上下界与总体框架

记时刻 $t$ 的有效智能体集合为 $\mathcal I_t$。对接收端 $i$，屏蔽自环、死亡或离场节点后的候选发送端为

$$
\mathcal C_{i,t}
=\{j\in\mathcal I_t\mid j\neq i,\ m^{\mathrm{alive}}_{j,t}=1\},
\qquad d_{i,t}=|\mathcal C_{i,t}|.
$$

若 $d_{i,t}=0$，实际入度直接取零。否则，用 $\underline k_{i,t}$ 与 $\bar k_{i,t}$ 分别约束最小和最大入度：

$$
\underline k_{i,t}=\min(k_{\min},d_{i,t}),
\qquad
\bar k_{i,t}
=\min\!\left(d_{i,t},
\max\!\left(\underline k_{i,t},\left\lceil s d_{i,t}\right\rceil\right)\right).
$$

其中 $s$ 是固定基线的保留比例。$\bar k_{i,t}$ 继承原 Top-k 的计算上界，$\underline k_{i,t}$ 保留最低通信需求；自适应规则只在二者之间分配实际预算。

<figure>
  <a href="/images/research/ab-dycomm-framework.svg" target="_blank" rel="noreferrer">
    <img src="/images/research/ab-dycomm-framework.svg" alt="AB-DyComm 自适应预算动态图生成器、分散 Actor、中心化 Critic 与 SAC 更新总体框架" />
  </a>
  <figcaption>AB-DyComm 总体框架。点击图片可在新标签页查看论文原始 SVG。</figcaption>
</figure>

总体结构保留 DyComm-SAC 的边打分器、图消息聚合、分散 Actor、中心化 Critic 与 SAC 主体，只把固定基数选择替换成累计质量选择。

## 3. 按接收端归一化关系得分

对有向边 $j\rightarrow i$，共享打分器给出

$$
\ell_{ij,t}=f_{\mathrm{score}}(h_t^i,h_t^j).
$$

若训练时使用 Gumbel 扰动，则

$$
z_{ij,t}=\frac{\ell_{ij,t}+g_{ij,t}}{\tau_b},
\qquad
q_{ij,t}
=\frac{\exp(z_{ij,t})}
{\sum_{r\in\mathcal C_{i,t}}\exp(z_{ir,t})}.
$$

归一化沿接收端的候选发送端进行，因此

$$
\sum_{j\in\mathcal C_{i,t}}q_{ij,t}=1.
$$

$q_{ij,t}$ 表示当前表征下的相对选择偏好。温度 $\tau_b$ 与是否加入随机扰动都会改变分布浓度，所以阈值 $\rho$ 只有在这些口径固定时才可比较。

## 4. 最短累计质量前缀决定实际入度

把候选权重按降序排列，记排列为 $\sigma_{i,t}$，并定义排序前 $k$ 项的累计质量：

$$
C_{i,t}(k)
=\sum_{r=1}^{k}q_{i\sigma_{i,t}(r),t},
\qquad C_{i,t}(0)=0.
$$

给定阈值 $\rho\in(0,1]$，首先找到达到阈值的最短前缀：

$$
k^{\rho}_{i,t}
=\min\{k\in\{1,\ldots,d_{i,t}\}\mid C_{i,t}(k)\geq\rho\}.
$$

再把它裁剪到预算上下界内：

$$
k_{i,t}
=\min\!\left(
\bar k_{i,t},
\max\!\left(\underline k_{i,t},k^{\rho}_{i,t}\right)
\right).
$$

因此，排序质量集中时可能用更短的前缀；排序质量平坦时，前缀会在最大入度允许的范围内变长。这里的“集中”专指权重前缀和，不代表环境更简单。

## 5. 最大入度截断与覆盖缺口

若 $k^{\rho}_{i,t}>\bar k_{i,t}$，最大入度会在达到阈值前截断前缀。AB-DyComm 用覆盖缺口显式记录未覆盖质量：

$$
\delta_{i,t}
=\left[\rho-C_{i,t}(k_{i,t})\right]_+
=\max\!\left(0,\rho-C_{i,t}(k_{i,t})\right).
$$

只有 $\delta_{i,t}=0$ 时，才能说当前选择达到了累计质量阈值。平均入度较低但覆盖缺口较大，只说明上限发生了更强截断，不能被包装成更有效的预算分配。

一个便于审计的充分条件是

$$
C_{i,t}(\bar k_{i,t})\geq\frac{\bar k_{i,t}}{d_{i,t}}.
$$

因此，当 $\rho\leq\bar k_{i,t}/d_{i,t}$ 时，阈值必能在最大入度内达到。

## 6. 硬通信图与有偏直通估计

实际预算确定后，硬邻接矩阵只保留排序前 $k_{i,t}$ 条候选边：

$$
G^{\mathrm{hard}}_{ij,t}
=
\begin{cases}
1, & j=\sigma_{i,t}(r),\ 1\leq r\leq k_{i,t},\\
0, & \text{其他情况}.
\end{cases}
$$

消息在硬图的入邻域内聚合：

$$
m_t^i
=\sum_{j:G^{\mathrm{hard}}_{ij,t}=1}
\alpha_{ij,t}Wh_t^j.
$$

排序、阈值判断和可变基数选择都是离散操作。若使用直通估计，可构造

$$
\widetilde G_t
=G_t^{\mathrm{hard}}-\operatorname{sg}(Q_t)+Q_t.
$$

它的前向值是硬图，反向传播使用连续权重的梯度。<mark>该直通估计是有偏代理</mark>：它忽略排序交换与阈值跨越的真实导数，不是离散预算选择的精确可微化。

## 7. 时间平滑、SAC 接口与可变入度批处理

把邻接矩阵嵌入固定的全局节点索引空间，并将无效节点的行列置零后，时间平滑项可写为

$$
\mathcal L_{\mathrm{smooth}}
=\lambda_s\left\|\widetilde G_t-\widetilde G_{t-1}\right\|_F^2.
$$

前向计算惩罚边成员切换和入度变化，反向计算仍使用有偏代理梯度。Actor、Critic、经验回放、目标网络和温度优化继续沿用 SAC 接口，因此受控变化集中在预算规则。

可变入度不能假设每一行都有相同数量的有效边。批处理时可先取得固定上限 $\bar k_{i,t}$ 内的候选，把索引填充到批内最大长度，再用布尔有效位屏蔽 $k_{i,t}$ 之后的填充位置。消息聚合与边数统计都必须使用该掩码，避免把填充元素当成通信边。

## 8. 六项方法性质以及成立条件

下列性质都带有明确条件，不能脱离候选集、权重和并列规则单独引用。

| 性质 | 精确边界 |
| --- | --- |
| 最小基数 | 仅当 $\underline k_{i,t}\leq k^\rho_{i,t}\leq\bar k_{i,t}$ 时，排序前缀才是达到 $\rho$ 的最小基数集合。 |
| 子图关系 | 候选集、实现权重与并列次序相同时，$E_t^{\mathrm{AB}}\subseteq E_t^{\mathrm{fixed}}$。 |
| 阈值单调性 | 固定权重和上下界时，$\rho$ 增大不会使 $k_{i,t}$ 减小。 |
| 分布集中性 | 若一个降序权重向量的每个前缀和都不小于另一个，它达到同一阈值所需的边数不更多。 |
| 固定 Top-k 退化 | 当 $\underline k_{i,t}=\bar k_{i,t}=\min(k,d_{i,t})$ 时，方法严格退化为固定 Top-k。 |
| 条件置换等变性 | 共享打分器、候选掩码、状态、噪声和并列规则都随节点同步重排时，硬图才同步重排。 |

若确定性评测直接用原数组下标打破完全相同的分数，并列边界处的逐点置换等变性会失效；独立重采样交换对称噪声时，一般只能得到分布意义上的结论。

## 9. 复杂度和证据边界

若显式计算所有有序候选对，边打分阶段仍是 $\Theta(N_t^2)$；每个接收端完整排序的直接实现为 $O(N_t^2\log N_t)$。复用固定 Top-$\bar k$ 候选并在上限内计算累计和，可以减少排序范围，但**不会消除全候选打分**。

存在与智能体规模无关的全局最大入度 $k_{\max}$ 时，真正激活的消息边与稀疏邻域聚合量上界为 $O(N_tk_{\max})$。这个口径不包括节点编码、全对打分、控制信令、消息字节编码或物理网络传输。

因此，AB-DyComm 当前能够支持的是预算规则与结构性质的分析。激活边变少本身不能证明墙钟时延、能耗或真实带宽下降，也不能证明任务回报得到改善；这些结论都需要独立测量。方法边界写清楚，才不会把一个可审计的图选择规则夸大成尚无证据支持的系统效果。
