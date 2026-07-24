'use client';

import { motion } from 'framer-motion';
import { Navigation } from '@/components/navigation';
import { Plus, Clock, CheckCircle2, FileText } from 'lucide-react';

// Mock collections data with cover images
const collections = [
  {
    id: '1',
    name: "Today's Arrivals",
    productCount: 12,
    lastUpdated: '2 hours ago',
    status: 'published',
    coverImage: 'https://via.placeholder.com/400x300/3b82f6/ffffff?text=Today',
    progress: 100,
  },
  {
    id: '2',
    name: 'Ankara Collection',
    productCount: 48,
    lastUpdated: '1 day ago',
    status: 'published',
    coverImage: 'https://via.placeholder.com/400x300/ef4444/ffffff?text=Ankara',
    progress: 100,
  },
  {
    id: '3',
    name: 'Premium Lace',
    productCount: 32,
    lastUpdated: '3 days ago',
    status: 'published',
    coverImage: 'https://via.placeholder.com/400x300/f59e0b/ffffff?text=Lace',
    progress: 100,
  },
  {
    id: '4',
    name: 'New Arrivals',
    productCount: 18,
    lastUpdated: '1 week ago',
    status: 'draft',
    coverImage: 'https://via.placeholder.com/400x300/22c55e/ffffff?text=New',
    progress: 65,
  },
  {
    id: '5',
    name: 'Budget Fabrics',
    productCount: 24,
    lastUpdated: '2 weeks ago',
    status: 'published',
    coverImage: 'https://via.placeholder.com/400x300/8b5cf6/ffffff?text=Budget',
    progress: 100,
  },
];

export default function CollectionsPage() {
  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="px-6 pt-12 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="text-4xl font-semibold tracking-tight mb-2">Collections</h1>
          <p className="text-muted-foreground text-lg">Your fabric catalogues</p>
        </motion.div>
      </div>

      {/* Create New Collection */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="px-6 mb-6"
      >
        <button
          className="w-full py-6 rounded-2xl border-2 border-dashed border-border/50 hover:border-border hover:bg-accent/30 transition-all group"
          onClick={() => window.location.href = '/capture'}
        >
          <div className="flex items-center justify-center gap-3">
            <Plus className="h-6 w-6 text-muted-foreground group-hover:text-foreground transition-colors" />
            <span className="text-muted-foreground group-hover:text-foreground transition-colors font-medium">
              Start New Collection
            </span>
          </div>
        </button>
      </motion.div>

      {/* Collections Grid */}
      <div className="px-6 space-y-6">
        {collections.map((collection, index) => (
          <motion.div
            key={collection.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + index * 0.08 }}
            className="group cursor-pointer"
            onClick={() => window.location.href = `/collections/${collection.id}`}
          >
            <div className="relative overflow-hidden rounded-2xl shadow-soft group-hover:shadow-medium transition-all duration-300">
              {/* Cover Image */}
              <div className="aspect-[4/3] relative overflow-hidden">
                <img
                  src={collection.coverImage}
                  alt={collection.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                
                {/* Status Badge */}
                <div className="absolute top-4 right-4">
                  <div className={`px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur-sm ${
                    collection.status === 'published' 
                      ? 'bg-green-500/90 text-white' 
                      : 'bg-amber-500/90 text-white'
                  }`}>
                    {collection.status === 'published' ? 'Published' : 'Draft'}
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h3 className="text-white text-xl font-semibold mb-2">{collection.name}</h3>
                <div className="flex items-center justify-between text-white/80 text-sm">
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4" />
                    {collection.productCount} products
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    {collection.lastUpdated}
                  </span>
                </div>
                
                {/* Progress Bar for Draft */}
                {collection.status === 'draft' && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-white/80 text-xs mb-1">
                      <span>Progress</span>
                      <span>{collection.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-white/30 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-white rounded-full transition-all duration-500"
                        style={{ width: `${collection.progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <Navigation />
    </div>
  );
}
