/**
 * Server-only database module
 * This module uses file-based storage and is ONLY imported in API routes
 * It should NEVER be imported in client components
 */

import fs from 'fs';
import path from 'path';
import type { DatabaseConfig, RegNumberSettings } from '@/types';

const DB_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DB_DIR, 'database.json');

// Database configuration
const dbConfig: DatabaseConfig = {
  type: 'sqlite',
  name: 'pms_database',
  version: 4,
};

// Database schema version
const SCHEMA_VERSION = '1.0';

class ServerDatabase {
  private static instance: ServerDatabase;
  private store: Map<string, unknown[]>;
  private isInitialized: boolean = false;

  private constructor() {
    this.store = new Map();
    console.log('Server DB: Initializing...');
    this.loadFromFile();
    // Initialize stores if not loaded from file
    if (!this.isInitialized) {
      console.log('Server DB: No data loaded from file, initializing empty stores');
      this.initializeStores();
      this.isInitialized = true;
    } else {
      console.log('Server DB: Data loaded from file, skipping initialization');
    }
  }

  public static getInstance(): ServerDatabase {
    if (!ServerDatabase.instance) {
      ServerDatabase.instance = new ServerDatabase();
    }
    return ServerDatabase.instance;
  }

  private ensureDbDir(): void {
    const dbDir = DB_DIR;
    console.log(`Server DB: DB_DIR = ${dbDir}, process.cwd() = ${process.cwd()}`);
    if (!fs.existsSync(dbDir)) {
      console.log(`Server DB: Creating directory: ${dbDir}`);
      fs.mkdirSync(dbDir, { recursive: true });
    }
  }

  private loadFromFile(): void {
    try {
      this.ensureDbDir();
      console.log(`Server DB: Checking for database file at: ${DB_FILE}`);
      if (fs.existsSync(DB_FILE)) {
        const data = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(data);
        console.log(`Server DB: Loaded from file, collections: ${Object.keys(parsed).length}, customers: ${parsed.customers?.length || 0}`);
        // Clear existing data and reload
        this.store.clear();
        Object.keys(parsed).forEach(key => {
          this.store.set(key, parsed[key]);
        });
        this.isInitialized = true;
      } else {
        console.log(`Server DB: No existing database file found at ${DB_FILE}`);
      }
    } catch (error) {
      console.error('Server DB: Failed to load from file:', error);
    }
  }

  private saveToFile(): void {
    try {
      this.ensureDbDir();
      const data: Record<string, unknown[]> = {};
      this.store.forEach((value, key) => {
        data[key] = value;
      });
      const jsonStr = JSON.stringify(data, null, 2);
      fs.writeFileSync(DB_FILE, jsonStr, 'utf-8');
      console.log(`Server DB: Saved to ${DB_FILE}, size: ${jsonStr.length} bytes, collections: ${Object.keys(data).length}`);
    } catch (error) {
      console.error('Server DB: Failed to save to file:', error);
    }
  }

  private initializeStores(): void {
    const collections = [
      'patients',
      'visits',
      'investigations',
      'voiceNotes',
      'patientTags',
      'feeExemptions',
      'feeHistory',
      'prescriptionHistory',
      'materiaMedica',
      'materiaMedicaBooks',
      'materiaMedicaBookPages',
      'materiaMedicaSearchIndex',
      'materiaMedicaBookmarks',
      'materiaMedicaReadingHistory',
      'materiaMedicaAISearchCache',
      'fees',
      'users',
      'roles',
      'permissions',
      'activityLogs',
      'staffMessages',
      'sessions',
      'roleTemplates',
      'settings',
      'appointments',
      'slots',
      'queueConfigs',
      'queueItems',
      'queueEvents',
      'tokenSettings',
      'feeTypes',
      'billingQueue',
      'billingReceipts',
      'medicineBills',
      'medicineAmountMemory',
      'materiaMedicaBookEmbeddings',
      // Licensing collections
      'customers',
      'purchase_plans',
      'licenses',
      'license_usage',
      'license_audit_log',
      'active_computer_sessions',
    ];

    collections.forEach(collection => {
      if (!this.store.has(collection)) {
        this.store.set(collection, []);
      }
    });
  }

  public getAll<T>(collection: string): T[] {
    // Always reload from file to ensure fresh data
    this.loadFromFile();
    return (this.store.get(collection) || []) as T[];
  }

  public getById<T>(collection: string, id: string): T | undefined {
    // Always reload from file to ensure fresh data
    this.loadFromFile();
    const items = this.store.get(collection) || [];
    console.log(`Server DB: Looking for ${id} in ${collection}, found ${items.length} items`);
    const found = (items as any[]).find((item: any) => item.id === id) as T | undefined;
    console.log(`Server DB: Search result: ${found ? 'found' : 'not found'}`);
    return found;
  }

  public create<T extends Record<string, unknown>>(
    collection: string,
    item: T
  ): T & { id: string; createdAt: Date; updatedAt: Date } {
    const id = this.generateId();
    const now = new Date();
    const newItem = {
      ...item,
      id,
      createdAt: now,
      updatedAt: now,
    };

    const items = this.store.get(collection) || [];
    items.push(newItem);
    this.store.set(collection, items);
    console.log(`Server DB: Created ${collection}/${id}, total items: ${items.length}`);
    this.saveToFile();

    return newItem as T & { id: string; createdAt: Date; updatedAt: Date };
  }

  public update<T extends { id: string }>(
    collection: string,
    id: string,
    updates: Record<string, unknown>
  ): T | undefined {
    const items = this.store.get(collection) || [];
    const index = (items as any[]).findIndex((item: any) => item.id === id);

    if (index === -1) {
      return undefined;
    }

    const updated = {
      ...(items as any[])[index],
      ...updates,
      updatedAt: new Date(),
    };

    (items as any[])[index] = updated;
    this.store.set(collection, items);
    this.saveToFile();

    return updated as T;
  }

  public delete(collection: string, id: string): boolean {
    const items = this.store.get(collection) || [];
    const index = (items as any[]).findIndex((item: any) => item.id === id);

    if (index === -1) {
      return false;
    }

    (items as any[]).splice(index, 1);
    this.store.set(collection, items);
    this.saveToFile();

    return true;
  }

  public search<T>(collection: string, query: string, fields: string[]): T[] {
    const items = this.store.get(collection) || [];
    const lowerQuery = query.toLowerCase();

    return (items as any[]).filter((item: any) =>
      fields.some(field => {
        const value = item[field];
        return value && String(value).toLowerCase().includes(lowerQuery);
      })
    ) as T[];
  }

  public count(collection: string): number {
    return (this.store.get(collection) || []).length;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export singleton instance
export const serverDb = ServerDatabase.getInstance();
