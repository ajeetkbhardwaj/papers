
# A Mathematical Foundation of Transformers as Circuits

*A first-principles notebook on Elhage, Nanda, Olsson et al., "A Mathematical Framework for Transformer Circuits" (Anthropic, 2021), read with the Oxen.ai "Arxiv Dives" notes.*

**Reading note.** The paper page I can fetch cuts off after the skip-trigram examples. Chapters 0 to 3 and the architecture facts rest on the paper text and the Oxen notes. Chapters 5 and 6 draw on secondary write-ups, and I flag the claims that still need checking against the primary text. Derivations I wrote myself are marked "derivation".

## Plan

0. Introduction: what a circuit is
1. Mathematical prerequisites
2. The transformer as a sum of paths
3. Geometry of the residual stream
4. Zero-layer transformers
5. One-layer transformers
6. Two-layer transformers and induction heads
7. Limits, open problems, and the road to sparse autoencoders

Appendices: notation, worked trace, and glossary.

## 0. Introduction

Transformer language models are capable, but their capabilities are often found after training, not designed in. Mechanistic interpretability tries to reverse-engineer the computation, as a programmer would turn a compiled binary back into readable source. The paper starts with the simplest models, transformers with two layers or fewer, no MLPs, no biases and no LayerNorm.  The aim is to find patterns that carry over to larger models. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

The central move is to re-describe the model in an equivalent form that is easier to read. In that form the residual stream is a linear channel, and each attention head is an independent, additive unit that moves information between tokens. A **circuit** is a path of weight matrices through the model that implements an identifiable behaviour. The notebook builds this from definitions, so that each later claim follows from earlier ones.

## 1. Mathematical prerequisites

### 1.1 Vectors, matrices and linear maps

A matrix $W\in\mathbb{R}^{m\times n}$ is a linear map from $\mathbb{R}^n$ to $\mathbb{R}^m$. Its **rank** is the dimension of its image, and rank is at most $\min(m,n)$. The **singular value decomposition** $W=U\Sigma V^{T}$ gives orthonormal input directions $V$, orthonormal output directions $U$, and non-negative scales $\Sigma$. Only inputs along $V$'s leading directions matter, and only outputs along $U$'s leading directions appear. This is the key tool for Chapter 3.

### 1.2 Softmax

For a vector $s$, $\operatorname{softmax}(s)_j=e^{s_j}/\sum_k e^{s_k}$. It turns scores into non-negative weights summing to 1. In attention it is applied to each row of a score matrix after a causal mask sets future positions to $-\infty$.

### 1.3 Tensor-product notation

Let the input be a matrix $x\in\mathbb{R}^{d\times n}$ with one column per token. Two kinds of linear operation act on it:

- A matrix $W$ acting on each token's vector, $x\mapsto Wx$.
- A matrix $A\in\mathbb{R}^{n\times n}$ mixing across positions, $x\mapsto xA^{T}$.

Write $(A\otimes W)\,x := W\,x\,A^{T}$. The two operations commute, and the **mixed-product property** holds:

$$
(A_1\otimes W_1)(A_2\otimes W_2)=(A_1A_2)\otimes(W_1W_2)
$$

Derivation: $(A_1\otimes W_1)(A_2\otimes W_2)x=W_1W_2\,x\,A_2^{T}A_1^{T}=W_1W_2\,x\,(A_1A_2)^{T}$. This one identity does most of the work in the paper, and it is the standard tool the authors use. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 1.4 What "equivalent re-description" means

Two formulas are equivalent when they give the same output for every input. We regroup the computation to expose structure, and we never approximate. Biases fold in as an extra constant dimension, and LayerNorm can be absorbed up to a variable scale, which is why the paper drops both. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

## 2. The transformer as a sum of paths

### 2.1 Architecture

Let $t$ be the one-hot token matrix. The model is:

$$
x^{0}=W_E\,t,\qquad x^{\ell+1}=x^{\ell}+\sum_{h\in\text{layer }\ell}h(x^{\ell}),\qquad \text{logits}=W_U\,x^{L}
$$

Each layer reads from the stream by a linear projection and writes back by adding a linear projection.  The stream is the original embedding plus every earlier layer's output, and it does no processing itself. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 2.2 One head

A head computes three things:

$$
v_j=W_Vx_j,\qquad r_i=\sum_{j\le i}A_{ij}\,v_j,\qquad h(x)_i=W_O\,r_i
$$

