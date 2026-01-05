// Multi-tab synchronization using BroadcastChannel API

type SyncEventType = 'issues_updated' | 'cycles_updated' | 'issue_created' | 'issue_deleted';

interface SyncEvent {
  type: SyncEventType;
  payload?: unknown;
  timestamp: number;
  tabId: string;
}

type SyncCallback = (event: SyncEvent) => void;

class TabSync {
  private channel: BroadcastChannel | null = null;
  private callbacks: Set<SyncCallback> = new Set();
  private tabId: string;

  constructor() {
    this.tabId = Math.random().toString(36).substring(2, 10);
  }

  initialize() {
    if (typeof window === 'undefined') return;
    if (this.channel) return;

    try {
      this.channel = new BroadcastChannel('linear-clone-sync');
      this.channel.onmessage = (event: MessageEvent<SyncEvent>) => {
        // Ignore messages from our own tab
        if (event.data.tabId === this.tabId) return;

        this.callbacks.forEach(callback => {
          try {
            callback(event.data);
          } catch (e) {
            console.error('Sync callback error:', e);
          }
        });
      };
    } catch (e) {
      // BroadcastChannel not supported
      console.warn('BroadcastChannel not supported, multi-tab sync disabled');
    }
  }

  broadcast(type: SyncEventType, payload?: unknown) {
    if (!this.channel) return;

    const event: SyncEvent = {
      type,
      payload,
      timestamp: Date.now(),
      tabId: this.tabId,
    };

    try {
      this.channel.postMessage(event);
    } catch (e) {
      console.error('Failed to broadcast sync event:', e);
    }
  }

  subscribe(callback: SyncCallback): () => void {
    this.callbacks.add(callback);
    return () => {
      this.callbacks.delete(callback);
    };
  }

  destroy() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.callbacks.clear();
  }
}

// Singleton instance
export const tabSync = new TabSync();
