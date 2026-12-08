
import { Case, User, StoredFile, UserChatState } from './types';

const DB_NAME = 'KheradyarDB_User';
const USERS_STORE = 'users';
const FILES_STORE = 'files';
const CASES_STORE = 'cases';
const CHAT_STATE_STORE = 'userChatStates';
const DB_VERSION = 2;

const ensureUserDBStores = (db: IDBDatabase) => {
    if (!db.objectStoreNames.contains(USERS_STORE)) {
        const usersStore = db.createObjectStore(USERS_STORE, { keyPath: 'id' });
        usersStore.createIndex('by_email', 'email', { unique: true });
    }
    if (!db.objectStoreNames.contains(FILES_STORE)) {
        const filesStore = db.createObjectStore(FILES_STORE, { keyPath: ['userId', 'name'] });
        filesStore.createIndex('by_userId', 'userId', { unique: false });
    }
    if (!db.objectStoreNames.contains(CASES_STORE)) {
        const casesStore = db.createObjectStore(CASES_STORE, { keyPath: 'id' });
        casesStore.createIndex('by_userId', 'userId', { unique: false });
    }
    if (!db.objectStoreNames.contains(CHAT_STATE_STORE)) {
        db.createObjectStore(CHAT_STATE_STORE, { keyPath: 'userId' });
    }
};

const openDBWithVersion = (version?: number): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject("IndexedDB is not supported by this browser.");
            return;
        }
        const request = version !== undefined ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            ensureUserDBStores(db);
        };
        request.onsuccess = () => {
            const db = request.result;
            db.onversionchange = () => {
                db.close();
            };
            const requiredStores = [USERS_STORE, FILES_STORE, CASES_STORE, CHAT_STATE_STORE];
            if (requiredStores.some((s) => !db.objectStoreNames.contains(s))) {
                const nextVersion = db.version + 1;
                db.close();
                openDBWithVersion(nextVersion).then(resolve, reject);
                return;
            }
            resolve(db);
        };
        request.onerror = () => {
            const err = request.error;
            if (version !== undefined && err?.name === 'VersionError') {
                openDBWithVersion(undefined).then(resolve, reject);
                return;
            }
            reject("Error opening DB: " + err);
        };
    });
};

const openDB = (): Promise<IDBDatabase> => openDBWithVersion(DB_VERSION);

export const saveUser = async (user: User): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(USERS_STORE, 'readwrite');
        const store = transaction.objectStore(USERS_STORE);
        const request = store.put(user);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Error saving user: " + request.error);
    });
};

export const getUserById = async (userId: string): Promise<User | undefined> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(USERS_STORE, 'readonly');
        const store = transaction.objectStore(USERS_STORE);
        const request = store.get(userId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject("Error getting user by ID: " + request.error);
    });
};

export const saveFileToDB = async (file: File, userId: string, isActive: boolean = true, isKnowledgeBase: boolean = true): Promise<void> => {
    const db = await openDB();
    
    // Read file bytes into a Blob to ensure we store fully copied bytes in IndexedDB
    let fileBlob: Blob;
    try {
        const arrayBuffer = await file.arrayBuffer();
        fileBlob = new Blob([arrayBuffer], { type: file.type });
    } catch (e) {
        console.warn("Failed to read file into ArrayBuffer, storing original file instead:", e);
        fileBlob = file;
    }

    const storedFile: StoredFile = { name: file.name, userId, file: fileBlob as File, isActive, isKnowledgeBase };
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const request = store.put(storedFile);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Error saving file: " + request.error);
    });
};

export const updateFileActivityInDB = async (fileName: string, userId: string, isActive: boolean): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const getRequest = store.get([userId, fileName]);

        getRequest.onsuccess = () => {
            const storedFile: StoredFile | undefined = getRequest.result;
            if (storedFile) {
                storedFile.isActive = isActive;
                store.put(storedFile);
            }
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

/**
 * Updates multiple files' activity status in a single transaction for high performance.
 */
export const updateMultipleFilesActivityInDB = async (fileNames: string[], userId: string, isActive: boolean): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        
        fileNames.forEach(name => {
            const getRequest = store.get([userId, name]);
            getRequest.onsuccess = () => {
                const storedFile: StoredFile | undefined = getRequest.result;
                if (storedFile) {
                    storedFile.isActive = isActive;
                    store.put(storedFile);
                }
            };
        });

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject("Batch update error: " + transaction.error);
    });
};

