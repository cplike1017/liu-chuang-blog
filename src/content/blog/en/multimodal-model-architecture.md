---
title: "From Tokens to Generation: Multimodal Model Architectures and PyTorch Implementations"
description: "From visual tokens, projectors, and Q-Former to CLIP, LLaVA, BLIP-2, and unified-token designs: core modules, training objectives, and PyTorch implementations."
published: 2026-08-01
tags: ["Transformer", "ViT", "CLIP", "LLaVA", "BLIP-2", "Q-Former"]
featured: false
readingTime: "8 min"
lang: en
translationKey: multimodal-model-architecture
---

## Summary

The central task of a multimodal large model is to transform images, text, audio, video, and other modalities into compatible token representations, then use a Transformer to model cross-modal semantic relationships.

The overall flow is:

```text
Raw modality
 ↓
Modality encoder
 ↓
Modality tokens
 ↓
Projector / Q-Former
 ↓
Shared hidden space
 ↓
Decoder-only LLM
 ↓
Generated output
```

![Detailed overview of a multimodal large-model architecture](/images/blog/multimodal-model-architecture-overview.png)

## 1. Image Tokenisation

A Vision Transformer first divides an image into patches:

$$
N=\frac{H}{P}\times\frac{W}{P}
$$

For example:

- image size: 224×224;
- patch size: 16×16.

The result is

$$
14\times14=196
$$

visual tokens.

PyTorch:

```python
patch_embedding = nn.Conv2d(
    3,
    768,
    kernel_size=16,
    stride=16
)
```

Input:

```text
[B,3,224,224]
```

Output:

```text
[B,196,768]
```

## 2. Vision Transformer

Self-attention is

$$
Attention(Q,K,V)
=
softmax
(
\frac{QK^T}{\sqrt{d_k}}
)V
$$

It provides:

- relationships between patches;
- object-level semantics;
- spatial structure.

## 3. Projector

The vision encoder and language model commonly use different hidden widths.

For example:

```text
Vision Encoder:
[B,576,1024]

LLM:
[B,L,4096]
```

A learned projection maps between them:

$$
Z_v=W H_v+b
$$

Code:

```python
projector = nn.Linear(
    1024,
    4096
)
```

LLaVA follows a related pattern:

```text
Image Encoder
      ↓
Projector
      ↓
LLM
```

## 4. Q-Former

BLIP-2 uses a Query Transformer to compress visual tokens:

```text
576 visual tokens
        ↓
32 query tokens
        ↓
LLM
```

Cross-attention is

$$
Attention(Q,K,V)
=
softmax
(
\frac{QK^T}{\sqrt d}
)V
$$

## 5. Multimodal Fusion

The final input can be written as

$$
X=
E_{content}
+
E_{position}
+
E_{modality}
$$

It combines:

- content embeddings;
- positional embeddings;
- modality embeddings.

## 6. Decoder-Only LLM

The training objective is

$$
P(y|x)
=
\prod_tP(y_t|x,y_{<t})
$$

A causal mask ensures that

```text
the current token
can see historical tokens
but cannot see future answers
```

## 7. Training Loss

Language-model loss is

$$
L_{LM}=-\sum_t \log P(y_t\mid x,y_{<t})
$$

During instruction tuning:

```text
User input:
label=-100

Assistant answer:
included in the loss
```

## 8. CLIP Dual Towers

The architecture is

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

Similarity is

$$
S_{ij}
=
\frac{z_i^Tz_j}{\tau}
$$

Typical uses include:

- image-text retrieval;
- zero-shot classification;
- embedding search.

## 9. Audio and Video Extensions

Audio:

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

Video:

```text
Frame
 ↓
Spatial Encoder
 ↓
Temporal Encoder
 ↓
LLM
```

## 10. Comparison of Mainstream Architectures

| Architecture | Main characteristic |
| --- | --- |
| CLIP | Dual-tower alignment |
| LLaVA | Projector connects vision encoder to LLM |
| BLIP-2 | Q-Former compresses visual tokens |
| Flamingo | Cross-attention fusion |
| Unified-token model | All modalities share one token space |

![Comparison of mainstream multimodal model architectures](/images/blog/multimodal-model-architecture-comparison.png)

## Conclusion

A multimodal model can be abstracted as

```text
Raw data
 ↓
Encoder
 ↓
Tokens
 ↓
Alignment
 ↓
Transformer
 ↓
Generation
```

Understanding tokenisation, cross-modal alignment, Transformer fusion, and the training objective provides the foundation for reasoning about modern multimodal large-model architectures.
