'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Check, Globe, Share2, Copy, Sparkles, ArrowRight } from 'lucide-react';

export default function PublishPage() {
  const [steps, setSteps] = useState([
    { id: '1', name: 'Uploading Website', status: 'pending', progress: 0 },
    { id: '2', name: 'Syncing Catalogue', status: 'pending', progress: 0 },
    { id: '3', name: 'Preparing Instagram', status: 'pending', progress: 0 },
    { id: '4', name: 'Preparing Facebook', status: 'pending', progress: 0 },
    { id: '5', name: 'Generating WhatsApp assets', status: 'pending', progress: 0 },
  ]);

  const [currentStep, setCurrentStep] = useState(0);
  const [isPublished, setIsPublished] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const processSteps = async () => {
      for (let i = 0; i < steps.length; i++) {
        setCurrentStep(i);
        setSteps(prev => prev.map((step, index) => 
          index === i ? { ...step, status: 'processing' } : step
        ));

        // Simulate progress
        for (let progress = 0; progress <= 100; progress += 25) {
          await new Promise(resolve => setTimeout(resolve, 120));
          setSteps(prev => prev.map((step, index) => 
            index === i ? { ...step, progress } : step
          ));
        }

        setSteps(prev => prev.map((step, index) => 
          index === i ? { ...step, status: 'completed' } : step
        ));
      }

      setIsPublished(true);
    };

    processSteps();
  }, []);

  const shopUrl = 'ankaraa.app/maryfabrics';

  const handleCopy = () => {
    navigator.clipboard.writeText(shopUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Ankara Shop',
          text: 'Check out my latest fabric collection!',
          url: `https://${shopUrl}`,
        });
      } catch (err) {
        console.log('Share failed:', err);
      }
    }
  };

  const handleViewShop = () => {
    window.location.href = '/shop';
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {!isPublished ? (
          /* Publishing Progress */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="text-center mb-12">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight mb-2">Publishing Collection</h1>
              <p className="text-muted-foreground text-lg">Making your products live</p>
            </div>

            {/* Publishing Timeline */}
            <div className="space-y-4">
              {steps.map((step, index) => {
                const isCurrent = index === currentStep;
                const isCompleted = step.status === 'completed';
                const isProcessing = step.status === 'processing';

                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="relative pl-8"
                  >
                    {/* Timeline Line */}
                    {index !== steps.length - 1 && (
                      <div className="absolute left-3 top-6 bottom-0 w-px bg-border/30" />
                    )}

                    {/* Step Indicator */}
                    <div className="absolute left-0 top-1">
                      {isCompleted ? (
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                          <Check className="h-4 w-4 text-primary-foreground" />
                        </div>
                      ) : isProcessing ? (
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 1, repeat: Infinity }}
                          className="w-6 h-6 rounded-full bg-primary flex items-center justify-center"
                        >
                          <Sparkles className="h-3 w-3 text-primary-foreground" />
                        </motion.div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-border" />
                      )}
                    </div>

                    {/* Step Content */}
                    <div className="space-y-1">
                      <p className={`text-base ${isCompleted || isProcessing ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                        {step.name}
                      </p>
                      
                      {isProcessing && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="h-1 bg-accent rounded-full overflow-hidden w-32"
                        >
                          <motion.div
                            className="h-full bg-primary rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${step.progress}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          /* Published State */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <div className="w-20 h-20 bg-primary rounded-2xl mx-auto mb-6 flex items-center justify-center">
              <Check className="h-10 w-10 text-primary-foreground" />
            </div>
            
            <h1 className="text-3xl font-semibold tracking-tight mb-2">Published Successfully</h1>
            <p className="text-muted-foreground text-lg mb-8">
              Your collection is now live
            </p>

            {/* Shop URL */}
            <div className="bg-accent/30 rounded-2xl p-6 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Globe className="h-6 w-6 text-primary" />
                <div className="text-left">
                  <p className="font-medium">Your Live Shop</p>
                  <p className="text-sm text-muted-foreground">Share this link with customers</p>
                </div>
              </div>
              
              <div className="flex gap-2">
                <div className="flex-1 bg-background rounded-xl px-4 py-3 font-mono text-sm border">
                  {shopUrl}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="rounded-xl"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                className="w-full h-14 text-base bg-primary hover:bg-primary/90 rounded-2xl"
                onClick={handleViewShop}
              >
                View Shop
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
              
              <Button
                variant="outline"
                className="w-full h-14 text-base rounded-2xl"
                onClick={handleShare}
              >
                <Share2 className="h-5 w-5 mr-2" />
                Share Link
              </Button>

              <Button
                variant="ghost"
                className="w-full h-14 text-base rounded-2xl"
                onClick={() => window.location.href = '/'}
              >
                Done
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