export const getFileFromDB = async (fileName: string, userId: string): Promise<File | undefined> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readonly');
        const store = transaction.objectStore(FILES_STORE);
        const request = store.get([userId, fileName]);
        request.onsuccess = () => {
            const result = request.result;
            if (!result) {
                resolve(undefined);
                return;
            }
            const blob = result.file;
            if (blob) {
                const reconstructedFile = new File([blob], result.name, { type: blob.type });
                resolve(reconstructedFile);
            } else {
                resolve(undefined);
            }
        };
        request.onerror = () => reject("Error getting file: " + request.error);
    });
};

export const getFilesFromDB = async (userId: string, isKnowledgeBase?: boolean): Promise<StoredFile[]> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readonly');
        const store = transaction.objectStore(FILES_STORE);
        const index = store.index('by_userId');
        const request = index.getAll(userId);
        request.onsuccess = () => {
            const allFiles: StoredFile[] = request.result || [];
            const processedFiles = allFiles.map(stored => {
                if (stored.file) {
                    const blob = stored.file as any;
                    stored.file = new File([blob], stored.name, { type: blob.type });
                }
                return stored;
            });
            if (isKnowledgeBase === undefined) {
                resolve(processedFiles);
            } else if (isKnowledgeBase === true) {
                // Return knowledge base files plus any legacy files (where isKnowledgeBase is undefined or true)
                resolve(processedFiles.filter(f => f.isKnowledgeBase !== false));
            } else {
                // Return files that are explicitly section/case files (where isKnowledgeBase is false)
                resolve(processedFiles.filter(f => f.isKnowledgeBase === false));
            }
        };
        request.onerror = () => reject("Error getting all files: " + request.error);
    });
};

export const updateFileTextContentInDB = async (fileName: string, userId: string, textContent: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const getRequest = store.get([userId, fileName]);

        getRequest.onsuccess = () => {
            const storedFile: StoredFile | undefined = getRequest.result;
            if (storedFile) {
                storedFile.textContent = textContent;
                store.put(storedFile);
            }
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

export const updateFileAnalysisInDB = async (
    fileName: string,
    userId: string,
    analysis: StoredFile['analysis'],
    folderCategory?: string
): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const getRequest = store.get([userId, fileName]);

        getRequest.onsuccess = () => {
            const storedFile: StoredFile | undefined = getRequest.result;
            if (storedFile) {
                storedFile.analysis = analysis;
                if (folderCategory) {
                    storedFile.folderCategory = folderCategory as any;
                }
                store.put(storedFile);
            }
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

export const updateFileProcessingStateInDB = async (
    fileName: string,
    userId: string,
    updates: Partial<Pick<StoredFile, 'folderCategory' | 'analysis' | 'textContent' | 'pageCount' | 'processingStatus' | 'processingError'>>
): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const getRequest = store.get([userId, fileName]);

        getRequest.onsuccess = () => {
            const storedFile: StoredFile | undefined = getRequest.result;
            if (storedFile) {
                Object.assign(storedFile, updates);
                store.put(storedFile);
            }
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

export const updateFileCategoryInDB = async (fileName: string, userId: string, folderCategory: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const getRequest = store.get([userId, fileName]);

        getRequest.onsuccess = () => {
            const storedFile: StoredFile | undefined = getRequest.result;
            if (storedFile) {
                storedFile.folderCategory = folderCategory as any;
                store.put(storedFile);
            }
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
};

export const deleteFileFromDB = async (fileName: string, userId: string): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, 'readwrite');
        const store = transaction.objectStore(FILES_STORE);
        const request = store.delete([userId, fileName]);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Error deleting file: " + request.error);
    });
};

export const saveCase = async (caseData: Case): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(CASES_STORE, 'readwrite');
        const store = transaction.objectStore(CASES_STORE);
        const request = store.put(caseData);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Error saving case: " + request.error);
    });
};

export const getAllCases = async (userId: string): Promise<Case[]> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(CASES_STORE, 'readonly');
        const store = transaction.objectStore(CASES_STORE);
        const index = store.index('by_userId');
        const request = index.getAll(userId);
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject("Error getting all cases: " + request.error);
    });
};

export const updateCase = async (caseData: Case): Promise<void> => {
    return saveCase(caseData);
};

