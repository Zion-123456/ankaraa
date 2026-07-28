'use client';

import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, AlertCircle, Info, Loader2 } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'loading';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (message: string, type?: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: ToastType = 'info', duration = 3000) => {
    const id = `toast-${++idRef.current}`;
    setToasts(prev => [...prev, { id, message, type, duration }]);
    if (type !== 'loading' && duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
    return id;
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <div className="fixed top-4 left-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto"
            >
              <div className={`
                flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg border
                ${toast.type === 'success' ? 'bg-green-500/10 border-green-500/30 text-green-700' : ''}
                ${toast.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-700' : ''}
                ${toast.type === 'info' ? 'bg-primary/10 border-primary/30 text-primary' : ''}
                ${toast.type === 'loading' ? 'bg-accent border-border text-foreground' : ''}
              `}>
                {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 flex-shrink-0" />}
                {toast.type === 'error' && <AlertCircle className="h-5 w-5 flex-shrink-0" />}
                {toast.type === 'info' && <Info className="h-5 w-5 flex-shrink-0" />}
                {toast.type === 'loading' && <Loader2 className="h-5 w-5 animate-spin flex-shrink-0" />}
                <p className="text-sm font-medium flex-1">{toast.message}</p>
                {toast.type !== 'loading' && (
                  <button onClick={() => removeToast(toast.id)} className="flex-shrink-0">
                    <X className="h-4 w-4 opacity-60 hover:opacity-100" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
