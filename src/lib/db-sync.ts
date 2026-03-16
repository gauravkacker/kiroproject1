/**
 * Database Sync Manager
 * Handles data synchronization across LAN network
 * 
 * Architecture:
 * - Main Server: Stores authoritative copy of all data
 * - Client Servers: Read from main server, write to main server
 * - All writes go through main server to ensure consistency
 * - Clients cache data locally for performance
 */

import { getLANServer } from './lan-server';
import type { ServerInfo } from './lan-server';

interface SyncOperation {
  id: string;
  timestamp: number;
  type: 'create' | 'update' | 'delete';
  collection: string;
  data: any;
  serverId: string;
}

interface SyncQueue {
  operations: SyncOperation[];
  lastSyncTime: number;
}

class DatabaseSyncManager {
  private isMainServer: boolean = false;
  private mainServerURL: string | null = null;
  private syncQueue: SyncQueue = {
    operations: [],
    lastSyncTime: 0
  };
  private syncInterval: NodeJS.Timeout | null = null;
  private readonly SYNC_INTERVAL = 5000; // 5 seconds
  private readonly SYNC_TIMEOUT = 10000; // 10 seconds

  constructor() {
    this.loadSyncQueue();
  }

  /**
   * Initialize sync manager
   */
  async initialize(): Promise<void> {
    const lanServer = getLANServer();
    if (!lanServer) return;

    this.isMainServer = lanServer.isMain();
    const mainServer = lanServer.getMainServer();
    if (mainServer) {
      this.mainServerURL = `http://${mainServer.ip}:${mainServer.port}`;
    }

    // Listen for server changes
    lanServer.on('elected-as-main', () => {
      console.log('[DB Sync] Promoted to main server');
      this.isMainServer = true;
      this.mainServerURL = null;
    });

    lanServer.on('main-server-elected', (server: ServerInfo) => {
      console.log('[DB Sync] New main server elected:', server.hostname);
      this.isMainServer = false;
      this.mainServerURL = `http://${server.ip}:${server.port}`;
      this.syncWithMainServer();
    });

    // Start sync process
    this.startSync();
  }

  /**
   * Queue a write operation
   */
  queueOperation(type: 'create' | 'update' | 'delete', collection: string, data: any): void {
    const operation: SyncOperation = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      type,
      collection,
      data,
      serverId: this.getServerId()
    };

    this.syncQueue.operations.push(operation);
    this.saveSyncQueue();

    // If main server, apply immediately
    if (this.isMainServer) {
      this.applyOperation(operation);
    } else {
      // If client, send to main server
      this.sendToMainServer(operation);
    }
  }

  /**
   * Send operation to main server
   */
  private async sendToMainServer(operation: SyncOperation): Promise<void> {
    if (!this.mainServerURL) {
      console.warn('[DB Sync] No main server available, queuing operation');
      return;
    }

    try {
      const response = await fetch(`${this.mainServerURL}/api/db-sync/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(operation),
        signal: AbortSignal.timeout(this.SYNC_TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      // Remove from queue on success
      this.syncQueue.operations = this.syncQueue.operations.filter(op => op.id !== operation.id);
      this.saveSyncQueue();
    } catch (error) {
      console.error('[DB Sync] Failed to send operation to main server:', error);
      // Operation stays in queue for retry
    }
  }

  /**
   * Apply operation locally
   */
  private applyOperation(operation: SyncOperation): void {
    console.log(`[DB Sync] Applying ${operation.type} operation on ${operation.collection}`);
    // This will be called by the database layer
    // The actual application logic is handled by the database stores
  }

  /**
   * Sync with main server
   */
  private async syncWithMainServer(): Promise<void> {
    if (this.isMainServer || !this.mainServerURL) return;

    try {
      // Get pending operations from main server
      const response = await fetch(`${this.mainServerURL}/api/db-sync/pending`, {
        signal: AbortSignal.timeout(this.SYNC_TIMEOUT)
      });

      if (!response.ok) return;

      const { operations } = await response.json();
      
      // Apply all pending operations
      for (const op of operations) {
        this.applyOperation(op);
      }

      this.syncQueue.lastSyncTime = Date.now();
      this.saveSyncQueue();
    } catch (error) {
      console.error('[DB Sync] Failed to sync with main server:', error);
    }
  }

  /**
   * Start periodic sync
   */
  private startSync(): void {
    if (this.syncInterval) return;

    this.syncInterval = setInterval(() => {
      if (!this.isMainServer) {
        this.syncWithMainServer();
      }
    }, this.SYNC_INTERVAL);
  }

  /**
   * Stop sync
   */
  stopSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Get pending operations
   */
  getPendingOperations(): SyncOperation[] {
    return this.syncQueue.operations;
  }

  /**
   * Get server ID
   */
  private getServerId(): string {
    const lanServer = getLANServer();
    return lanServer?.getMainServer()?.id || 'unknown';
  }

  /**
   * Save sync queue to localStorage
   */
  private saveSyncQueue(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('dbSyncQueue', JSON.stringify(this.syncQueue));
    } catch (e) {
      console.error('[DB Sync] Failed to save sync queue:', e);
    }
  }

  /**
   * Load sync queue from localStorage
   */
  private loadSyncQueue(): void {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem('dbSyncQueue');
      if (saved) {
        this.syncQueue = JSON.parse(saved);
      }
    } catch (e) {
      console.error('[DB Sync] Failed to load sync queue:', e);
    }
  }

  /**
   * Get sync status
   */
  getStatus() {
    return {
      isMainServer: this.isMainServer,
      mainServerURL: this.mainServerURL,
      pendingOperations: this.syncQueue.operations.length,
      lastSyncTime: this.syncQueue.lastSyncTime,
      operations: this.syncQueue.operations
    };
  }
}

// Singleton instance
let syncManager: DatabaseSyncManager | null = null;

export function initDBSync(): DatabaseSyncManager {
  if (!syncManager) {
    syncManager = new DatabaseSyncManager();
    syncManager.initialize();
  }
  return syncManager;
}

export function getDBSync(): DatabaseSyncManager | null {
  return syncManager;
}

export type { SyncOperation, SyncQueue };
