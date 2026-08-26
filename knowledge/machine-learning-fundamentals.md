# Machine Learning Fundamentals

## Overview
Machine learning is a subset of AI where systems learn patterns from data to make predictions or decisions without being explicitly programmed for each case. The system improves with experience (more data or better algorithms).

## Types of Machine Learning

### Supervised Learning
Learn from labeled examples (input → output pairs):
- **Classification:** Predict categories (spam/not spam, cat/dog)
- **Regression:** Predict continuous values (price, temperature)
- Algorithms: Linear regression, decision trees, random forest, SVM, neural networks

### Unsupervised Learning
Find patterns in unlabeled data:
- **Clustering:** Group similar items (K-means, DBSCAN, hierarchical)
- **Dimensionality reduction:** Compress features (PCA, t-SNE, UMAP)
- **Anomaly detection:** Find outliers (Isolation Forest, autoencoders)

### Self-Supervised Learning
Create labels from the data itself:
- Next-token prediction (GPT)
- Masked language modeling (BERT)
- Contrastive learning (CLIP, SimCLR)
- Most modern AI uses this paradigm

### Reinforcement Learning
Learn through trial and error with reward signals (covered in separate doc).

## Key Concepts

### Bias-Variance Trade-off
- **Bias:** Error from oversimplified model (underfitting)
- **Variance:** Error from over-complex model (overfitting)
- Goal: Find the sweet spot between bias and variance

### Overfitting and Underfitting
- **Overfitting:** Model memorizes training data, fails on new data
- **Underfitting:** Model too simple to capture patterns
- Solutions: Regularization, more data, cross-validation, dropout

### Train/Validation/Test Split
- **Training set (70-80%):** Model learns from this
- **Validation set (10-15%):** Tune hyperparameters, architecture decisions
- **Test set (10-15%):** Final evaluation (never used during development)

### Cross-Validation
- K-fold: Split data into K parts, train on K-1, validate on 1, repeat K times
- More reliable performance estimate than single train/test split

## Evaluation Metrics

### Classification
- **Accuracy:** Correct predictions / total (misleading with imbalanced classes)
- **Precision:** True positives / predicted positives (how many predicted positives are correct)
- **Recall:** True positives / actual positives (how many actual positives were found)
- **F1 Score:** Harmonic mean of precision and recall
- **AUC-ROC:** Area under the receiver operating characteristic curve

### Regression
- **MSE:** Mean Squared Error (penalizes large errors)
- **MAE:** Mean Absolute Error (robust to outliers)
- **R²:** Coefficient of determination (explained variance)
- **RMSE:** Root Mean Squared Error (same units as target)

## Feature Engineering
- **Normalization:** Scale features to [0,1] or standard normal
- **One-hot encoding:** Convert categorical to binary columns
- **Feature selection:** Remove irrelevant features (improves speed, reduces overfitting)
- **Feature extraction:** Create new features from existing ones

## Common Pitfalls
- Data leakage: Test data information leaks into training
- Class imbalance: One class dominates (use SMOTE, class weights, or F1 metric)
- Not shuffling time-series data correctly
- Using accuracy on imbalanced datasets
- Optimizing wrong metric for the business problem