with $A=\operatorname{softmax}^{*}\!\big(x^{T}W_Q^{T}W_K\,x\big)$, where $\operatorname{softmax}^{*}$ is the row-wise softmax with a causal mask and the scale factor folded into the weights. In tensor notation:

$$
h(x)=(A\otimes W_OW_V)\,x=(A\otimes W_{OV})\,x,\qquad W_{OV}=W_OW_V,\quad W_{QK}=W_Q^{T}W_K
$$

Both identities follow from the mixed-product property. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

The consequences, all from the paper:

- $A$ decides where information comes from and goes to. $W_{OV}$ decides what is read and how it is written. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)
- Both $W_{OV}$ and $W_{QK}$ are low-rank, because $d_{\text{head}}<d_{\text{model}}$. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)
- $A$ is the only nonlinear part, so with $A$ frozen a head is linear. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)
- Queries, keys and values are intermediate by-products of these two low-rank products, and they are not the real objects. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 2.3 Heads add

Concatenating head results and applying one big $W_O^{H}$ equals summing per-head outputs:

$$
W_O^{H}\begin{bmatrix}r^{h_1}\\ \vdots\\ r^{h_k}\end{bmatrix}=\sum_i W_O^{h_i}r^{h_i}
$$

So heads run independently and each adds a vector to the stream. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 2.4 Path expansion

Because every layer is "identity plus heads", the product of layers expands into a sum of terms. For two layers:

$$
W_U\Big(\mathrm{Id}+\sum_{h_2}h_2\Big)\Big(\mathrm{Id}+\sum_{h_1}h_1\Big)W_E\,t=W_UW_E\,t+\sum_{h_1}W_Uh_1W_E\,t+\sum_{h_2}W_Uh_2W_E\,t+\sum_{h_1,h_2}W_Uh_2h_1W_E\,t
$$

This is a derivation from the architecture. Each term is a path from the embedding to the logits that passes through a chosen subset of heads. Interpreting a model means understanding the important paths. Path expansion is described in the same terms elsewhere.

## 3. Geometry of the residual stream

### 3.1 No privileged basis

For any orthogonal $R$, replace each read matrix $W_I$ by $W_IR^{T}$ and each write matrix $W_O$ by $RW_O$. The stream becomes $Rx$ and every output is unchanged, since $(W_IR^{T})(Rx)=W_Ix$. This is the paper's point that the stream has no privileged basis because every interaction is linear.  Directions and subspaces carry the meaning, and coordinates do not. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 3.2 Virtual weights

Multiplying a later layer's read matrix by an earlier layer's write matrix, $W_I^{2}W_O^{1}$, measures how much layer 2 reads of what layer 1 wrote. It ignores everything in between, since the stream is additive. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 3.3 Read and write subspaces of a head

Take $W_{OV}=U\Sigma V^{T}$. The leading right singular vectors span the subspace the head reads from the source token. The leading left singular vectors span the subspace it writes to the destination. Because the rank is at most $d_{\text{head}}$, each head touches a small slice of the stream.  Likewise $x_i^{T}W_{QK}x_j$ is a learned, generally asymmetric, low-rank bilinear form between destination and source. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 3.4 Bandwidth and superposition

The stream has far fewer dimensions than the computations around it. One MLP layer has about four times more neurons than the stream has dimensions, and deep in a 50-layer model the ratio reaches about 100.  Tensors in that position are called bottleneck activations, and the authors expect them to be hard to interpret.  Token embeddings also occupy only a small fraction of the dimensions. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

Superposition is the proposed response. Models store more features than dimensions by using almost-orthogonal directions. The interference between features $i$ and $j$ is the off-diagonal entry $(W^{T}W)_{ij}=W_i\cdot W_j$.  Anthropic's toy-model work shows that sparse features can be compressed this way, with a phase change as sparsity changes. [aiwiki](https://aiwiki.ai/wiki/circuit_discovery/edit)

A three-feature example in two dimensions (derivation): place features at $120^{\circ}$, so $w_i\cdot w_j=-\tfrac12$ for $i\ne j$. Projecting on $w_1$ gives $1$ when only feature 1 is active and $-\tfrac12$ when only feature 2 is active. A ReLU with a bias can remove the negative leakage.

### 3.5 Composition as subspace overlap

Head $h_1$ can influence head $h_2$ only if $h_1$'s write subspace overlaps what $h_2$ reads. This is what Chapter 6 measures.

## 4. Zero-layer transformers

With no layers, $T=W_UW_E$. It cannot move information between tokens, so the best it can do is approximate bigram log-likelihoods.  The paper notes a link to Levy and Goldberg (2014), who viewed early word embeddings as factorisations of a log-likelihood matrix.

