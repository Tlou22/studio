
'use client';

const DB_NAME = 'TaxiWavDB';
const STORE_NAME = 'customRecordings';
const USER_PHRASES_STORE_NAME = 'userPhrases';
const DISPLAY_PHRASES_STORE_NAME = 'displayPhrases';
const DISPLAY_CATEGORIES_STORE_NAME = 'displayCategories';
const FAVORITE_LOCATIONS_STORE_NAME = 'favoriteLocations';
const DB_VERSION = 6;

let db: IDBDatabase | null = null;

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(db);
    }

    if (!('indexedDB' in window)) {
        return reject(new Error('IndexedDB not supported on this device.'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB error:', request.error);
      reject(new Error(`Database error: ${request.error?.message}`));
    };

    request.onsuccess = () => {
      db = request.result;
      db.onclose = () => {
        // Connection closed, nullify to force re-opening
        db = null;
        console.log("IndexedDB connection closed.");
      };
      resolve(db);
    };
    
    request.onblocked = () => {
        console.warn('IndexedDB is blocked. Please close other tabs with this app open.');
        reject(new Error('Database is blocked. Please close other instances of the app.'));
    };

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      const transaction = (event.target as IDBOpenDBRequest).transaction;

      if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
        dbInstance.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(USER_PHRASES_STORE_NAME)) {
        dbInstance.createObjectStore(USER_PHRASES_STORE_NAME, { keyPath: 'id' });
      }
       if (!dbInstance.objectStoreNames.contains(DISPLAY_PHRASES_STORE_NAME)) {
        dbInstance.createObjectStore(DISPLAY_PHRASES_STORE_NAME, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(DISPLAY_CATEGORIES_STORE_NAME)) {
        dbInstance.createObjectStore(DISPLAY_CATEGORIES_STORE_NAME, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(FAVORITE_LOCATIONS_STORE_NAME)) {
        dbInstance.createObjectStore(FAVORITE_LOCATIONS_STORE_NAME, { keyPath: 'id' });
      }

      if (transaction) {
          const phraseStore = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);
          if (!phraseStore.indexNames.contains('categoryId')) {
            phraseStore.createIndex('categoryId', 'categoryId', { unique: false });
          }
      }
    };
  });
};

const performTransaction = <T>(storeName: string | string[], mode: IDBTransactionMode, action: (stores: IDBObjectStore[]) => IDBRequest<T>): Promise<T> => {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openDB();
      const transaction = db.transaction(storeName, mode);
      const stores = Array.isArray(storeName) ? storeName.map(name => transaction.objectStore(name)) : [transaction.objectStore(storeName)];
      const request = action(stores);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.error('IDBRequest error:', request.error);
        reject(new Error(`Database action failed: ${request.error?.message}`));
      };
      transaction.onerror = () => {
        console.error('IDBTransaction error:', transaction.error);
        reject(new Error(`Database transaction failed: ${transaction.error?.message}`));
      };
    } catch (error) {
        reject(error);
    }
  });
};

export const saveRecording = async (id: string, blob: Blob): Promise<void> => {
    await performTransaction(STORE_NAME, 'readwrite', stores => stores[0].put({ id, blob }));
};

export const getRecording = async (id: string): Promise<Blob | null> => {
    const result = await performTransaction(STORE_NAME, 'readonly', stores => stores[0].get(id));
    return result ? (result as any).blob : null;
};

export const getAllRecordings = async (): Promise<Record<string, Blob>> => {
    const allItems = await performTransaction(STORE_NAME, 'readonly', stores => stores[0].getAll()) as { id: string, blob: Blob }[];
    const recordings: Record<string, Blob> = {};
    allItems.forEach(item => {
        recordings[item.id] = item.blob;
    });
    return recordings;
};

export const deleteRecording = async (id: string): Promise<void> => {
    await performTransaction(STORE_NAME, 'readwrite', stores => stores[0].delete(id));
};

export const clearAllRecordings = async (): Promise<void> => {
    await performTransaction(STORE_NAME, 'readwrite', stores => stores[0].clear());
};

// --- User Phrases Functions (For Voice) ---

export interface UserPhrase {
  id: string;
  text: string;
  blob: Blob;
}

export const saveUserPhrase = async (phrase: UserPhrase): Promise<void> => {
  await performTransaction(USER_PHRASES_STORE_NAME, 'readwrite', stores => stores[0].put(phrase));
};

export const getAllUserPhrases = async (): Promise<UserPhrase[]> => {
    return performTransaction(USER_PHRASES_STORE_NAME, 'readonly', stores => stores[0].getAll());
};

