import Dexie, { type Table } from 'dexie';
import type {
  ClothingItem,
  Outfit,
  CalendarEntry,
  ShoppingVerdict,
  PackingTrip,
} from '../types';

export class OpenGomartDatabase extends Dexie {
  items!: Table<ClothingItem, number>;
  outfits!: Table<Outfit, number>;
  calendarLogs!: Table<CalendarEntry, number>;
  shoppingVerdicts!: Table<ShoppingVerdict, number>;
  trips!: Table<PackingTrip, number>;

  constructor() {
    super('OpenGomartDB');
    this.version(1).stores({
      items: '++id, category, color, wearCount, lastWorn, isFavorite, createdAt',
      outfits: '++id, occasion, isFavorite, wearCount, createdAt',
      calendarLogs: '++id, date, outfitId',
      shoppingVerdicts: '++id, verdict, category, createdAt',
      trips: '++id, startDate, endDate, createdAt',
    });
  }
}

export const db = new OpenGomartDatabase();
