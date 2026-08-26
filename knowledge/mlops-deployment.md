# MLOps and Model Deployment

## Overview
MLOps (Machine Learning Operations) applies DevOps principles to ML systems. It covers the full lifecycle: data management, model training, evaluation, deployment, monitoring, and retraining. The goal is reliable, reproducible, and scalable ML in production.

## ML System Lifecycle
1. **Data collection and labeling**
2. **Feature engineering and storage**
3. **Model training and experimentation**
4. **Evaluation and validation**
5. **Deployment (serving)**
6. **Monitoring and observability**
7. **Retraining and updating**

## Deployment Patterns

### Batch Inference
- Process data periodically (hourly, daily)
- Results stored in database/cache
- Best for: recommendations, reports, non-real-time predictions
- Simple to implement, easy to monitor

### Real-Time Inference (Online Serving)
- Model responds to individual requests on-demand
- Low latency requirements (< 100ms typically)
- Best for: chatbots, fraud detection, search ranking
- Requires: model serving infrastructure, autoscaling

### Edge Deployment
- Model runs on device (phone, IoT, browser)
- No network latency, works offline
- Requires: small models, quantization, ONNX/TFLite
- Best for: on-device AI features, privacy-sensitive applications

### Streaming Inference
- Process continuous data streams
- Best for: real-time anomaly detection, live video analysis
- Frameworks: Kafka + model serving, Flink

## Model Serving Infrastructure

| Tool | Best For |
|------|----------|
| vLLM | LLM serving (high throughput) |
| TensorRT | NVIDIA GPU optimization |
| Triton Inference Server | Multi-model, multi-framework |
| BentoML | Python-native model packaging |
| Seldon | Kubernetes-native ML serving |
| SageMaker | Managed AWS deployment |
| Vertex AI | Managed Google Cloud deployment |
| Replicate | Simple API deployment |

## Experiment Tracking
Track hyperparameters, metrics, and artifacts across runs:
- **MLflow:** Open-source, popular
- **Weights & Biases (W&B):** Cloud-first, best visualization
- **Neptune:** Team collaboration focus
- **ClearML:** Open-source alternative
- **DVC:** Version control for data and models

## CI/CD for ML
- **Code CI/CD:** Standard (GitHub Actions, GitLab CI)
- **Data validation:** Check schema, statistics, drift
- **Model validation:** Automated evaluation pipeline before deployment
- **Shadow deployment:** Run new model alongside old, compare outputs
- **Canary deployment:** Route small percentage of traffic to new model

## Monitoring in Production
- **Data drift:** Input distribution changes over time
- **Model drift:** Prediction quality degrades
- **Latency and throughput:** Performance SLAs
- **Error rates:** Failed predictions, timeouts
- **Feature store freshness:** Are features up-to-date?

## Key Practices
1. **Version everything:** Data, code, models, configs
2. **Automate evaluation:** Run benchmarks before every deployment
3. **Monitor continuously:** Detect drift early
4. **Gradual rollout:** Canary/shadow before full deployment
5. **Rollback capability:** Quick revert if issues arise
6. **Infrastructure as Code:** Reproducible environments
7. **Feature stores:** Centralized feature computation and serving
