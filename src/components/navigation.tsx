'use client';

import { Home, Camera, ShoppingBag, Store, User } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const navItems = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Collections', href: '/collections', icon: ShoppingBag },
  { name: 'Capture', href: '/capture', icon: Camera },
  { name: 'Shop', href: '/shop', icon: Store },
  { name: 'Profile', href: '/profile', icon: User },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-lg border-t border-border/50 z-50">
      <div className="flex justify-around items-center h-20 max-w-md mx-auto px-6">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          
          return (
            <button
              key={item.name}
              onClick={() => router.push(item.href)}
              className={cn(
                'flex flex-col items-center justify-center w-full h-full gap-1.5',
                'text-muted-foreground hover:text-foreground transition-colors',
                isActive && 'text-primary'
              )}
            >
              <Icon className={cn('h-6 w-6 transition-all', isActive && 'h-7 w-7')} />
              <span className={cn('text-xs font-medium transition-all', isActive && 'text-sm')}>
                {item.name}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
