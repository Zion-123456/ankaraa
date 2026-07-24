type Listener = (online: boolean) => void;

class OfflineManager {
  private _isOnline: boolean = typeof navigator !== 'undefined' ? navigator.onLine : true;
  private listeners: Set<Listener> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
    }
  }

  private handleOnline = (): void => {
    this._isOnline = true;
    this.notifyListeners();
  };

  private handleOffline = (): void => {
    this._isOnline = false;
    this.notifyListeners();
  };

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this._isOnline);
    }
  }

  get isOnline(): boolean {
    return this._isOnline;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  destroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
    }
    this.listeners.clear();
  }
}

export const offlineManager = new OfflineManager();