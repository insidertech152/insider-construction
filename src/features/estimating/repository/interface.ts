import {
  QuoteDocument,
  ClientParty,
  LibraryItem,
  EstimatingSettings,
} from '../types';

export interface IEstimatingRepository {
  // Quotes CRUD
  getQuotes(): Promise<QuoteDocument[]>;
  getQuoteById(id: string): Promise<QuoteDocument | null>;
  saveQuote(quote: QuoteDocument): Promise<QuoteDocument>;
  deleteQuote(id: string): Promise<boolean>;

  // Clients
  getClients(): Promise<ClientParty[]>;

  // Library Items
  getLibraryItems(): Promise<LibraryItem[]>;
  saveLibraryItem(item: LibraryItem): Promise<LibraryItem>;
  deleteLibraryItem(id: string): Promise<boolean>;

  // Settings
  getSettings(): Promise<EstimatingSettings>;
  saveSettings(settings: EstimatingSettings): Promise<EstimatingSettings>;
}
