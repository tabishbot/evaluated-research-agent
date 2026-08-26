# Computer Vision

## Overview
Computer vision enables computers to interpret and understand visual information from images and videos. Deep learning, particularly CNNs and vision transformers, has driven enormous progress since 2012.

## Core Tasks

### Image Classification
Assign a label to an entire image (cat, dog, car, etc.). ImageNet challenge drove early deep learning breakthroughs.

### Object Detection
Locate and classify multiple objects in an image with bounding boxes.
- **Two-stage:** Region proposal → classification (Faster R-CNN)
- **One-stage:** Direct prediction (YOLO, SSD, DETR)
- YOLO (You Only Look Once) is the most popular real-time detector

### Semantic Segmentation
Label every pixel with a class. Used in autonomous driving, medical imaging.
- Models: U-Net, DeepLab, SegFormer, SAM (Segment Anything)

### Instance Segmentation
Like semantic segmentation but distinguishes individual instances of the same class.
- Models: Mask R-CNN, YOLACT, SAM 2

### Pose Estimation
Detect human body keypoints (joints, facial landmarks).
- Models: OpenPose, MediaPipe, ViTPose

## Key Architectures

### CNN Era
| Architecture | Year | Innovation |
|-------------|------|-----------|
| AlexNet | 2012 | First deep CNN to win ImageNet |
| VGG | 2014 | Simple 3×3 conv stacking |
| GoogLeNet/Inception | 2014 | Multi-scale convolutions |
| ResNet | 2015 | Residual connections (very deep networks) |
| EfficientNet | 2019 | Compound scaling |

### Vision Transformer Era
| Architecture | Year | Innovation |
|-------------|------|-----------|
| ViT | 2020 | Patch-based transformer for images |
| DeiT | 2021 | Data-efficient ViT training |
| Swin Transformer | 2021 | Hierarchical window attention |
| DINO/DINOv2 | 2023 | Self-supervised vision features |
| SAM | 2023 | Foundation model for segmentation |

## Multimodal Vision-Language Models
- **CLIP:** Contrastive learning between images and text (zero-shot classification)
- **BLIP-2:** Image captioning and VQA
- **GPT-4V/4o:** Integrated vision in conversational AI
- **Gemini:** Native multimodal (images, video, text together)
- **LLaVA:** Open-source vision-language model

## Data Augmentation
Critical for training with limited data:
- Geometric: rotation, flipping, cropping, scaling
- Color: brightness, contrast, saturation, hue jitter
- Advanced: CutMix, MixUp, AutoAugment, RandAugment
- Synthetic: Generative models for data expansion

## Applications
- Autonomous vehicles (detection, segmentation, depth)
- Medical imaging (X-ray analysis, tumor detection)
- Manufacturing (quality inspection, defect detection)
- Surveillance and security (face recognition, anomaly)
- Agriculture (crop monitoring, disease detection)
- Retail (visual search, inventory management)