export const deleteUserPhrase = async (id: string): Promise<void> => {
    await performTransaction(USER_PHRASES_STORE_NAME, 'readwrite', stores => stores[0].delete(id));
};

export const clearAllUserPhrases = async (): Promise<void> => {
    await performTransaction(USER_PHRASES_STORE_NAME, 'readwrite', stores => stores[0].clear());
}

// --- Display Phrases & Categories Functions (For Text) ---

export interface DisplayCategory {
  id: string;
  name: string;
}
export interface DisplayPhrase {
  id: string;
  text: string;
  pinned?: boolean;
  categoryId?: string | null;
}

export const saveDisplayPhrase = async (phrase: DisplayPhrase): Promise<void> => {
  await performTransaction(DISPLAY_PHRASES_STORE_NAME, 'readwrite', stores => stores[0].put(phrase));
};

export const getAllDisplayPhrases = async (): Promise<DisplayPhrase[]> => {
    const phrases = await performTransaction(DISPLAY_PHRASES_STORE_NAME, 'readonly', stores => stores[0].getAll()) as DisplayPhrase[];
    // Sort by pinned status first (true comes first), then by creation date descending
    return phrases.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return parseInt(b.id) - parseInt(a.id);
    });
};

export const deleteDisplayPhrase = async (id: string): Promise<void> => {
    await performTransaction(DISPLAY_PHRASES_STORE_NAME, 'readwrite', stores => stores[0].delete(id));
};

export const saveDisplayCategory = async (category: DisplayCategory): Promise<void> => {
    await performTransaction(DISPLAY_CATEGORIES_STORE_NAME, 'readwrite', stores => stores[0].put(category));
};

export const getAllDisplayCategories = async (): Promise<DisplayCategory[]> => {
    const categories = await performTransaction(DISPLAY_CATEGORIES_STORE_NAME, 'readonly', stores => stores[0].getAll()) as DisplayCategory[];
    return categories.sort((a,b) => a.name.localeCompare(b.name));
};

export const deleteDisplayCategory = async (id: string, name: string): Promise<void> => {
    const db = await openDB();
    const transaction = db.transaction([DISPLAY_PHRASES_STORE_NAME, DISPLAY_CATEGORIES_STORE_NAME], 'readwrite');
    
    // Delete the category itself
    const categoryStore = transaction.objectStore(DISPLAY_CATEGORIES_STORE_NAME);
    categoryStore.delete(id);

    // Update all phrases in that category to be uncategorized
    const phraseStore = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);
    const categoryIndex = phraseStore.index('categoryId');
    const request = categoryIndex.openCursor(IDBKeyRange.only(id));

    return new Promise((resolve, reject) => {
        request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) {
                const phrase = cursor.value;
                phrase.categoryId = null;
                cursor.update(phrase);
                cursor.continue();
            }
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

// --- Favorite Locations Functions ---

export interface FavoriteLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export const saveFavoriteLocation = async (location: FavoriteLocation): Promise<void> => {
  await performTransaction(FAVORITE_LOCATIONS_STORE_NAME, 'readwrite', stores => stores[0].put(location));
};

export const getAllFavoriteLocations = async (): Promise<FavoriteLocation[]> => {
    const locations = await performTransaction(FAVORITE_LOCATIONS_STORE_NAME, 'readonly', stores => stores[0].getAll()) as FavoriteLocation[];
    return locations.sort((a,b) => a.name.localeCompare(b.name));
};

export const deleteFavoriteLocation = async (id: string): Promise<void> => {
    await performTransaction(FAVORITE_LOCATIONS_STORE_NAME, 'readwrite', stores => stores[0].delete(id));
};

// --- Batch Operations ---

export const deleteMultipleDisplayPhrases = async (ids: string[]): Promise<void> => {
    const db = await openDB();
    const transaction = db.transaction([DISPLAY_PHRASES_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);
    ids.forEach(id => store.delete(id));

    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

export const updateMultipleDisplayPhrases = async (ids: string[], updates: Partial<Omit<DisplayPhrase, 'id'>>): Promise<void> => {
    const db = await openDB();
    const transaction = db.transaction([DISPLAY_PHRASES_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);

    const promises = ids.map(id => {
        return new Promise<void>((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = () => {
                const phrase = getRequest.result;
                if (phrase) {
                    const updatedPhrase = { ...phrase, ...updates };
                    const putRequest = store.put(updatedPhrase);
                    putRequest.onsuccess = () => resolve();
                    putRequest.onerror = () => reject(putRequest.error);
                } else {
                    resolve(); // Just resolve if phrase not found
                }
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    });

    await Promise.all(promises);

    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};
