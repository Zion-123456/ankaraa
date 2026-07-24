'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Navigation } from '@/components/navigation';
import { ArrowLeft, Edit2, MoreVertical, Tag, DollarSign, CheckCircle2, Clock, Sparkles } from 'lucide-react';

// Mock collection data
const collection = {
  id: '1',
  name: "Today's Arrivals",
  productCount: 12,
  status: 'published',
  lastUpdated: '2 hours ago',
};

// Mock products for this collection
const products = [
  {
    id: '1',
    stockNumber: 'ANK-001',
    title: 'Beautiful Ankara Fabric - Blue Floral',
    category: 'Ankara',
    price: 8500,
    status: 'available',
    publishState: 'published',
    aiConfidence: 95,
    image: 'https://via.placeholder.com/400x400/3b82f6/ffffff?text=Ankara+1',
  },
  {
    id: '2',
    stockNumber: 'LAC-002',
    title: 'Lace Fabric - Gold Premium',
    category: 'Lace',
    price: 15000,
    status: 'available',
    publishState: 'published',
    aiConfidence: 92,
    image: 'https://via.placeholder.com/400x400/f59e0b/ffffff?text=Lace+1',
  },
  {
    id: '3',
    stockNumber: 'ANK-003',
    title: 'Ankara - Red Geometric',
    category: 'Ankara',
    price: 7500,
    status: 'reserved',
    publishState: 'published',
    aiConfidence: 88,
    image: 'https://via.placeholder.com/400x400/ef4444/ffffff?text=Ankara+2',
  },
  {
    id: '4',
    stockNumber: 'COT-004',
    title: 'Plain Cotton - White',
    category: 'Cotton',
    price: 5000,
    status: 'available',
    publishState: 'published',
    aiConfidence: 97,
    image: 'https://via.placeholder.com/400x400/f8fafc/000000?text=Cotton+1',
  },
  {
    id: '5',
    stockNumber: 'FLR-005',
    title: 'Floral Print - Multi',
    category: 'Floral',
    price: 9500,
    status: 'sold',
    publishState: 'published',
    aiConfidence: 90,
    image: 'https://via.placeholder.com/400x400/ec4899/ffffff?text=Floral+1',
  },
  {
    id: '6',
    stockNumber: 'ANK-006',
    title: 'Ankara - Green Pattern',
    category: 'Ankara',
    price: 8000,
    status: 'available',
    publishState: 'draft',
    aiConfidence: 85,
    image: 'https://via.placeholder.com/400x400/22c55e/ffffff?text=Ankara+3',
  },
];

export default function CollectionDetailPage() {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'reserved': return 'bg-amber-500';
      case 'sold': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getPublishStateColor = (state: string) => {
    switch (state) {
      case 'published': return 'text-green-600 bg-green-50';
      case 'draft': return 'text-amber-600 bg-amber-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="px-6 pt-12 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <button
            onClick={() => window.location.href = '/collections'}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Collections
          </button>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight mb-2">{collection.name}</h1>
              <p className="text-muted-foreground text-lg">{collection.productCount} products</p>
            </div>
            <div className="flex gap-2">
              <button className="p-2 rounded-xl hover:bg-accent transition-colors">
                <Edit2 className="h-5 w-5 text-muted-foreground" />
              </button>
              <button className="p-2 rounded-xl hover:bg-accent transition-colors">
                <MoreVertical className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Quick Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="px-6 mb-6"
      >
        <div className="flex gap-4">
          <div className="flex-1 bg-accent/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <CheckCircle2 className="h-4 w-4" />
              Available
            </div>
            <p className="text-2xl font-semibold">8</p>
          </div>
          <div className="flex-1 bg-accent/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Clock className="h-4 w-4" />
              Reserved
            </div>
            <p className="text-2xl font-semibold">2</p>
          </div>
          <div className="flex-1 bg-accent/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Tag className="h-4 w-4" />
              Sold
            </div>
            <p className="text-2xl font-semibold">2</p>
          </div>
        </div>
      </motion.div>

      {/* Product Gallery */}
      <div className="px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-xl font-semibold mb-4">Products</h2>
        </motion.div>

        <div className="grid grid-cols-2 gap-4">
          {products.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + index * 0.05 }}
              className="group cursor-pointer"
            >
              <div className="relative overflow-hidden rounded-2xl shadow-soft group-hover:shadow-medium transition-all duration-300">
                {/* Product Image */}
                <div className="aspect-square relative overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Status Indicator */}
                  <div className="absolute top-3 right-3">
                    <div className={`w-3 h-3 rounded-full border-2 border-white ${getStatusColor(product.status)}`} />
                  </div>

                  {/* AI Confidence Badge */}
                  <div className="absolute top-3 left-3">
                    <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-medium">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      {product.aiConfidence}%
                    </div>
                  </div>
                </div>

                {/* Product Info */}
                <div className="p-4 bg-card">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">{product.stockNumber}</p>
                      <p className="text-sm font-medium line-clamp-2">{product.title}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1 text-foreground">
                      <DollarSign className="h-4 w-4" />
                      <span className="font-semibold">{product.price.toLocaleString()}</span>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${getPublishStateColor(product.publishState)}`}>
                      {product.publishState}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{product.category}</span>
                    <span className="capitalize">{product.status}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <Navigation />
    </div>
  );
}
