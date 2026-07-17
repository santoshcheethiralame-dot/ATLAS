# Deep Learning — Detailed Notes

Beginner-friendly study notes for the Deep Learning track — written like a patient teacher, assuming
you've done the ML fundamentals first. One file per topic, mapped 1:1 to the app's
`categorizedDLContent.js` sections. Each note carries: plain-language intuition + analogies → the math
explained in words → code → gotchas → "check your understanding" quiz + hands-on exercises.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Introduction to Deep Learning](01-introduction-to-deep-learning.md) | What DL is, automatic feature learning, why it exploded (data+GPU+algorithms), when NOT to use it, the architecture map |
| 02 | [Artificial Neural Networks (ANNs)](02-artificial-neural-networks.md) | The neuron, forward propagation, activation functions, loss, **backpropagation**, optimizers (Adam), vanishing gradients, dropout/batch-norm |
| 03 | [Convolutional Neural Networks (CNNs)](03-convolutional-neural-networks.md) | Why ANNs fail on images, convolution/filters, pooling, the CNN architecture, data augmentation, transfer learning |
| 04 | [Recurrent Neural Networks (RNNs)](04-recurrent-neural-networks.md) | Sequences & memory, hidden state, RNN types, BPTT, the long-term forgetting problem, bidirectional RNNs |
| 05 | [LSTMs and GRUs](05-lstms-and-grus.md) | The cell-state "conveyor belt", forget/input/output gates, GRU, LSTM vs GRU, stacking & bidirectional |
| 06 | [Encoder-Decoder Architecture](06-encoder-decoder-architecture.md) | Seq2Seq, context vector & the bottleneck, **attention** (the bridge to Transformers) |
| 07 | [Transformers](07-transformers.md) | Self-attention (Q/K/V), scaled dot-product, multi-head attention, positional encoding, the architecture, BERT vs GPT |
| 08 | [Natural Language Processing](08-natural-language-processing.md) | Text preprocessing, Bag-of-Words/TF-IDF, **word embeddings** (Word2Vec, king−man+woman≈queen), the NLP pipeline |

**Recurring threads across the track:** automatic feature learning · the universal forward→loss→
backprop→update loop · attention as the turning point · transfer learning as the modern workflow.
