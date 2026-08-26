# Diffusion Models

## Overview
Diffusion models are generative AI models that learn to create data by reversing a gradual noising process. They start with random noise and iteratively denoise it into a coherent output (image, audio, video). They currently produce the highest-quality image generation results.

## How They Work

### Forward Process (Adding Noise)
Gradually add Gaussian noise to data over T timesteps until it becomes pure noise. This is fixed (not learned).

### Reverse Process (Denoising)
Learn a neural network that predicts and removes noise at each step. Starting from random noise, iteratively denoise to generate new data.

### Training Objective
The model learns to predict the noise added at each timestep:
- Sample a random timestep t
- Add noise to a training image at that timestep
- Train the model to predict the added noise
- Loss = MSE between predicted and actual noise

## Key Architectures

### U-Net
Traditional backbone for diffusion models:
- Encoder-decoder with skip connections
- Processes the noisy image at each denoising step
- Used in Stable Diffusion 1.x, DALL-E 2

### DiT (Diffusion Transformer)
- Replaces U-Net with a transformer
- Scales better with compute
- Used in Stable Diffusion 3, FLUX, Sora

## Conditioning Mechanisms

### Text Conditioning
- Encode text prompt with CLIP or T5 encoder
- Inject into the denoising network via cross-attention
- Enables text-to-image generation

### Classifier-Free Guidance (CFG)
- Train with and without conditioning (randomly drop condition)
- At inference: output = unconditional + scale × (conditional - unconditional)
- Higher guidance scale = more adherence to prompt, less diversity

## Major Models

| Model | Company | Type | Notes |
|-------|---------|------|-------|
| DALL-E 3 | OpenAI | Text-to-image | Integrated with ChatGPT |
| Midjourney v6 | Midjourney | Text-to-image | Highest aesthetic quality |
| Stable Diffusion 3 | Stability AI | Text-to-image | Open-source, DiT-based |
| FLUX | Black Forest Labs | Text-to-image | High quality open model |
| Imagen 3 | Google | Text-to-image | Integrated with Gemini |
| Sora | OpenAI | Text-to-video | DiT-based video generation |

## Techniques
- **Latent diffusion:** Operate in a compressed latent space (not pixel space) for efficiency
- **ControlNet:** Add spatial conditioning (edges, depth, pose)
- **IP-Adapter:** Condition on reference images (style transfer)
- **Inpainting:** Fill in masked regions of an image
- **Img2img:** Start denoising from a partially noised image instead of pure noise

## Limitations
- Slow inference (requires many denoising steps, typically 20-50)
- Difficulty with text rendering in images
- Consistency challenges across multiple generations
- High computational requirements for training
- Copyright and ethical concerns around training data
