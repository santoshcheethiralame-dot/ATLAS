# Machine Learning — Detailed Notes

Beginner-friendly study notes for the ML track — written like a patient teacher, assuming zero
prior knowledge. One file per topic, mapped 1:1 to the app's `categorizedMLContent.js` sections.
Each note carries: plain-language intuition + analogies → the math explained in words → code →
gotchas → "check your understanding" quiz + hands-on exercises.

| # | Topic | Covers |
|---|-------|--------|
| 01 | [Introduction to Machine Learning](01-introduction-to-machine-learning.md) | What ML is, AI/ML/DL, learning types, batch/online, instance/model-based, MLDLC, framing, vocabulary, tooling |
| 02 | [Data Preprocessing](02-data-preprocessing.md) | Ingestion, EDA, missing-data mechanisms & imputation, outliers, scaling, transforms, encoding, pipelines, leakage |
| 03 | [Regression Techniques](03-regression-techniques.md) | OLS derivation, gradient descent (batch/SGD/mini-batch), normal equation, polynomial, bias–variance, Ridge/Lasso/ElasticNet, metrics |
| 04 | [Classification Techniques](04-classification-techniques.md) | Logistic regression (sigmoid, log-loss/MLE), softmax, decision trees (entropy/gini/info-gain), confusion matrix, precision/recall/F1, ROC/PR |
| 05 | [Clustering, SVM & k-NN](05-clustering-and-instance-methods.md) | k-means, hierarchical, DBSCAN; SVM margin/soft-margin/kernel trick; k-NN |
| 06 | [Dimensionality Reduction](06-dimensionality-reduction.md) | Curse of dimensionality, PCA derivation (covariance → eigenvectors), explained variance, t-SNE/UMAP/LDA |
| 07 | [Model Evaluation & Tuning](07-model-evaluation-and-tuning.md) | Train/val/test, cross-validation variants, Grid/Random search, nested CV, learning curves, OOB, feature importance |
| 08 | [Feature Selection & Engineering](08-feature-selection-and-engineering.md) | Feature construction/interactions, filter/wrapper/embedded selection, selection leakage |
| 09 | [Ensemble Learning](09-ensemble-learning.md) | Voting, bagging/Random Forest, boosting (AdaBoost/Gradient Boosting/XGBoost), stacking, bagging-vs-boosting |

**Recurring threads across the track:** bias–variance trade-off · data leakage discipline ·
metric-fits-the-cost · scikit-learn Pipeline + CV for honest, reproducible work.
