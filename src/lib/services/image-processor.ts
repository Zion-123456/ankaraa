export interface ProcessedImage {
  originalUrl: string;
  processedUrl: string;
  width: number;
  height: number;
  format: string;
  sizeBytes: number;
}

export interface ImageProcessOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
}

const DEFAULT_OPTIONS: ImageProcessOptions = {
  maxWidth: 1920,
  maxHeight: 1920,
  quality: 0.8,
  format: 'webp',
};

export class ImageProcessor {
  static process(
    file: File,
    options: ImageProcessOptions = {}
  ): Promise<ProcessedImage> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (!e.target?.result) {
          reject(new Error('Failed to read file'));
          return;
        }
        const img = new Image();
        img.onload = async () => {
          try {
            const processed = await this.compress(img, opts);
            resolve({
              originalUrl: e.target?.result as string,
              processedUrl: processed.dataUrl,
              width: processed.width,
              height: processed.height,
              format: opts.format || 'webp',
              sizeBytes: this.dataUrlToBytes(processed.dataUrl),
            });
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  static processMultiple(files: File[], options?: ImageProcessOptions): Promise<ProcessedImage[]> {
    return Promise.all(files.map((f) => this.process(f, options)));
  }

  static compress(img: HTMLImageElement, opts: ImageProcessOptions): Promise<{ dataUrl: string; width: number; height: number }> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > opts.maxWidth!) {
        height = (opts.maxWidth! / width) * height;
        width = opts.maxWidth!;
      }
      if (height > opts.maxHeight!) {
        width = (opts.maxHeight! / height) * width;
        height = opts.maxHeight!;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
      }
      const dataUrl = canvas.toDataURL(`image/${opts.format || 'webp'}`, opts.quality);
      resolve({ dataUrl, width, height });
    });
  }

  static compressDataUrl(dataUrl: string, maxDim = 1280, quality = 0.85): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const result = await ImageProcessor.compress(img, { maxWidth: maxDim, maxHeight: maxDim, quality, format: 'jpeg' });
          resolve(result.dataUrl);
        } catch {
          reject(new Error('Failed to compress image'));
        }
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.src = dataUrl;
    });
  }

  static enhance(dataUrl: string): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;
          for (let i = 0; i < data.length; i += 4) {
            data[i] = Math.min(255, data[i] * 1.05);
            data[i + 1] = Math.min(255, data[i + 1] * 1.05);
            data[i + 2] = Math.min(255, data[i + 2] * 1.05);
          }
          ctx.putImageData(imageData, 0, 0);
        }
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  static removeStickerRegion(dataUrl: string, region: { x: number; y: number; width: number; height: number }): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const pad = 8;
          const sx = Math.max(0, region.x - pad);
          const sy = Math.max(0, region.y - pad);
          const sw = Math.min(img.width - sx, region.width + pad * 2);
          const sh = Math.min(img.height - sy, region.height + pad * 2);
          const sourceData = ctx.getImageData(sx, sy, sw, sh);
          const targetData = ctx.createImageData(region.width, region.height);
          const src = sourceData.data;
          const dst = targetData.data;
          for (let y = 0; y < region.height; y++) {
            for (let x = 0; x < region.width; x++) {
              const srcX = Math.min(sw - 1, Math.max(0, x - region.x + sx + pad));
              const srcY = Math.min(sh - 1, Math.max(0, y - region.y + sy + pad));
              const srcIdx = (srcY * sw + srcX) * 4;
              const dstIdx = (y * region.width + x) * 4;
              dst[dstIdx] = src[srcIdx];
              dst[dstIdx + 1] = src[srcIdx + 1];
              dst[dstIdx + 2] = src[srcIdx + 2];
              dst[dstIdx + 3] = src[srcIdx + 3];
            }
          }
          ctx.putImageData(targetData, region.x, region.y);
        }
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  private static dataUrlToBytes(dataUrl: string): number {
    const base64 = dataUrl.split(',')[1] || '';
    return Math.round((base64.length * 3) / 4);
  }
}