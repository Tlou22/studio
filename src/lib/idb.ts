'use client';

const DB_NAME = 'TaxiWavDB';
const STORE_NAME = 'customRecordings';
const USER_PHRASES_STORE_NAME = 'userPhrases';
const DISPLAY_PHRASES_STORE_NAME = 'displayPhrases';
const DB_VERSION = 3;

let db: IDBDatabase | null = null;

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(db);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB error:', request.error);
      reject('Error opening IndexedDB.');
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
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

export const saveRecording = async (id: string, blob: Blob): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put({ id, blob });

    request.onsuccess = () => resolve();
    request.onerror = () => {
      console.error('Save recording error:', request.error);
      reject('Could not save recording.');
    };
  });
};

export const getRecording = async (id: string): Promise<Blob | null> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => {
            resolve(request.result ? request.result.blob : null);
        };
        request.onerror = () => {
            console.error('Get recording error:', request.error);
            reject('Could not retrieve recording.');
        };
    });
};

export const getAllRecordings = async (): Promise<Record<string, Blob>> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            const recordings: Record<string, Blob> = {};
            request.result.forEach(item => {
                recordings[item.id] = item.blob;
            });
            resolve(recordings);
        };
        request.onerror = () => {
            console.error('Get all recordings error:', request.error);
            reject('Could not retrieve recordings.');
        };
    });
};


export const deleteRecording = async (id: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Delete recording error:', request.error);
            reject('Could not delete recording.');
        };
    });
};

export const clearAllRecordings = async (): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Clear all error:', request.error);
            reject('Could not clear all recordings.');
        };
    });
};

// --- User Phrases Functions (For Voice) ---

export interface UserPhrase {
  id: string;
  text: string;
  blob: Blob;
}

export const saveUserPhrase = async (phrase: UserPhrase): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([USER_PHRASES_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(USER_PHRASES_STORE_NAME);
    const request = store.put(phrase); 

    request.onsuccess = () => resolve();
    request.onerror = () => {
      console.error('Save user phrase error:', request.error);
      reject('Could not save user phrase.');
    };
  });
};

export const getAllUserPhrases = async (): Promise<UserPhrase[]> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([USER_PHRASES_STORE_NAME], 'readonly');
        const store = transaction.objectStore(USER_PHRASES_STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result);
        };
        request.onerror = () => {
            console.error('Get all user phrases error:', request.error);
            reject('Could not retrieve user phrases.');
        };
    });
};

export const deleteUserPhrase = async (id: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([USER_PHRASES_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(USER_PHRASES_STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Delete user phrase error:', request.error);
            reject('Could not delete user phrase.');
        };
    });
};

export const clearAllUserPhrases = async (): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([USER_PHRASES_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(USER_PHRASES_STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Clear all user phrases error:', request.error);
            reject('Could not clear all user phrases.');
        };
    });
}

// --- Display Phrases Functions (For Text) ---

export interface DisplayPhrase {
  id: string;
  text: string;
}

export const saveDisplayPhrase = async (phrase: DisplayPhrase): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([DISPLAY_PHRASES_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);
    const request = store.put(phrase);

    request.onsuccess = () => resolve();
    request.onerror = () => {
      console.error('Save display phrase error:', request.error);
      reject('Could not save display phrase.');
    };
  });
};

export const getAllDisplayPhrases = async (): Promise<DisplayPhrase[]> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([DISPLAY_PHRASES_STORE_NAME], 'readonly');
        const store = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result.sort((a,b) => parseInt(b.id) - parseInt(a.id))); // Show newest first
        };
        request.onerror = () => {
            console.error('Get all display phrases error:', request.error);
            reject('Could not retrieve display phrases.');
        };
    });
};

export const deleteDisplayPhrase = async (id: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([DISPLAY_PHRASES_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(DISPLAY_PHRASES_STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Delete display phrase error:', request.error);
            reject('Could not delete display phrase.');
        };
    });
};