export const updateCaseResearchCards = async (caseId: string, researchCards: Case['researchCards']): Promise<Case | undefined> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(CASES_STORE, 'readwrite');
        const store = transaction.objectStore(CASES_STORE);
        const getReq = store.get(caseId);
        let updated: Case | undefined;
        getReq.onsuccess = () => {
            const existing: Case | undefined = getReq.result;
            if (existing) {
                updated = { ...existing, researchCards: researchCards || [] };
                store.put(updated);
            }
        };
        transaction.oncomplete = () => resolve(updated);
        transaction.onerror = () => reject("Error updating research cards: " + transaction.error);
    });
};

export const deleteCase = async (caseId: string, userId: string): Promise<void> => {
    const db = await openDB();
    return new Promise(async (resolve, reject) => {
        const transaction = db.transaction([CASES_STORE, FILES_STORE], 'readwrite');
        const casesStore = transaction.objectStore(CASES_STORE);
        const filesStore = transaction.objectStore(FILES_STORE);

        const getRequest = casesStore.get(caseId);
        getRequest.onsuccess = () => {
            const caseToDelete: Case = getRequest.result;
            if (caseToDelete && caseToDelete.userId === userId) {
                if (caseToDelete.fileNames) {
                    caseToDelete.fileNames.forEach(fileName => {
                        filesStore.delete([userId, fileName]);
                    });
                }
                casesStore.delete(caseId);
            } else {
                 reject("Case not found or permission denied for deletion.");
            }
        };
        
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject("Transaction error on delete case: " + transaction.error);
    });
};

export const saveUserChatState = async (chatState: UserChatState): Promise<void> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(CHAT_STATE_STORE, 'readwrite');
        const store = transaction.objectStore(CHAT_STATE_STORE);
        const request = store.put(chatState);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Error saving chat state: " + request.error);
    });
};

export const getUserChatState = async (userId: string): Promise<UserChatState | undefined> => {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(CHAT_STATE_STORE, 'readonly');
        const store = transaction.objectStore(CHAT_STATE_STORE);
        const request = store.get(userId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject("Error getting chat state: " + request.error);
    });
};

// --- BACKUP & RESTORE UTILITIES (CRITICAL FOR MIGRATION & RENAME PRESERVATION) ---

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const base64ToFile = (dataurl: string, filename: string, mimeType: string): File => {
    const arr = dataurl.split(',');
    const bstr = atob(arr[arr.length - 1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mimeType });
};

export interface BackupProgress {
    phase: 'gather' | 'files' | 'cases' | 'chats' | 'finalize';
    stageText: string;
    current: number;
    total: number;
    percentage: number;
    currentFileName?: string;
}

/**
 * Bulletproof, crash-resistant download trigger for browser/iframe environments.
 * Defers URL.revokeObjectURL by 60 seconds so Chromium's download manager never encounters
 * a dead/revoked blob handle that triggers renderer crashes (Aw, Snap!).
 */
export const triggerSafeDownload = (blob: Blob, filename: string): void => {
    try {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.target = '_self';
        link.rel = 'noopener';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        
        setTimeout(() => {
            try {
                if (document.body.contains(link)) {
                    document.body.removeChild(link);
                }
                URL.revokeObjectURL(url);
            } catch (err) {
                console.warn("[SafeDownload] Cleanup notice:", err);
            }
        }, 60000);
    } catch (err) {
        console.error("[SafeDownload] Trigger error:", err);
    }
};

