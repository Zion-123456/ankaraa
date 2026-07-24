'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Navigation } from '@/components/navigation';
import { Camera, Upload, X, Image as ImageIcon } from 'lucide-react';

export default function CapturePage() {
  const [images, setImages] = useState<string[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            setImages(prev => [...prev, e.target?.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleCameraCapture = () => {
    setIsCapturing(true);
    // In a real app, this would access the camera
    // For MVP, we'll simulate with a timeout
    setTimeout(() => {
      setIsCapturing(false);
      // Add a placeholder image
      setImages(prev => [...prev, 'https://via.placeholder.com/400x400?text=Captured']);
    }, 1000);
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleProcess = () => {
    if (images.length > 0) {
      window.location.href = '/processing';
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Capture" subtitle="Add today's arrivals" />
      
      <div className="px-4 pt-4 space-y-6">
        {/* Capture Options */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card 
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={handleCameraCapture}
            >
              <CardContent className="p-6 text-center">
                <Camera className="h-10 w-10 mx-auto mb-3 text-primary" />
                <p className="font-medium">Camera</p>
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
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileUpload}
        />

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
                onClick={() => setImages([])}
              >
                Clear all
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {images.map((image, index) => (
                <motion.div
                  key={index}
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
        {images.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <ImageIcon className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No images yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Capture or upload to get started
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
            >
              Process with AI
            </Button>
          </motion.div>
        )}
      </div>

      <Navigation />
    </div>
  );
}
