---
title: "从 Token 到生成：多模态大模型架构原理与 PyTorch 实现"
description: "从视觉 Token、Projector 与 Q-Former，到 CLIP、LLaVA、BLIP-2 和统一 Token 架构，拆解多模态大模型的核心模块、训练目标与 PyTorch 实现。"
published: 2026-08-01
tags: ["Transformer", "ViT", "CLIP", "LLaVA", "BLIP-2", "Q-Former"]
featured: false
readingTime: "8 分钟"
lang: zh-CN
translationKey: multimodal-model-architecture
---

## 摘要

多模态大模型的核心任务是将图像、文本、音频、视频等不同模态转换为统一的
Token 表示，并利用 Transformer 建立跨模态语义关系。

整体流程：

```text
原始模态
 ↓
模态编码器
 ↓
模态 Token
 ↓
Projector / Q-Former
 ↓
统一隐藏空间
 ↓
Decoder-only LLM
 ↓
生成结果
```

![多模态大模型总体架构细节图](/images/blog/multimodal-model-architecture-overview.png)

## 1. 图像 Token 化

Vision Transformer 首先将图片划分为 Patch：

$$
N=\frac{H}{P}\times\frac{W}{P}
$$

例如：

- 图像：224×224
- Patch：16×16

得到：

$$
14\times14=196
$$

个视觉 Token。

PyTorch:

```python
patch_embedding = nn.Conv2d(
    3,
    768,
    kernel_size=16,
    stride=16
)
```

输入：

```text
[B,3,224,224]
```

输出：

```text
[B,196,768]
```

## 2. Vision Transformer

Self Attention：

$$
Attention(Q,K,V)
=
softmax
(
\frac{QK^T}{\sqrt{d_k}}
)V
$$

作用：

- 建立 Patch 间关系
- 提取物体语义
- 建模空间结构

## 3. Projector

视觉编码器和语言模型通常维度不同。

例如：

```text
Vision Encoder:
[B,576,1024]

LLM:
[B,L,4096]
```

需要映射：

$$
Z_v=W H_v+b
$$

代码：

```python
projector = nn.Linear(
    1024,
    4096
)
```

LLaVA 使用类似结构：

```text
Image Encoder
      ↓
Projector
      ↓
LLM
```

## 4. Q-Former

BLIP-2 使用 Query Transformer 压缩视觉 Token：

```text
576 visual tokens
        ↓
32 query tokens
        ↓
LLM
```

Cross Attention：

$$
Attention(Q,K,V)
=
softmax
(
\frac{QK^T}{\sqrt d}
)V
$$

## 5. 多模态融合

最终输入：

$$
X=
E_{content}
+
E_{position}
+
E_{modality}
$$

包括：

- 内容 Embedding
- 位置 Embedding
- 模态 Embedding

## 6. Decoder-only LLM

训练目标：

$$
P(y|x)
=
\prod_tP(y_t|x,y_{<t})
$$

使用 causal mask：

```text
当前 Token
只能看到历史 Token
不能看到未来答案
```

## 7. 训练损失

语言建模损失：

$$
L_{LM}
=
-\sum_t logP(y_t|x,y_{<t})
$$

指令微调中：

```text
用户输入:
label=-100

助手回答:
计算loss
```

## 8. CLIP 双塔

结构：

```text
Image Encoder
      ↓
Image Embedding

Text Encoder
      ↓
Text Embedding

      ↓

Contrastive Learning
```

相似度：

$$
S_{ij}
=
\frac{z_i^Tz_j}{\tau}
$$

适用于：

- 图文检索
- 零样本分类
- Embedding 搜索

## 9. 音频和视频扩展

音频：

```text
Waveform
 ↓
STFT
 ↓
Spectrogram
 ↓
Audio Encoder
 ↓
LLM
```

视频：

```text
Frame
 ↓
Spatial Encoder
 ↓
Temporal Encoder
 ↓
LLM
```

## 10. 主流架构比较

| 架构 | 特点 |
| --- | --- |
| CLIP | 双塔对齐 |
| LLaVA | Projector 连接 LLM |
| BLIP-2 | Q-Former 压缩视觉 |
| Flamingo | Cross Attention 融合 |
| 统一 Token 模型 | 所有模态统一建模 |

![主流多模态模型架构路线对比图](/images/blog/multimodal-model-architecture-comparison.png)

## 总结

多模态模型可以抽象为：

```text
原始数据
 ↓
Encoder
 ↓
Token
 ↓
Alignment
 ↓
Transformer
 ↓
Generation
```

理解 Token 化、跨模态对齐、Transformer
融合和训练目标，就掌握了现代多模态大模型的核心架构。
