'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Navigation } from '@/components/navigation';
import { ChevronLeft, ChevronRight, Edit2, Check, X, Sparkles, Tag, DollarSign } from 'lucide-react';
import { Product } from '@/types';

// Mock data - in real app this would come from AI processing
const mockProducts: Product[] = [
  {
    id: '1',
    title: 'Beautiful Ankara Fabric - Blue Floral',
    description: 'Premium quality Ankara fabric with intricate floral patterns',
    price: 8500,
    images: ['https://via.placeholder.com/400x400/3b82f6/ffffff?text=Ankara+1'],
    status: 'available',
    collections: ["Today's Arrivals", 'Ankara', 'Blue'],
    colors: ['Blue', 'White'],
    createdAt: new Date(),
    updatedAt: new Date(),
    sellerId: '',
  },
  {
    id: '2',
    title: 'Lace Fabric - Gold Premium',
    description: 'Elegant lace fabric perfect for special occasions',
    price: 15000,
    images: ['https://via.placeholder.com/400x400/f59e0b/ffffff?text=Lace+1'],
    status: 'available',
    collections: ["Today's Arrivals", 'Lace', 'Premium'],
    colors: ['Gold', 'White'],
    createdAt: new Date(),
    updatedAt: new Date(),
    sellerId: '',
  },
  {
    id: '3',
    title: 'Ankara - Red Geometric',
    description: 'Bold geometric patterns on high-quality fabric',
    price: 7500,
    images: ['https://via.placeholder.com/400x400/ef4444/ffffff?text=Ankara+2'],
    status: 'available',
    collections: ["Today's Arrivals", 'Ankara', 'Red'],
    colors: ['Red', 'Black'],
    createdAt: new Date(),
    updatedAt: new Date(),
    sellerId: '',
  },
];

export default function ReviewPage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [editing, setEditing] = useState(false);
  const [editedProduct, setEditedProduct] = useState<Product>(mockProducts[0]);

  const currentProduct = products[currentIndex];

  const handleNext = () => {
    if (currentIndex < products.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setEditedProduct(products[currentIndex + 1]);
      setEditing(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setEditedProduct(products[currentIndex - 1]);
      setEditing(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
    setEditedProduct(currentProduct);
  };

  const handleSave = () => {
    setProducts(prev => prev.map((p, i) => i === currentIndex ? editedProduct : p));
    setEditing(false);
  };

  const handleCancel = () => {
    setEditedProduct(currentProduct);
    setEditing(false);
  };

  const handlePublish = () => {
    window.location.href = '/publish';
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight mb-2">Review</h1>
              <p className="text-muted-foreground text-lg">
                {currentIndex + 1} of {products.length} products
              </p>
            </div>
            <button
              onClick={handleEdit}
              className="p-3 rounded-xl hover:bg-accent transition-colors"
            >
              <Edit2 className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Product Card */}
      <div className="px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <div className="relative overflow-hidden rounded-2xl shadow-premium bg-card">
              {/* Image */}
              <div className="aspect-square relative overflow-hidden">
                <img
                  src={currentProduct.images[0]}
                  alt={currentProduct.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                
                {/* AI Confidence Badge */}
                <div className="absolute top-4 left-4">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-sm text-xs font-medium">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    95% AI Confidence
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="p-6 space-y-4">
                {editing ? (
                  <div className="space-y-4">
                    <Input
                      value={editedProduct.title}
                      onChange={(e) => setEditedProduct({ ...editedProduct, title: e.target.value })}
                      placeholder="Product title"
                      className="text-lg h-12 rounded-xl"
                    />
                    <Input
                      value={editedProduct.description || ''}
                      onChange={(e) => setEditedProduct({ ...editedProduct, description: e.target.value })}
                      placeholder="Description"
                      className="h-12 rounded-xl"
                    />
                    <Input
                      type="number"
                      value={editedProduct.price}
                      onChange={(e) => setEditedProduct({ ...editedProduct, price: parseInt(e.target.value) })}
                      placeholder="Price (₦)"
                      className="text-lg h-12 rounded-xl"
                    />
                    <div className="flex gap-3">
                      <Button size="lg" onClick={handleSave} className="flex-1 rounded-xl">
                        <Check className="h-5 w-5 mr-2" />
                        Save
                      </Button>
                      <Button size="lg" variant="outline" onClick={handleCancel} className="flex-1 rounded-xl">
                        <X className="h-5 w-5 mr-2" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold mb-1">{currentProduct.title}</h3>
                      <p className="text-muted-foreground">
                        {currentProduct.description}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-foreground">
                        <DollarSign className="h-6 w-6" />
                        <span className="text-3xl font-bold">{currentProduct.price.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {currentProduct.collections.map(collection => (
                        <span key={collection} className="px-3 py-1.5 rounded-full bg-accent text-sm">
                          {collection}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {currentProduct.colors.map(color => (
                        <span key={color} className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm">
                          {color}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="px-6 mt-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="lg"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className="flex-1 h-14 rounded-2xl"
          >
            <ChevronLeft className="h-5 w-5 mr-2" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={handleNext}
            disabled={currentIndex === products.length - 1}
            className="flex-1 h-14 rounded-2xl"
          >
            Next
            <ChevronRight className="h-5 w-5 ml-2" />
          </Button>
        </div>
      </div>

      {/* Publish Button */}
      {currentIndex === products.length - 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-6 mt-6"
        >
          <Button
            size="lg"
            className="w-full h-16 text-lg bg-primary hover:bg-primary/90 rounded-2xl shadow-premium"
            onClick={handlePublish}
          >
            Publish Collection
          </Button>
        </motion.div>
      )}

      <Navigation />
    </div>
  );
}
