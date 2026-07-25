'use client';

import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/empty-state';
import { Search } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useProducts } from '@/hooks';
import { putProduct, type ProductRecord } from '@/lib/storage/indexeddb';
import { getAllSellers } from '@/lib/storage/indexeddb';

export default function ShopPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('available');
  const [storeSlug, setStoreSlug] = useState('shop');
  const { data: products = [], isLoading } = useProducts();

  useEffect(() => {
    getAllSellers().then(sellers => {
      if (sellers.length > 0) {
        setStoreSlug(sellers[0].storeSlug);
      }
    }).catch(() => {});
  }, []);

  const publishedProducts = useMemo(() => {
    return products.filter(p => p.status === 'available' || p.status === 'reserved');
  }, [products]);

  const filteredProducts = publishedProducts.filter(product => {
    const matchesSearch = product.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || product.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'reserved': return 'bg-yellow-500';
      case 'sold': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const handleMarkAsSold = async (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const updated = { ...product, status: 'sold' as const, updatedAt: Date.now() };
    await putProduct(updated);
    queryClient.setQueryData(['products'], (old: ProductRecord[] | undefined) =>
      old?.map((p) => (p.id === productId ? updated : p)) ?? [updated]
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Live Shop" subtitle={storeSlug} />
      
      <div className="px-4 pt-4 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {['all', 'available', 'reserved'].map(filter => (
            <Button
              key={filter}
              variant={selectedFilter === filter ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedFilter(filter)}
              className="whitespace-nowrap"
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </Button>
          ))}
        </div>

        {/* Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="overflow-hidden">
                  <div className="relative aspect-square">
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 w-3 h-3 rounded-full border-2 border-white"
                         style={{ backgroundColor: getStatusColor(product.status) }} />
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-medium text-sm line-clamp-2 mb-2">
                      {product.title}
                    </h3>
                    <p className="text-lg font-bold mb-2">
                      ₦{product.price.toLocaleString()}
                    </p>
                    {product.status === 'available' && (
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => handleMarkAsSold(product.id)}
                      >
                        Mark as Sold
                      </Button>
                    )}
                    {product.status === 'reserved' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => handleMarkAsSold(product.id)}
                      >
                        Mark as Sold
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <EmptyState type="shop" message={isLoading ? 'Loading products...' : 'No products match your search'} />
        )}
      </div>
    </div>
  );
}