Row $t$ of $T$ approximates $\log P(\text{next}\mid\text{current}=t)$. Since the rank is at most $d_{\text{model}}$ (derivation from the shapes), $T$ is a low-rank approximation of the full bigram table. $W_U$ is not the inverse of $W_E$, and if it were, the model would only repeat its input.  The bigram table can be read directly from the weights. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

The term $W_UW_E$ appears in every larger model as the direct path.

## 5. One-layer transformers

### 5.1 Path expansion

Applying Chapter 2 with one layer:

$$
T=\mathrm{Id}\otimes W_UW_E\;+\;\sum_{h}A^{h}\otimes\big(W_UW_{OV}^{h}W_E\big)
$$

The first term is the bigram path. Each head adds a **skip-trigram** table, so a one-layer model is an ensemble of a bigram model and skip-trigram models, one per head.  The d2l write-up gives the same $N=1$ expansion of the stream. [github](https://github.com/BrendanJamesLynskey/Circuits_03_Toy_Models_of_Superposition/blob/main/index.html)

### 5.2 Two independent circuits per head

- **QK circuit** $W_E^{T}W_{QK}W_E$: sets attention scores, so it decides where the head looks.
- **OV circuit** $W_UW_{OV}W_E$: sets what attended tokens do to the logits.

Together they define a skip-trigram $[A]\dots[B]\to[C]$. The source $A$, chosen by QK, shifts the probability of output $C$, given by OV, when the head sits at destination $B$.  With attention frozen, the effect is approximately: [github](https://github.com/BrendanJamesLynskey/Circuits_03_Toy_Models_of_Superposition/blob/main/index.html)

$$
\Delta\text{logit}(C)\approx A_{B\to A}\,\big(W_UW_{OV}W_E\big)_{C,A}
$$

This is my shorthand, not the paper's notation.

### 5.3 Examples

The standard example is `keep … in → mind`, where the head attends from "in" back to "keep" and boosts "mind".  Oxen lists Python (`open … , → rb/wb`), HTML and English examples, and heads attending to joiners, to verbs and prepositions, and to capitals and numbers.  Many heads copy, and some are positional.

### 5.4 The skip-trigram bug

Since QK and OV are factored, a head that supports both `keep … in → mind` and `keep … at → bay` also supports the crossed pair `keep … in → bay`.  The framework predicts a specific failure from the shape of the weights.  Later work argues that independent skip-trigrams could be split across heads with rank-1 QK and OV circuits. [transformer-circuits](https://www.transformer-circuits.pub/2022/toy_model/index.html)

### 5.5 Copying

A positive-diagonal OV circuit means "attend to $X$, boost $X$".  That is the simplest form of in-context learning, and Chapter 6 strengthens it.

### 5.6 Limits

The full expanded OV matrix has about 2.5 billion entries for a roughly 50,000-token vocabulary, so it can't be read whole.  Ranked tables of top skip-trigrams give a practical view, using the score `QK.max(0) * OV.max(0) * token_prob ** 0.1`.

## 6. Two-layer transformers and induction heads

### 6.1 Three kinds of composition

A layer-2 head's query, key or value can read what a layer-1 head wrote. These are Q-, K- and V-composition.  Composition greatly raises expressivity. [github](https://github.com/nadeemcite/llm-research-papers/tree/main/089_toy-models-of-superposition)

The layer-2 attention scores are quadratic in the layer-1 stream, so they expand into four terms. Using $x^{1}=(\mathrm{Id}+\sum h_1)x^{0}$:

$$
x^{1T}W_{QK}x^{1}=x^{0T}W_{QK}x^{0}+\underbrace{x^{0T}W_{QK}\textstyle\sum h_1 x^{0}}_{\text{K-comp}}+\underbrace{(\textstyle\sum h_1 x^{0})^{T}W_{QK}x^{0}}_{\text{Q-comp}}+(\textstyle\sum h_1 x^{0})^{T}W_{QK}\textstyle\sum h_1x^{0}
$$

This is derivation, and which cross term is "Q" or "K" depends on the convention for rows and columns.

### 6.2 Virtual heads

By the mixed-product property, a composed path through $h_1$ then $h_2$ is one virtual head:

$$
(A^{h_2}\otimes W_{OV}^{h_2})(A^{h_1}\otimes W_{OV}^{h_1})=(A^{h_2}A^{h_1})\otimes(W_{OV}^{h_2}W_{OV}^{h_1})
$$

This is the paper's virtual-head idea in Chapter 1's notation.  Oxen reports that most layer-0 heads attend to the current, previous or two-back tokens, and most pairs of heads show little composition. [transformer-circuits](https://transformer-circuits.pub/2021/framework/index.html)

### 6.3 Composition scores

Overlap between a write subspace and a read subspace can be computed from weights alone:

$$
\text{score}=\frac{\lVert W_O^{h_1}\,W_{Q/K/V}^{h_2}\rVert_F}{\lVert W_O^{h_1}\rVert_F\,\lVert W_{Q/K/V}^{h_2}\rVert_F}
$$

This metric is credited to Elhage et al. (2021) and Nanda (2022). [ishwarj](https://ishwarj.com/papers/pdf/transformer-circuits.pdf)

### 6.4 The induction circuit

An induction head implements $[A][B]\dots[A]\to[B]$.  It has two parts:

1. A **previous-token head** in layer 1 writes "my previous token was $A$" at each position.
2. An **induction head** in layer 2 uses K-composition to read that, so a current $A$ attends to the position after an earlier $A$. Its OV circuit then copies that position's token. [transformer-circuits](https://www.transformer-circuits.pub/2021/framework/index.html)

K-composition dominates, and a previous-token head composing with the induction head is the backbone.

**Worked trace.** In `… Mr D urs ley … Mr D`, the previous-token head tags `urs` with "previous = D". At the final `D`, the induction head's query matches that tag, attends to `urs`, and copies it. The sequence is my illustration.

### 6.5 Evidence from training

Olsson et al. (2022) report a phase change early in training, when induction heads form and in-context learning improves at the same time.  The in-context learning score is the loss at the 500th token minus the loss at the 50th, and one summary reports a jump from under 0.15 to about 0.4 nats.  The authors say this evidence is indirect, and induction heads need at least two layers because they require composition.

### 6.6 Term importance

Oxen reports that ablating terms shows layer-2 heads matter most.  The method details need checking against the primary text.

## 7. Limits, open problems and the road forward

- **MLPs are opaque.** They hold about two-thirds of parameters and are excluded from the models studied.
- **Superposition.** Bottleneck activations suggest that features overlap in the stream. Anthropic lists building toy models that learn to represent information not in superposition as an open problem.
- **Scale and evidence.** Results come from small models, and the link to in-context learning is correlational.
- **Sparse autoencoders.** "Towards Monosemanticity" applies dictionary learning to extract interpretable features from superposition.  That is the natural follow-up to Chapter 3. [d2l.smola](https://d2l.smola.org/slides/pytorch/chapter_attention/what-attention-computes.html)

Your course connection is partial. The lec-12 transcript recaps earlier lectures on sparse autoencoders and "J-space".  The lectures I could search (12 to 15) cover game theory, debate and weak-to-strong generalisation, not those interpretability topics. The weak-to-strong lecture does use a Hilbert-space projection argument with Pythagoras, which could become an optional geometry box.

## Appendices

**A. Notation.** $W_E,W_U$: embedding and unembedding. $W_Q,W_K,W_V,W_O$: head matrices. $W_{QK}=W_Q^{T}W_K$. $W_{OV}=W_OW_V$. $A$: attention pattern, rows are destinations. $\otimes$: the token-position and vector-space product of Chapter 1.

**B. Memory ledger.**

| Chapter | Core claim                                                                           |
| ------- | ------------------------------------------------------------------------------------ |
| 1       | $(A_1\otimes W_1)(A_2\otimes W_2)=A_1A_2\otimes W_1W_2$                            |
| 2       | Output is a sum over paths; heads are additive                                       |
| 3       | No privileged basis; read/write subspaces from SVD; superposition limits readability |
| 4       | $T=W_UW_E$ gives bigrams                                                           |
| 5       | One layer is bigram plus one skip-trigram table per head, with the skip-trigram bug  |
| 6       | Induction head is a previous-token head plus K-composition                           |
| 7       | MLPs and superposition are open; sparse autoencoders follow                          |

**C. Glossary.** Residual stream, virtual weights, QK circuit, OV circuit, skip-trigram, composition, virtual head, induction head, superposition, interference.

**Unverified.** The paper's exact formulas in its one-layer and two-layer sections, its composition-score definition, its term-importance method, and its appendix. Everything marked "derivation" is mine and follows from the definitions above.

Tell me whether to turn this into a PDF, and whether to add the weak-to-strong geometry box.
