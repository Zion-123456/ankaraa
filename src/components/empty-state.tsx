'use client';

import { motion } from 'framer-motion';
import { Package, Camera, ShoppingBag, Store, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  type: 'products' | 'collections' | 'capture' | 'shop';
  message?: string;
  action?: () => void;
  actionLabel?: string;
}

const emptyStates = {
  products: {
    icon: Package,
    title: 'Your catalogue awaits',
    description: 'Capture today\'s fabrics and Ankaraa prepares everything automatically.',
  },
  collections: {
    icon: ShoppingBag,
    title: 'Your next arrivals start here',
    description: 'Capture today\'s fabrics and Ankaraa prepares everything automatically.',
  },
  capture: {
    icon: Camera,
    title: 'Ready to capture',
    description: 'Take photos or upload images to get started',
  },
  shop: {
    icon: Store,
    title: 'Your shop is waiting',
    description: 'Publish your first collection to go live and start selling.',
  },
};

export function EmptyState({ type, message, action, actionLabel }: EmptyStateProps) {
  const config = emptyStates[type];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center py-20 px-6 text-center"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mb-6"
      >
        <Icon className="w-10 h-10 text-primary" />
      </motion.div>
      
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="max-w-sm"
      >
        <h3 className="text-2xl font-semibold mb-3">{config.title}</h3>
        <p className="text-muted-foreground text-lg leading-relaxed">
          {message || config.description}
        </p>
      </motion.div>

      {action && actionLabel && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          onClick={action}
          className="mt-8 px-8 py-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-medium flex items-center gap-2 transition-colors"
        >
          <Sparkles className="h-5 w-5" />
          {actionLabel}
        </motion.button>
      )}
    </motion.div>
  );
}
