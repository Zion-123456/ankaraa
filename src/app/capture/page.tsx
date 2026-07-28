'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Navigation } from '@/components/navigation';
import { Camera, Upload, X, Image as ImageIcon, Mic, Square } from 'lucide-react';
import { putImage } from '@/lib/storage/indexeddb';
import { useCamera } from '@/hooks/use-camera';
import { useVoice } from '@/hooks/use-voice';
import { useRouter } from 'next/navigation';
import { processImageFile } from '@/hooks';
import { recordVoiceUsed, setVoiceVsTyping } from '@/lib/services/analytics';

export default function CapturePage() {
  const router = useRouter();
  const [imageIds, setImageIds] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [voiceNote, setVoiceNote] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { videoRef, isActive, hasPermission, error: cameraError, start, stop, capture } = useCamera();
  const { transcript, confidence, start: startVoice, stop: stopVoice, isSupported: voiceSupported, error: voiceHookError } = useVoice({
    onResult: (result) => {
      setVoiceNote(result);
      recordVoiceUsed();
      setVoiceVsTyping('voice');
    },
  });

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
    const updatedImages = [...images, ...newImages];
    setImages(updatedImages);
    setImageIds(prev => [...prev, ...newIds]);
    detectDuplicates(newImages, updatedImages);
  };

  const detectDuplicates = async (newDataUrls: string[], allDataUrls: string[]) => {
    for (const newUrl of newDataUrls) {
      const newHash = await getImageHash(newUrl);
      for (const existingUrl of allDataUrls) {
        if (existingUrl === newUrl) continue;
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
        detectDuplicates([imageDataUrl], [...images, imageDataUrl]);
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

  const handleVoiceStart = async () => {
    setVoiceError(null);
    setVoiceNote('');
    try {
      await startVoice();
    } catch {
      setVoiceError('Failed to start voice recognition');
    }
  };

  const handleVoiceStop = () => {
    stopVoice();
    setIsListening(false);
    if (!voiceNote && transcript) {
      setVoiceNote(transcript);
      recordVoiceUsed();
      setVoiceVsTyping('voice');
    }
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
            {cameraError && (
              <p className="text-red-400 text-sm text-center py-2">{cameraError}</p>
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
                onClick={isListening ? handleVoiceStop : handleVoiceStart}
              >
                <CardContent className="p-6 text-center">
                  {isListening ? (
                    <div className="relative">
                      <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping" />
                      <Square className="h-10 w-10 mx-auto mb-3 text-red-500" />
                    </div>
                  ) : (
                    <Mic className="h-10 w-10 mx-auto mb-3 text-primary" />
                  )}
                  <p className="font-medium">{isListening ? 'Stop' : 'Voice'}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isListening ? 'Listening...' : 'Say product details'}
                  </p>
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
        <AnimatePresence>
          {(voiceNote || isListening) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="px-4 py-3 bg-accent/30 rounded-xl"
            >
              <div className="flex items-center gap-2 mb-1">
                <Mic className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium">Voice note</p>
                {isListening && (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                  </span>
                )}
              </div>
              {isListening ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground italic">
                    {transcript || 'Listening...'}
                  </p>
                  {transcript && (
                    <div className="flex items-center gap-1 h-4">
                      {[0, 1, 2, 3, 4].map(i => (
                        <motion.div
                          key={i}
                          className="w-1 bg-primary rounded-full"
                          animate={{ height: [8, 16, 8, 12, 8] }}
                          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">&quot;{voiceNote}&quot;</p>
              )}
              {confidence !== null && !isListening && (
                <p className="text-xs text-muted-foreground mt-1">
                  Confidence: {Math.round(confidence * 100)}%
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {voiceError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-xl"
          >
            <p className="text-sm text-red-700">{voiceError}</p>
          </motion.div>
        )}

        {voiceHookError && voiceHookError !== 'not-allowed' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 py-3 bg-amber-500/10 border border-amber-500/30 rounded-xl"
          >
            <p className="text-sm text-amber-700">{voiceHookError}</p>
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
                  setVoiceNote('');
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
