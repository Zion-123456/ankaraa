'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { Search, Filter, MessageCircle, Heart, Share2 } from 'lucide-react';

// Mock products for shop
const shopProducts = [
  {
    id: '1',
    title: 'Beautiful Ankara Fabric - Blue Floral',
    price: 8500,
    image: 'https://via.placeholder.com/400x400?text=Ankara+1',
    status: 'available',
    collections: ['Ankara', 'Blue'],
  },
  {
    id: '2',
    title: 'Lace Fabric - Gold Premium',
    price: 15000,
    image: 'https://via.placeholder.com/400x400?text=Lace+1',
    status: 'available',
    collections: ['Lace', 'Premium'],
  },
  {
    id: '3',
    title: 'Ankara - Red Geometric',
    price: 7500,
    image: 'https://via.placeholder.com/400x400?text=Ankara+2',
    status: 'reserved',
    collections: ['Ankara', 'Red'],
  },
  {
    id: '4',
    title: 'Plain Cotton - White',
    price: 5000,
    image: 'https://via.placeholder.com/400x400?text=Cotton+1',
    status: 'available',
    collections: ['Plain', 'Budget'],
  },
  {
    id: '5',
    title: 'Floral Print - Multi',
    price: 9500,
    image: 'https://via.placeholder.com/400x400?text=Floral+1',
    status: 'sold',
    collections: ['Floral', 'Premium'],
  },
  {
    id: '6',
    title: 'Ankara - Green Pattern',
    price: 8000,
    image: 'https://via.placeholder.com/400x400?text=Ankara+3',
    status: 'available',
    collections: ['Ankara', 'Green'],
  },
];

export default function ShopPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');

  const filteredProducts = shopProducts.filter(product => {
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

  const handleReserve = (productId: string) => {
    // In real app, this would open WhatsApp
    window.open('https://wa.me/2348000000000?text=I would like to reserve this item', '_blank');
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Live Shop" subtitle="maryfabrics" />
      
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
          {['all', 'available', 'reserved', 'sold'].map(filter => (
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
                      src={product.image}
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
                        onClick={() => handleReserve(product.id)}
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        Reserve
                      </Button>
                    )}
                    {product.status === 'reserved' && (
                      <Button size="sm" variant="outline" className="w-full" disabled>
                        Reserved
                      </Button>
                    )}
                    {product.status === 'sold' && (
                      <Button size="sm" variant="outline" className="w-full" disabled>
                        Sold
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <EmptyState type="shop" message="No products match your search" />
        )}
      </div>
    </div>
  );
}
