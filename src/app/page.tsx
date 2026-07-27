'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Navigation } from '@/components/navigation';
import { Camera, ArrowRight, Package, Clock, CheckCircle2, FileText, ShoppingBag } from 'lucide-react';
import { useProducts, useCollections } from '@/hooks';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const { data: products = [] } = useProducts();
  const { data: recentCollections = [] } = useCollections();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTimestamp = today.getTime();

  const received = products.filter(p => (p.intakeDate || p.createdAt) >= todayTimestamp).length;
  const available = products.filter(p => p.status === 'available').length;
  const sold = products.filter(p => p.status === 'sold').length;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-6 pt-12 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-muted-foreground text-lg mb-2">{getGreeting()}, Mary.</p>
          <h1 className="text-4xl font-semibold tracking-tight mb-4">
            Ready for today&apos;s arrivals?
          </h1>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }
            }
          >
            <Button
              size="lg"
              className="w-full h-16 text-lg bg-primary hover:bg-primary/90 rounded-2xl shadow-premium"
              onClick={() => router.push('/capture')}
            >
              <Camera className="h-6 w-6 mr-3" />
              Start Today&apos;s Collection
              <ArrowRight className="h-6 w-6 ml-3" />
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-center gap-4 mt-6 text-sm text-muted-foreground"
          >
            <button onClick={() => router.push('/capture')} className="flex items-center gap-2 hover:text-foreground transition-colors">
              <Camera className="h-4 w-4" />
              Capture
            </button>
            <span className="text-foreground/30">→</span>
            <button onClick={() => router.push('/review')} className="flex items-center gap-2 hover:text-foreground transition-colors">
              <FileText className="h-4 w-4" />
              Review
            </button>
            <span className="text-foreground/30">→</span>
            <button onClick={() => router.push('/publish')} className="flex items-center gap-2 hover:text-foreground transition-colors">
              <ShoppingBag className="h-4 w-4" />
              Publish
            </button>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="px-6 mb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Today&apos;s Collection</h2>
          <span className="text-2xl font-light text-muted-foreground">{received}</span>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <span className="text-muted-foreground">Received</span>
            <span className="font-medium">{received}</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <span className="text-muted-foreground">Available</span>
            <span className="font-medium">{available}</span>
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-muted-foreground">Sold</span>
            <span className="font-medium">{sold}</span>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="px-6"
      >
        <h2 className="text-xl font-semibold mb-4">Recent Collections</h2>
        {recentCollections.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No collections yet
          </div>
        ) : (
          <div className="space-y-4">
            {recentCollections.map((collection, index) => (
              <motion.div
                key={collection.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 + index * 0.1 }}
                className="group cursor-pointer"
                onClick={() => router.push('/collections')}
              >
                <div className="flex items-center justify-between py-4 border-b border-border/50 group-hover:border-border transition-colors">
                  <div>
                    <p className="font-medium text-lg">{collection.name}</p>
                    <p className="text-sm text-muted-foreground">{collection.productIds.length} products</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">
                      {collection.updatedAt ? new Date(collection.updatedAt).toLocaleDateString() : 'Just now'}
                    </p>
                    <ArrowRight className="h-5 w-5 text-muted-foreground/50 group-hover:text-foreground transition-colors mt-1 ml-auto" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      <Navigation />
    </div>
  );
}
