import { IEstimatingRepository } from './interface';
import {
  QuoteDocument,
  ClientParty,
  LibraryItem,
  EstimatingSettings,
} from '../types';
import {
  MOCK_QUOTES,
  MOCK_CLIENTS,
  MOCK_LIBRARY_ITEMS,
  INITIAL_SETTINGS,
} from '../mockData';

const KEYS = {
  QUOTES: 'estimating_quotes_v1',
  CLIENTS: 'estimating_clients_v1',
  LIBRARY: 'estimating_library_v1',
  SETTINGS: 'estimating_settings_v1',
};

export class LocalStorageEstimatingRepository implements IEstimatingRepository {
  private quotes: QuoteDocument[];
  private clients: ClientParty[];
  private libraryItems: LibraryItem[];
  private settings: EstimatingSettings;

  constructor() {
    this.quotes = this.loadFromStorage(KEYS.QUOTES, MOCK_QUOTES);
    this.clients = this.loadFromStorage(KEYS.CLIENTS, MOCK_CLIENTS);
    this.libraryItems = this.loadFromStorage(KEYS.LIBRARY, MOCK_LIBRARY_ITEMS);
    this.settings = this.loadFromStorage(KEYS.SETTINGS, INITIAL_SETTINGS);
  }

  private loadFromStorage<T>(key: string, defaultValue: T): T {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(key);
        if (stored) {
          return JSON.parse(stored);
        }
      }
    } catch (e) {
      console.warn(`Failed to parse ${key} from storage, using defaults:`, e);
    }
    return defaultValue;
  }

  private saveToStorage<T>(key: string, value: T): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (e) {
      console.warn(`Failed to save ${key} to storage:`, e);
    }
  }

  async getQuotes(): Promise<QuoteDocument[]> {
    return [...this.quotes];
  }

  async getQuoteById(id: string): Promise<QuoteDocument | null> {
    const found = this.quotes.find((q) => q.id === id);
    return found ? JSON.parse(JSON.stringify(found)) : null;
  }

  async saveQuote(quote: QuoteDocument): Promise<QuoteDocument> {
    const idx = this.quotes.findIndex((q) => q.id === quote.id);
    const updated = {
      ...quote,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      this.quotes[idx] = updated;
    } else {
      this.quotes.unshift(updated);
    }
    this.saveToStorage(KEYS.QUOTES, this.quotes);
    return JSON.parse(JSON.stringify(updated));
  }

  async deleteQuote(id: string): Promise<boolean> {
    const prevLen = this.quotes.length;
    this.quotes = this.quotes.filter((q) => q.id !== id);
    if (this.quotes.length !== prevLen) {
      this.saveToStorage(KEYS.QUOTES, this.quotes);
      return true;
    }
    return false;
  }

  async getClients(): Promise<ClientParty[]> {
    return JSON.parse(JSON.stringify(this.clients));
  }

  async getLibraryItems(): Promise<LibraryItem[]> {
    return JSON.parse(JSON.stringify(this.libraryItems));
  }

  async saveLibraryItem(item: LibraryItem): Promise<LibraryItem> {
    const idx = this.libraryItems.findIndex((l) => l.id === item.id);
    if (idx >= 0) {
      this.libraryItems[idx] = item;
    } else {
      this.libraryItems.push(item);
    }
    this.saveToStorage(KEYS.LIBRARY, this.libraryItems);
    return JSON.parse(JSON.stringify(item));
  }

  async deleteLibraryItem(id: string): Promise<boolean> {
    const prevLen = this.libraryItems.length;
    this.libraryItems = this.libraryItems.filter((l) => l.id !== id);
    if (this.libraryItems.length !== prevLen) {
      this.saveToStorage(KEYS.LIBRARY, this.libraryItems);
      return true;
    }
    return false;
  }

  async getSettings(): Promise<EstimatingSettings> {
    return JSON.parse(JSON.stringify(this.settings));
  }

  async saveSettings(settings: EstimatingSettings): Promise<EstimatingSettings> {
    this.settings = { ...settings };
    this.saveToStorage(KEYS.SETTINGS, this.settings);
    return JSON.parse(JSON.stringify(this.settings));
  }
}

export const estimatingRepo = new LocalStorageEstimatingRepository();
