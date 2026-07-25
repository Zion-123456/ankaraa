'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Navigation } from '@/components/navigation';
import { Camera, Upload, X, Image as ImageIcon, Mic } from 'lucide-react';
import { putImage } from '@/lib/storage/indexeddb';
import { useCamera } from '@/hooks/use-camera';
import { useRouter } from 'next/navigation';
import { processImageFile } from '@/hooks';

export default function CapturePage() {
  const router = useRouter();
  const [imageIds, setImageIds] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [voiceNote, setVoiceNote] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { videoRef, isActive, hasPermission, error, start, stop, capture } = useCamera();

  const addImages = async (files: File[]) => {
    const newImages: string[] = [];
    const newIds: string[] = [];
    for (const file of files) {
      try {
        const compressed = await processImageFile(file);
        const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        newImages.push(compressed);
        newIds.push(id);
        await putImage({
          id,
          productId: '',
          url: compressed,
          uploaded: false,
          createdAt: Date.now(),
        });
      } catch {
      }
    }
    setImages(prev => [...prev, ...newImages]);
    setImageIds(prev => [...prev, ...newIds]);
    detectDuplicates(newImages);
  };

  const detectDuplicates = async (newDataUrls: string[]) => {
    for (const newUrl of newDataUrls) {
      const newHash = await getImageHash(newUrl);
      for (const existingUrl of images) {
        const existingHash = await getImageHash(existingUrl);
        if (newHash === existingHash) {
          setDuplicates(prev => [...prev, newUrl]);
          break;
        }
      }
    }
  };

  async function getImageHash(dataUrl: string): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 8;
        canvas.height = 8;
        if (ctx) {
          ctx.drawImage(img, 0, 0, 8, 8);
          const data = ctx.getImageData(0, 0, 8, 8).data;
          let hash = '';
          for (let i = 0; i < data.length; i += 4) {
            hash += Math.round((data[i] + data[i + 1] + data[i + 2]) / 3);
          }
          resolve(hash);
        } else {
          resolve('');
        }
      };
      img.onerror = () => resolve('');
      img.src = dataUrl;
    });
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await addImages(Array.from(files));
    }
  };

  const handleCameraCapture = async () => {
    const imageDataUrl = await capture();
    if (imageDataUrl) {
      const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setImages(prev => [...prev, imageDataUrl]);
      setImageIds(prev => [...prev, id]);
      try {
        await putImage({
          id,
          productId: '',
          url: imageDataUrl,
          uploaded: false,
          createdAt: Date.now(),
        });
        detectDuplicates([imageDataUrl]);
      } catch {
      }
    }
  };

  const handleCameraStart = async () => {
    setIsStartingCamera(true);
    try {
      await start();
    } catch {
    } finally {
      setIsStartingCamera(false);
    }
  };

  const handleCameraStop = () => {
    stop();
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImageIds(prev => prev.filter((_, i) => i !== index));
  };

  const handleProcess = () => {
    if (images.length > 0) {
      setIsProcessing(true);
      const params = new URLSearchParams();
      params.set('images', images.length.toString());
      params.set('ids', imageIds.join(','));
      if (voiceNote) params.set('voice', voiceNote);
      router.push(`/processing?${params.toString()}`);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Capture" subtitle="Add today's arrivals" />
      
      <div className="px-4 pt-4 space-y-6">
        {/* Camera Viewfinder */}
        {isActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative rounded-2xl overflow-hidden bg-black"
          >
            <video
              ref={videoRef}
              className="w-full aspect-video object-cover"
              autoPlay
              playsInline
              muted
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                onClick={handleCameraCapture}
                className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center"
              >
                <div className="w-12 h-12 rounded-full bg-primary" />
              </button>
            </div>
            <button
              onClick={handleCameraStop}
              className="absolute top-4 right-4 bg-black/50 rounded-full p-2"
            >
              <X className="h-5 w-5 text-white" />
            </button>
            {error && (
              <p className="text-red-400 text-sm text-center py-2">{error}</p>
            )}
          </motion.div>
        )}

        {/* Capture Options */}
        {!isActive && (
          <div className="grid grid-cols-2 gap-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card 
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={!isStartingCamera ? handleCameraStart : undefined}
              >
                <CardContent className="p-6 text-center">
                  <Camera className="h-10 w-10 mx-auto mb-3 text-primary" />
                  <p className="font-medium">{isStartingCamera ? 'Starting...' : 'Camera'}</p>
                  <p className="text-xs text-muted-foreground mt-1">Take photos</p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card 
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => fileInputRef.current?.click()}
              >
                <CardContent className="p-6 text-center">
                  <Upload className="h-10 w-10 mx-auto mb-3 text-primary" />
                  <p className="font-medium">Upload</p>
                  <p className="text-xs text-muted-foreground mt-1">From gallery</p>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card 
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setVoiceNote('Blue lace, six yards, eighteen thousand naira.')}
              >
                <CardContent className="p-6 text-center">
                  <Mic className="h-10 w-10 mx-auto mb-3 text-primary" />
                  <p className="font-medium">Voice</p>
                  <p className="text-xs text-muted-foreground mt-1">Say product details</p>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileUpload}
        />

        {/* Voice Note */}
        {voiceNote && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-3 bg-accent/30 rounded-xl"
          >
            <p className="text-sm font-medium mb-1">Voice note</p>
            <p className="text-sm text-muted-foreground">{voiceNote}</p>
          </motion.div>
        )}

        {/* Duplicate Warning */}
        {duplicates.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-3 bg-amber-500/10 border border-amber-500/30 rounded-xl"
          >
            <p className="text-sm font-medium text-amber-700 mb-1">Possible duplicates detected</p>
            <p className="text-xs text-amber-700">{duplicates.length} similar image{duplicates.length !== 1 ? 's' : ''} found</p>
          </motion.div>
        )}

        {/* Image Preview Grid */}
        {images.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">
                {images.length} {images.length === 1 ? 'image' : 'images'}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setImages([]);
                  setImageIds([]);
                  setDuplicates([]);
                }}
              >
                Clear all
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {images.map((image, index) => (
                <motion.div
                  key={imageIds[index] || index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative aspect-square"
                >
                  <img
                    src={image}
                    alt={`Captured ${index + 1}`}
                    className="w-full h-full object-cover rounded-lg"
                  />
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute top-2 right-2 bg-black/50 rounded-full p-1"
                  >
                    <X className="h-4 w-4 text-white" />
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {!isActive && images.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <ImageIcon className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No images yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Capture, upload, or add voice notes to get started
            </p>
          </motion.div>
        )}

        {/* Process Button */}
        {images.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Button
              size="lg"
              className="w-full"
              onClick={handleProcess}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Process with AI'}
            </Button>
          </motion.div>
        )}
      </div>

      <Navigation />
    </div>
  );
}
