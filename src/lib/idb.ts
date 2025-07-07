
'use client';

const DB_NAME = 'TaxiWavDB';
const STORE_NAME = 'customRecordings';
const USER_PHRASES_STORE_NAME = 'userPhrases';
const DISPLAY_PHRASES_STORE_NAME = 'displayPhrases';
const DB_VERSION = 4;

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
      if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
        dbInstance.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(USER_PHRASES_STORE_NAME)) {
        dbInstance.createObjectStore(USER_PHRASES_STORE_NAME, { keyPath: 'id' });
      }
       if (!dbInstance.objectStoreNames.contains(DISPLAY_PHRASES_STORE_NAME)) {
        dbInstance.createObjectStore(DISPLAY_PHRASES_STORE_NAME, { keyPath: 'id' });
      }
    };
  });
};

const performTransaction = <T>(storeName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  return new Promise(async (resolve, reject) => {
    try {
      const db = await openDB();
      const transaction = db.transaction([storeName], mode);
      const store = transaction.objectStore(storeName);
      const request = action(store);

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
    await performTransaction(STORE_NAME, 'readwrite', store => store.put({ id, blob }));
};

export const getRecording = async (id: string): Promise<Blob | null> => {
    const result = await performTransaction(STORE_NAME, 'readonly', store => store.get(id));
    return result ? (result as any).blob : null;
};

export const getAllRecordings = async (): Promise<Record<string, Blob>> => {
    const allItems = await performTransaction(STORE_NAME, 'readonly', store => store.getAll()) as { id: string, blob: Blob }[];
    const recordings: Record<string, Blob> = {};
    allItems.forEach(item => {
        recordings[item.id] = item.blob;
    });
    return recordings;
};

export const deleteRecording = async (id: string): Promise<void> => {
    await performTransaction(STORE_NAME, 'readwrite', store => store.delete(id));
};

export const clearAllRecordings = async (): Promise<void> => {
    await performTransaction(STORE_NAME, 'readwrite', store => store.clear());
};

// --- User Phrases Functions (For Voice) ---

export interface UserPhrase {
  id: string;
  text: string;
  blob: Blob;
}

export const saveUserPhrase = async (phrase: UserPhrase): Promise<void> => {
  await performTransaction(USER_PHRASES_STORE_NAME, 'readwrite', store => store.put(phrase));
};

export const getAllUserPhrases = async (): Promise<UserPhrase[]> => {
    return performTransaction(USER_PHRASES_STORE_NAME, 'readonly', store => store.getAll());
};

export const deleteUserPhrase = async (id: string): Promise<void> => {
    await performTransaction(USER_PHRASES_STORE_NAME, 'readwrite', store => store.delete(id));
};

export const clearAllUserPhrases = async (): Promise<void> => {
    await performTransaction(USER_PHRASES_STORE_NAME, 'readwrite', store => store.clear());
}

// --- Display Phrases Functions (For Text) ---

export interface DisplayPhrase {
  id: string;
  text: string;
  pinned?: boolean;
}

export const saveDisplayPhrase = async (phrase: DisplayPhrase): Promise<void> => {
  await performTransaction(DISPLAY_PHRASES_STORE_NAME, 'readwrite', store => store.put(phrase));
};

export const getAllDisplayPhrases = async (): Promise<DisplayPhrase[]> => {
    const phrases = await performTransaction(DISPLAY_PHRASES_STORE_NAME, 'readonly', store => store.getAll()) as DisplayPhrase[];
    // Sort by pinned status first (true comes first), then by creation date descending
    return phrases.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return parseInt(b.id) - parseInt(a.id);
    });
};

export const deleteDisplayPhrase = async (id: string): Promise<void> => {
    await performTransaction(DISPLAY_PHRASES_STORE_NAME, 'readwrite', store => store.delete(id));
};
