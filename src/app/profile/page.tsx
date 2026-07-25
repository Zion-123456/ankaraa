'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Navigation } from '@/components/navigation';
import { User, Store, Phone, Mail, Settings, LogOut, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { getAllSellers, getAllProducts, getProductsByStatus, type SellerRecord } from '@/lib/storage/indexeddb';

export default function ProfilePage() {
  const router = useRouter();
  const [seller, setSeller] = useState<SellerRecord | null>(null);
  const [stats, setStats] = useState({ products: 0, collections: 0, sold: 0, revenue: 0 });

  useEffect(() => {
    async function loadData() {
      try {
        const sellers = await getAllSellers();
        if (sellers.length > 0) {
          setSeller(sellers[0]);
        }
        const allProducts = await getAllProducts();
        const sold = allProducts.filter(p => p.status === 'sold');
        const revenue = sold.reduce((sum, p) => sum + p.price, 0);
        setStats({
          products: allProducts.length,
          collections: 0,
          sold: sold.length,
          revenue,
        });
      } catch {
      }
    }
    loadData();
  }, []);

  const handleLogout = () => {
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header title="Profile" subtitle="Manage your account" />
      
      <div className="px-4 pt-4 space-y-4">
        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{seller?.name || 'Mary Fabrics'}</h3>
                  <p className="text-sm text-muted-foreground">@{seller?.storeSlug || 'maryfabrics'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Store Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Store Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Store className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Store Name</p>
                  <p className="text-sm text-muted-foreground">{seller?.storeName || 'Mary Fabrics'}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium">WhatsApp</p>
                  <p className="text-sm text-muted-foreground">{seller?.phone || '+234 800 000 0000'}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">{seller?.email || 'mary@fabrics.com'}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold">{stats.products}</p>
                  <p className="text-xs text-muted-foreground">Products</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{stats.collections}</p>
                  <p className="text-xs text-muted-foreground">Collections</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{stats.sold}</p>
                  <p className="text-xs text-muted-foreground">Sold</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">₦{stats.revenue.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardContent className="p-0">
              <Button
                variant="ghost"
                className="w-full justify-start rounded-none border-b"
              >
                <Settings className="h-5 w-5 mr-3" />
                Settings
                <ChevronRight className="h-5 w-5 ml-auto" />
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start rounded-none"
                onClick={handleLogout}
              >
                <LogOut className="h-5 w-5 mr-3" />
                Logout
                <ChevronRight className="h-5 w-5 ml-auto" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Navigation />
    </div>
  );
}