export const exportDatabase = async (
    onProgress?: (progress: BackupProgress) => void
): Promise<Blob> => {
    const db = await openDB();
    const parts: BlobPart[] = [];
    
    // Step 1: Gather counts and initial data
    onProgress?.({
        phase: 'gather',
        stageText: 'آماده‌سازی پایگاه داده و بررسی بخش‌ها...',
        current: 0,
        total: 100,
        percentage: 5
    });

    parts.push('{\n  "version": 3,\n  "appName": "KheradYar",\n  "timestamp": ' + Date.now() + ',\n');

    // 1. Users
    const usersData = await new Promise<any[]>((resolve) => {
        if (!db.objectStoreNames.contains(USERS_STORE)) return resolve([]);
        const tx = db.transaction(USERS_STORE, 'readonly');
        const req = tx.objectStore(USERS_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
    });
    parts.push('  "' + USERS_STORE + '": ' + JSON.stringify(usersData) + ',\n');

    // 2. Cases
    const casesData = await new Promise<any[]>((resolve) => {
        if (!db.objectStoreNames.contains(CASES_STORE)) return resolve([]);
        const tx = db.transaction(CASES_STORE, 'readonly');
        const req = tx.objectStore(CASES_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
    });
    parts.push('  "' + CASES_STORE + '": ' + JSON.stringify(casesData) + ',\n');

    // 3. Chat State (Sanitized to prevent circular or heavy file references)
    const cleanChatState = await new Promise<any[]>((resolve) => {
        if (!db.objectStoreNames.contains(CHAT_STATE_STORE)) return resolve([]);
        const tx = db.transaction(CHAT_STATE_STORE, 'readonly');
        const req = tx.objectStore(CHAT_STATE_STORE).getAll();
        req.onsuccess = () => {
            const rawStates = req.result || [];
            const sanitized = rawStates.map(state => {
                if (!state.chatSessions) return state;
                const cleanSessions: Record<string, any[]> = {};
                for (const [key, chats] of Object.entries(state.chatSessions)) {
                    if (!Array.isArray(chats)) continue;
                    cleanSessions[key] = chats.map((c: any) => ({
                        id: c.id,
                        title: c.title,
                        messages: (c.messages || []).map((m: any) => ({
                            id: m.id,
                            reasoningId: m.reasoningId,
                            role: m.role,
                            text: m.text,
                            isAnalysis: m.isAnalysis,
                            suggestedQuestions: m.suggestedQuestions,
                            auditTrail: m.auditTrail,
                            evidenceGraph: m.evidenceGraph,
                            caseLawSimulation: m.caseLawSimulation,
                            researchStage: m.researchStage,
                            responseLanguage: m.responseLanguage,
                            jurisdiction: m.jurisdiction,
                            processingProgress: m.processingProgress,
                            citationAudit: m.citationAudit
                        }))
                    }));
                }
                return {
                    userId: state.userId,
                    activeChatIds: state.activeChatIds,
                    chatSessions: cleanSessions
                };
            });
            resolve(sanitized);
        };
        req.onerror = () => resolve([]);
    });
    parts.push('  "' + CHAT_STATE_STORE + '": ' + JSON.stringify(cleanChatState) + ',\n');

    // 4. Files - Streamed key by key (CRITICAL: NEVER use getAll() on multi-megabyte files store!)
    parts.push('  "' + FILES_STORE + '": [\n');
    
    const allKeys = await new Promise<IDBValidKey[]>((resolve) => {
        if (!db.objectStoreNames.contains(FILES_STORE)) return resolve([]);
        const tx = db.transaction(FILES_STORE, 'readonly');
        const req = tx.objectStore(FILES_STORE).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
    });

    const totalFiles = allKeys.length;

    for (let i = 0; i < totalFiles; i++) {
        const key = allKeys[i];
        
        // Fetch ONLY this single file item in its own small read transaction
        const item = await new Promise<any>((resolve) => {
            try {
                const tx = db.transaction(FILES_STORE, 'readonly');
                const req = tx.objectStore(FILES_STORE).get(key);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch {
                resolve(null);
            }
        });

        if (!item) continue;

        const pct = totalFiles > 0 ? Math.round(15 + ((i + 1) / totalFiles) * 80) : 90;
        
        onProgress?.({
            phase: 'files',
            stageText: `در حال بهینه‌سازی و بسته‌بندی سند (${i + 1} از ${totalFiles})...`,
            current: i + 1,
            total: totalFiles,
            percentage: pct,
            currentFileName: item.name
        });

        const recordToSerialize: any = {
            name: item.name,
            userId: item.userId,
            isActive: item.isActive !== false,
            isKnowledgeBase: item.isKnowledgeBase !== false,
            folderCategory: item.folderCategory || 'law_books',
            pageCount: item.pageCount || 0,
            textContent: item.textContent || '',
            analysis: item.analysis || null,
            fileType: item.file?.type || item.fileType || 'application/pdf',
            originalSize: item.file?.size || item.originalSize || 0
        };

        // Only encode very small files (< 64KB) if present, to guarantee zero memory overhead
        if (item.file && item.file.size && item.file.size <= 64 * 1024) {
            try {
                recordToSerialize.fileBase64 = await fileToBase64(item.file);
            } catch {
                // Safely skip Base64
            }
        }

        // Release references immediately for GC
        item.file = null;

        parts.push('    ' + JSON.stringify(recordToSerialize));
        if (i < totalFiles - 1) {
            parts.push(',\n');
        } else {
            parts.push('\n');
        }

        // Generous yield to browser event loop (20ms) to give V8 time to run Garbage Collection
        await new Promise(r => setTimeout(r, 20));
    }

    parts.push('  ],\n');

    // LocalStorage meta & custom folders
    const localMeta = {
        kheradyar_selected_country: localStorage.getItem('kheradyar_selected_country'),
        kheradyar_ui_language: localStorage.getItem('kheradyar_ui_language'),
        kheradyar_response_language: localStorage.getItem('kheradyar_response_language'),
        kheradyar_custom_library_folders: localStorage.getItem('kheradyar_custom_library_folders')
    };
    parts.push('  "localStorage": ' + JSON.stringify(localMeta) + '\n}');

    onProgress?.({
        phase: 'finalize',
        stageText: 'پایان ساخت پکیج پشتیبان با موفقیت!',
        current: totalFiles,
        total: totalFiles,
        percentage: 100
    });

    return new Blob(parts, { type: 'application/json' });
};

export interface RestoreSummary {
    restoredFiles: number;
    restoredCases: number;
    restoredChats: number;
    targetUserId: string;
}

const resolveEffectiveTargetUserId = (explicitTargetUserId?: string): string => {
    if (explicitTargetUserId && explicitTargetUserId.trim()) {
        return explicitTargetUserId.trim();
    }
    if (typeof window !== 'undefined') {
        try {
            const scoped = (localStorage.getItem('kheradyar_active_guest_id') || '').trim();
            if (scoped) return scoped;
        } catch {}
    }
    return 'owner_workspace';
};

/**
 * Rescues any pre-existing library documents, cases, or chats stored under legacy 'default_user'
 * into the active targetUserId (e.g., 'owner_workspace') so Owner files are immediately visible.
 */
export const migrateLegacyDefaultUserRecords = async (targetUserId: string): Promise<number> => {
    if (!targetUserId || targetUserId === 'default_user' || typeof window === 'undefined' || !window.indexedDB) {
        return 0;
    }
    try {
        const db = await openDB();
        let migratedFilesCount = 0;

        if (db.objectStoreNames.contains(FILES_STORE)) {
            const legacyFiles = await new Promise<StoredFile[]>((resolve) => {
                try {
                    const tx = db.transaction(FILES_STORE, 'readonly');
                    const req = tx.objectStore(FILES_STORE).index('by_userId').getAll('default_user');
                    req.onsuccess = () => resolve(req.result || []);
                    req.onerror = () => resolve([]);
                } catch {
                    resolve([]);
                }
            });

            if (legacyFiles.length > 0) {
                const existingTargetNames = await new Promise<Set<string>>((resolve) => {
                    try {
                        const tx = db.transaction(FILES_STORE, 'readonly');
                        const req = tx.objectStore(FILES_STORE).index('by_userId').getAllKeys(targetUserId);
                        req.onsuccess = () => {
                            const names = new Set<string>();
                            for (const k of req.result || []) {
                                if (Array.isArray(k) && typeof k[1] === 'string') names.add(k[1]);
                            }
                            resolve(names);
                        };
                        req.onerror = () => resolve(new Set());
                    } catch {
                        resolve(new Set());
                    }
                });

                const BATCH = 15;
                for (let i = 0; i < legacyFiles.length; i += BATCH) {
                    const slice = legacyFiles.slice(i, i + BATCH);
                    await new Promise<void>((resolve) => {
                        const tx = db.transaction(FILES_STORE, 'readwrite');
                        const store = tx.objectStore(FILES_STORE);
                        for (const item of slice) {
                            const safeName = String(item.name || '');
                            if (!safeName) continue;
                            if (!existingTargetNames.has(safeName)) {
                                store.put({
                                    ...item,
                                    userId: targetUserId,
                                    isActive: item.isActive !== false,
                                    isKnowledgeBase: item.isKnowledgeBase !== false,
                                });
                                existingTargetNames.add(safeName);
                                migratedFilesCount++;
                            }
                            store.delete(['default_user', safeName]);
                        }
                        tx.oncomplete = () => resolve();
                        tx.onerror = () => resolve();
                    });
                }
            }
        }

        if (db.objectStoreNames.contains(CASES_STORE)) {
            const legacyCases = await new Promise<Case[]>((resolve) => {
                try {
                    const tx = db.transaction(CASES_STORE, 'readonly');
                    const req = tx.objectStore(CASES_STORE).index('by_userId').getAll('default_user');
                    req.onsuccess = () => resolve(req.result || []);
                    req.onerror = () => resolve([]);
                } catch {
                    resolve([]);
                }
            });
            if (legacyCases.length > 0) {
                await new Promise<void>((resolve) => {
                    const tx = db.transaction(CASES_STORE, 'readwrite');
                    const store = tx.objectStore(CASES_STORE);
                    for (const c of legacyCases) {
                        store.put({ ...c, userId: targetUserId });
                    }
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => resolve();
                });
            }
        }

        if (db.objectStoreNames.contains(CHAT_STATE_STORE)) {
            const legacyChat = await new Promise<UserChatState | undefined>((resolve) => {
                try {
                    const tx = db.transaction(CHAT_STATE_STORE, 'readonly');
                    const req = tx.objectStore(CHAT_STATE_STORE).get('default_user');
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => resolve(undefined);
                } catch {
                    resolve(undefined);
                }
            });
            if (legacyChat && legacyChat.chatSessions) {
                const targetChat = await new Promise<UserChatState | undefined>((resolve) => {
                    try {
                        const tx = db.transaction(CHAT_STATE_STORE, 'readonly');
                        const req = tx.objectStore(CHAT_STATE_STORE).get(targetUserId);
                        req.onsuccess = () => resolve(req.result);
                        req.onerror = () => resolve(undefined);
                    } catch {
                        resolve(undefined);
                    }
                });
                const mergedSessions: Record<string, any[]> = { ...(legacyChat.chatSessions || {}) };
                if (targetChat?.chatSessions) {
                    for (const [key, list] of Object.entries(targetChat.chatSessions)) {
                        const existingList = mergedSessions[key] || [];
                        const seenIds = new Set(existingList.map((c: any) => c.id));
                        mergedSessions[key] = [
                            ...list,
                            ...existingList.filter((c: any) => !seenIds.has(c.id)),
                        ];
                    }
                }
                const mergedState: UserChatState = {
                    userId: targetUserId,
                    chatSessions: mergedSessions,
                    activeChatIds: {
                        ...(legacyChat.activeChatIds || {}),
                        ...(targetChat?.activeChatIds || {}),
                    },
                };
                await new Promise<void>((resolve) => {
                    const tx = db.transaction(CHAT_STATE_STORE, 'readwrite');
                    const store = tx.objectStore(CHAT_STATE_STORE);
                    store.put(mergedState);
                    store.delete('default_user');
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => resolve();
                });
            }
        }

        db.close();
        return migratedFilesCount;
    } catch (err) {
        console.warn('[Migration] Non-fatal legacy record check error:', err);
        return 0;
    }
};

const clearUserRecordsFromIndex = async (
    db: IDBDatabase,
    storeName: string,
    userIdsToClear: string[]
): Promise<void> => {
    if (!db.objectStoreNames.contains(storeName)) return;
    for (const uid of userIdsToClear) {
        await new Promise<void>((resolve) => {
            try {
                const tx = db.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                if (storeName === CHAT_STATE_STORE) {
                    store.delete(uid);
                } else {
                    const idx = store.index('by_userId');
                    const cursorReq = idx.openCursor(IDBKeyRange.only(uid));
                    cursorReq.onsuccess = () => {
                        const cursor = cursorReq.result;
                        if (cursor) {
                            store.delete(cursor.primaryKey);
                            cursor.continue();
                        }
                    };
                }
                tx.oncomplete = () => resolve();
                tx.onerror = () => resolve();
            } catch {
                resolve();
            }
        });
    }
};

export const importDatabase = async (
    inputData: string | File | Blob,
    onProgress?: (progress: BackupProgress) => void,
    explicitTargetUserId?: string
): Promise<RestoreSummary> => {
    let jsonString: string;

    if (typeof inputData === 'string') {
        jsonString = inputData;
    } else {
        onProgress?.({
            phase: 'gather',
            stageText: 'در حال خواندن و رمزگشایی فایل پشتیبان...',
            current: 0,
            total: 100,
            percentage: 8
        });
        jsonString = await inputData.text();
    }

    // Strip UTF-8 BOM if present and parse safely
    const sanitizedJson = jsonString.replace(/^\uFEFF/, '').trim();
    const rawParsed = JSON.parse(sanitizedJson);
    const data = rawParsed?.data && typeof rawParsed.data === 'object' ? rawParsed.data : rawParsed;

    const effectiveUserId = resolveEffectiveTargetUserId(explicitTargetUserId);
    const db = await openDB();
    const userIdsToClear = Array.from(new Set([effectiveUserId, 'default_user']));

    let restoredCases = 0;
    let restoredChats = 0;
    let restoredFiles = 0;

    // 1. Restore Users (if present)
    if (db.objectStoreNames.contains(USERS_STORE) && Array.isArray(data[USERS_STORE]) && data[USERS_STORE].length > 0) {
        await new Promise<void>((resolve) => {
            const tx = db.transaction(USERS_STORE, 'readwrite');
            const store = tx.objectStore(USERS_STORE);
            for (const u of data[USERS_STORE]) {
                if (u && u.id) store.put(u);
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        });
    }

    // 2. Restore Cases remapped cleanly to effectiveUserId
    const rawCases: any[] = Array.isArray(data[CASES_STORE]) ? data[CASES_STORE] : [];
    if (db.objectStoreNames.contains(CASES_STORE) && rawCases.length > 0) {
        onProgress?.({
            phase: 'cases',
            stageText: `در حال بازیابی ${rawCases.length} پرونده حقوقی...`,
            current: 0,
            total: rawCases.length,
            percentage: 14
        });
        await clearUserRecordsFromIndex(db, CASES_STORE, userIdsToClear);
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(CASES_STORE, 'readwrite');
            const store = tx.objectStore(CASES_STORE);
            for (let i = 0; i < rawCases.length; i++) {
                const c = rawCases[i];
                if (!c || typeof c !== 'object') continue;
                const caseId = String(c.id || `case_${Date.now()}_${i}`);
                store.put({
                    ...c,
                    id: caseId,
                    userId: effectiveUserId,
                });
                restoredCases++;
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(new Error('Error importing cases store'));
        });
    }

    // 3. Restore Chat States (merge all legacy/backup chat states into effectiveUserId)
    const rawChatStates: any[] = Array.isArray(data[CHAT_STATE_STORE])
        ? data[CHAT_STATE_STORE]
        : data[CHAT_STATE_STORE] && typeof data[CHAT_STATE_STORE] === 'object'
          ? [data[CHAT_STATE_STORE]]
          : [];
    if (db.objectStoreNames.contains(CHAT_STATE_STORE) && rawChatStates.length > 0) {
        onProgress?.({
            phase: 'chats',
            stageText: 'در حال بازیابی تاریخچه گفتگوها و تحلیل‌ها...',
            current: 0,
            total: rawChatStates.length,
            percentage: 18
        });
        await clearUserRecordsFromIndex(db, CHAT_STATE_STORE, userIdsToClear);

        const mergedSessions: Record<string, any[]> = {};
        const mergedActiveIds: Record<string, string> = {};

        for (const state of rawChatStates) {
            if (!state || typeof state !== 'object') continue;
            if (state.chatSessions && typeof state.chatSessions === 'object') {
                for (const [sessionKey, chats] of Object.entries(state.chatSessions)) {
                    if (!Array.isArray(chats)) continue;
                    const existingList = mergedSessions[sessionKey] || [];
                    const seenIds = new Set(existingList.map((c: any) => c.id));
                    for (const chat of chats) {
                        if (chat && chat.id && !seenIds.has(chat.id)) {
                            existingList.push(chat);
                            seenIds.add(chat.id);
                            restoredChats++;
                        }
                    }
                    mergedSessions[sessionKey] = existingList;
                }
            }
            if (state.activeChatIds && typeof state.activeChatIds === 'object') {
                Object.assign(mergedActiveIds, state.activeChatIds);
            }
        }

        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(CHAT_STATE_STORE, 'readwrite');
            const store = tx.objectStore(CHAT_STATE_STORE);
            store.put({
                userId: effectiveUserId,
                chatSessions: mergedSessions,
                activeChatIds: mergedActiveIds,
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(new Error('Error importing chat states store'));
        });
    }

    // 4. Restore Files (Library Documents + Case Files) in reliable batched transactions
    const rawFiles: any[] = Array.isArray(data[FILES_STORE]) ? data[FILES_STORE] : [];
    if (db.objectStoreNames.contains(FILES_STORE) && rawFiles.length > 0) {
        await clearUserRecordsFromIndex(db, FILES_STORE, userIdsToClear);

        // Deduplicate records by file name (prefer entry with richer textContent if duplicate exists)
        const dedupedByName = new Map<string, any>();
        for (let i = 0; i < rawFiles.length; i++) {
            const raw = rawFiles[i];
            if (!raw || typeof raw !== 'object') continue;
            const safeName = String(raw.name || raw.fileName || `document_${i + 1}.txt`).trim();
            if (!safeName) continue;
            const existing = dedupedByName.get(safeName);
            if (!existing || String(raw.textContent || '').length >= String(existing.textContent || '').length) {
                dedupedByName.set(safeName, { ...raw, name: safeName });
            }
        }

        const uniqueFiles = Array.from(dedupedByName.values());
        const totalFiles = uniqueFiles.length;
        const BATCH_SIZE = 15;

        for (let start = 0; start < totalFiles; start += BATCH_SIZE) {
            const batch = uniqueFiles.slice(start, start + BATCH_SIZE);

            await new Promise<void>((resolve, reject) => {
                const tx = db.transaction(FILES_STORE, 'readwrite');
                const store = tx.objectStore(FILES_STORE);

                for (let idx = 0; idx < batch.length; idx++) {
                    const src = batch[idx];
                    const safeName = src.name;
                    let fileObj: File | undefined;

                    if (typeof src.fileBase64 === 'string' && src.fileBase64.includes(',')) {
                        try {
                            fileObj = base64ToFile(
                                src.fileBase64,
                                safeName,
                                src.fileType || 'application/octet-stream'
                            );
                        } catch (e) {
                            console.warn('Skipping invalid fileBase64 for', safeName, e);
                        }
                    }

                    if (!fileObj) {
                        const textPayload = typeof src.textContent === 'string' ? src.textContent : '';
                        fileObj = new File([textPayload], safeName, {
                            type: 'text/plain;charset=utf-8',
                        });
                    }

                    const restoredText = typeof src.textContent === 'string' ? src.textContent : '';
                    const cleanRecord: StoredFile = {
                        name: safeName,
                        userId: effectiveUserId,
                        file: fileObj,
                        isActive: src.isActive !== false,
                        isKnowledgeBase: src.isKnowledgeBase !== false,
                        folderCategory: src.folderCategory || src.analysis?.folderCategory || 'law_books',
                        pageCount: typeof src.pageCount === 'number' ? src.pageCount : 0,
                        textContent: restoredText,
                        analysis: src.analysis || undefined,
                        processingStatus: src.processingStatus || (restoredText.trim().length < 20 ? 'error' : 'complete'),
                        processingError: src.processingError,
                    };

                    store.put(cleanRecord);
                    restoredFiles++;
                }

                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(new Error(`Error importing files batch starting at ${start}`));
            });

            const processedCount = Math.min(totalFiles, start + batch.length);
            const pct = totalFiles > 0 ? Math.round(20 + (processedCount / totalFiles) * 76) : 95;
            onProgress?.({
                phase: 'files',
                stageText: `در حال بازیابی اسناد کتابخانه (${processedCount} از ${totalFiles})...`,
                current: processedCount,
                total: totalFiles,
                percentage: pct,
                currentFileName: batch[batch.length - 1]?.name,
            });

            // Yield briefly so UI renders progress smoothly and GC clears temporary blobs
            await new Promise((r) => setTimeout(r, 8));
        }
    }

    db.close();

    if (data.localStorage && typeof data.localStorage === 'object') {
        try {
            if (data.localStorage.kheradyar_selected_country) {
                localStorage.setItem('kheradyar_selected_country', data.localStorage.kheradyar_selected_country);
            }
            if (data.localStorage.kheradyar_ui_language) {
                localStorage.setItem('kheradyar_ui_language', data.localStorage.kheradyar_ui_language);
            }
            if (data.localStorage.kheradyar_response_language) {
                localStorage.setItem('kheradyar_response_language', data.localStorage.kheradyar_response_language);
            }
            if (data.localStorage.kheradyar_custom_library_folders) {
                localStorage.setItem('kheradyar_custom_library_folders', data.localStorage.kheradyar_custom_library_folders);
            }
        } catch {}
    }

    const summary: RestoreSummary = {
        restoredFiles,
        restoredCases,
        restoredChats,
        targetUserId: effectiveUserId,
    };

    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('kheradyar:db-restored', { detail: summary }));
    }

    onProgress?.({
        phase: 'finalize',
        stageText: `بازیابی ${restoredFiles} سند کتابخانه، ${restoredCases} پرونده و ${restoredChats} گفتگو با موفقیت تکمیل شد!`,
        current: restoredFiles,
        total: restoredFiles,
        percentage: 100
    });

    return summary;
};
