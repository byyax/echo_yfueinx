// ===== 回忆录大图存储：IndexedDB =====
// 回忆录里的照片/贴纸是 base64，放在 localStorage 很容易把 5MB 写满，
// 然后照片、草稿和日历一起被吞。这里把 __memories / __memoryTrash 单独放 IndexedDB，
// localStorage 只保留轻量的日历数据。
(function () {
  const DB_NAME = 'echo_memory_store';
  const STORE = 'memory_data';
  const KEY = 'latest';
  let dbPromise = null;
  let ready = false;

  function openDb() {
    if (!window.indexedDB) return Promise.reject(new Error('no-indexeddb'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error || new Error('memory-db-open-failed')); };
      req.onblocked = () => { dbPromise = null; reject(new Error('memory-db-blocked')); };
    });
    return dbPromise;
  }

  function readDb() {
    return openDb().then(db => new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('memory-read-failed'));
    }));
  }

  function writeDb(memories, trash) {
    return openDb().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({
        id: KEY,
        memories: Array.isArray(memories) ? memories : [],
        trash: Array.isArray(trash) ? trash : [],
        savedAt: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('memory-write-failed'));
    }));
  }

  window.memoryStoreSave = function (memories, trash) {
    if (!ready) return Promise.resolve(false);
    return writeDb(memories, trash).then(() => true).catch(() => false);
  };

  // 未保存的编辑草稿也放 IndexedDB：照片多的时候 localStorage 写不下，
  // 但草稿不能因此丢掉。
  window.memoryStoreSaveDraft = function (entryId, page) {
    if (!ready) return Promise.resolve(false);
    return openDb().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({
        id: 'draft',
        entryId: String(entryId || ''),
        page,
        savedAt: Date.now()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('draft-write-failed'));
    })).catch(() => false);
  };

  window.memoryStoreLoadDraft = function () {
    if (!ready) return Promise.resolve(null);
    return openDb().then(db => new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get('draft');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('draft-read-failed'));
    })).catch(() => null);
  };

  window.memoryStoreClearDraft = function () {
    if (!ready) return Promise.resolve(false);
    return openDb().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete('draft');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('draft-clear-failed'));
    })).catch(() => false);
  };

  function stripMemoriesFromCalendar() {
    try {
      const raw = JSON.parse(localStorage.getItem('echo_calendar') || '{}');
      if (!raw || typeof raw !== 'object') return;
      raw.__memories = [];
      raw.__memoryTrash = [];
      localStorage.setItem('echo_calendar', JSON.stringify(raw));
    } catch (e) {}
  }

  readDb().then(record => {
    ready = true;
    window.__memoryStoreReady = true;
    if (record && (Array.isArray(record.memories) || Array.isArray(record.trash))) {
      if (typeof calendarData === 'object' && calendarData) {
        calendarData.__memories = Array.isArray(record.memories) ? record.memories : [];
        calendarData.__memoryTrash = Array.isArray(record.trash) ? record.trash : [];
        stripMemoriesFromCalendar();
        if (typeof memoryBookRender === 'function') memoryBookRender();
      }
    } else if (typeof calendarData === 'object' && calendarData) {
      // 第一次升级：把旧的 localStorage 回忆录搬进 IndexedDB。
      writeDb(calendarData.__memories || [], calendarData.__memoryTrash || []).then(() => {
        stripMemoriesFromCalendar();
      }).catch(() => {});
    }
  }).catch(() => {
    ready = false;
    window.__memoryStoreReady = false;
  });
})();
