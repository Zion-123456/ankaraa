'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, Wand2 } from 'lucide-react';

export default function ProcessingPage() {
  const [steps, setSteps] = useState([
    { id: '1', name: 'Removing supplier stickers', status: 'pending', progress: 0 },
    { id: '2', name: 'Enhancing photos', status: 'pending', progress: 0 },
    { id: '3', name: 'Detecting categories', status: 'pending', progress: 0 },
    { id: '4', name: 'Numbering products', status: 'pending', progress: 0 },
    { id: '5', name: 'Preparing catalogue', status: 'pending', progress: 0 },
  ]);

  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const processSteps = async () => {
      for (let i = 0; i < steps.length; i++) {
        setCurrentStep(i);
        setSteps(prev => prev.map((step, index) => 
          index === i ? { ...step, status: 'processing' } : step
        ));

        // Simulate progress
        for (let progress = 0; progress <= 100; progress += 20) {
          await new Promise(resolve => setTimeout(resolve, 150));
          setSteps(prev => prev.map((step, index) => 
            index === i ? { ...step, progress } : step
          ));
        }

        setSteps(prev => prev.map((step, index) => 
          index === i ? { ...step, status: 'completed' } : step
        ));
      }

      // Redirect to review page after completion
      setTimeout(() => {
        window.location.href = '/review';
      }, 800);
    };

    processSteps();
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
            <Wand2 className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2">Preparing your catalogue</h1>
          <p className="text-muted-foreground text-lg">Ankaraa is working its magic</p>
        </motion.div>

        {/* Elegant Timeline */}
        <div className="space-y-6">
          {steps.map((step, index) => {
            const isCurrent = index === currentStep;
            const isCompleted = step.status === 'completed';
            const isProcessing = step.status === 'processing';

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative pl-8"
              >
                {/* Timeline Line */}
                {index !== steps.length - 1 && (
                  <div className="absolute left-3 top-8 bottom-0 w-px bg-border/30" />
                )}

                {/* Step Indicator */}
                <div className="absolute left-0 top-0">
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
                      <Sparkles className="h-4 w-4 text-primary-foreground" />
                    </motion.div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-border" />
                  )}
                </div>

                {/* Step Content */}
                <div className="space-y-2">
                  <p className={`text-lg ${isCompleted || isProcessing ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                    {step.name}
                  </p>
                  
                  {isProcessing && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="h-1 bg-accent rounded-full overflow-hidden"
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

        {/* Reassurance */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center text-muted-foreground mt-12"
        >
          This usually takes less than a minute
        </motion.p>
      </div>
    </div>
  );
}
