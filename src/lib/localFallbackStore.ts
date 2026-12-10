import type {
  InquiryRecord,
  InquiryStatus,
  JobApplicationRecord,
  JobApplicationStatus,
  SiteContent,
} from '../types/cms';

const INQUIRIES_STORAGE_KEY = 'apex_static_inquiries_v1';
const JOB_APPS_STORAGE_KEY = 'apex_static_job_apps_v1';
const SITE_CONTENT_STORAGE_KEY = 'apex_static_cms_v1';

const IDB_NAME = 'apex_enterprise_static_db';
const IDB_VERSION = 1;
const CV_STORE_NAME = 'cv_files';

const memoryStorage = new Map<string, string>();
const memoryCvMap = new Map<string, string>();

function readStorageItem(key: string): string | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStorage.get(key) ?? null;
    }
  }
  return memoryStorage.get(key) ?? null;
}

function writeStorageItem(key: string, value: string): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch {
      // Fall back to in-memory map if storage quota exceeded
    }
  }
  memoryStorage.set(key, value);
}

function openCvDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(CV_STORE_NAME)) {
          db.createObjectStore(CV_STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putCvDataUrl(id: string, dataUrl: string): Promise<void> {
  memoryCvMap.set(id, dataUrl);
  const db = await openCvDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CV_STORE_NAME, 'readwrite');
      tx.objectStore(CV_STORE_NAME).put(dataUrl, id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function getLocalCvDataUrl(id: string): Promise<string | null> {
  const cached = memoryCvMap.get(id);
  if (cached) return cached;
  const db = await openCvDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CV_STORE_NAME, 'readonly');
      const req = tx.objectStore(CV_STORE_NAME).get(id);
      req.onsuccess = () => {
        const val = typeof req.result === 'string' ? req.result : null;
        db.close();
        resolve(val);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function deleteCvDataUrl(id: string): Promise<void> {
  memoryCvMap.delete(id);
  const db = await openCvDatabase();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(CV_STORE_NAME, 'readwrite');
      tx.objectStore(CV_STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function generateLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function listLocalInquiries(): InquiryRecord[] {
  try {
    const raw = readStorageItem(INQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InquiryRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalInquiry(input: {
  fullName: string;
  companyName?: string;
  email: string;
  phone: string;
  serviceCategory: string;
  preferredContactMethod: InquiryRecord['preferredContactMethod'];
  projectDetails: string;
}): InquiryRecord {
  const existing = listLocalInquiries();
  const record: InquiryRecord = {
    id: generateLocalId('local-inq'),
    fullName: input.fullName.trim(),
    companyName: (input.companyName || '').trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    serviceCategory: input.serviceCategory.trim(),
    preferredContactMethod: input.preferredContactMethod,
    projectDetails: input.projectDetails.trim(),
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  writeStorageItem(INQUIRIES_STORAGE_KEY, JSON.stringify([record, ...existing]));
  return record;
}

export function updateLocalInquiryStatus(id: string, status: InquiryStatus): InquiryRecord | null {
  const list = listLocalInquiries();
  let updated: InquiryRecord | null = null;
  const next = list.map((item) => {
    if (item.id === id) {
      updated = { ...item, status };
      return updated;
    }
    return item;
  });
  if (updated) {
    writeStorageItem(INQUIRIES_STORAGE_KEY, JSON.stringify(next));
  }
  return updated;
}

export function deleteLocalInquiry(id: string): void {
  const next = listLocalInquiries().filter((item) => item.id !== id);
  writeStorageItem(INQUIRIES_STORAGE_KEY, JSON.stringify(next));
}

export function listLocalJobApplications(): JobApplicationRecord[] {
  try {
    const raw = readStorageItem(JOB_APPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JobApplicationRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveLocalJobApplication(
  input: {
    fullName: string;
    nationality: string;
    omanPresence: 'In Oman' | 'Outside Oman';
    email: string;
    phone: string;
    location: string;
    visaStatus: string;
    position: string;
    experienceYears: string;
    portfolioUrl?: string;
    coverNote: string;
    cvOriginalName: string;
    cvMimeType?: string;
    cvSizeBytes: number;
  },
  cvDataUrl: string,
): Promise<JobApplicationRecord> {
  const id = generateLocalId('local-job');
  const existing = listLocalJobApplications();
  const mimeMatch = /^data:([^;]+);base64,/.exec(cvDataUrl);
  const record: JobApplicationRecord = {
    id,
    fullName: input.fullName.trim(),
    nationality: input.nationality.trim(),
    omanPresence: input.omanPresence,
    email: input.email.trim(),
    phone: input.phone.trim(),
    location: input.location.trim(),
    visaStatus: input.visaStatus.trim(),
    position: input.position.trim(),
    experienceYears: input.experienceYears.trim(),
    portfolioUrl: (input.portfolioUrl || '').trim(),
    coverNote: input.coverNote.trim(),
    cvOriginalName: input.cvOriginalName.trim(),
    cvMimeType: input.cvMimeType || mimeMatch?.[1] || 'application/pdf',
    cvSizeBytes: input.cvSizeBytes,
    cvStoredFileName: `local-${id}`,
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  if (cvDataUrl) {
    await putCvDataUrl(id, cvDataUrl);
  }
  writeStorageItem(JOB_APPS_STORAGE_KEY, JSON.stringify([record, ...existing]));
  return record;
}

export function updateLocalJobApplicationStatus(
  id: string,
  status: JobApplicationStatus,
): JobApplicationRecord | null {
  const list = listLocalJobApplications();
  let updated: JobApplicationRecord | null = null;
  const next = list.map((item) => {
    if (item.id === id) {
      updated = { ...item, status };
      return updated;
    }
    return item;
  });
  if (updated) {
    writeStorageItem(JOB_APPS_STORAGE_KEY, JSON.stringify(next));
  }
  return updated;
}

export async function deleteLocalJobApplication(id: string): Promise<void> {
  const next = listLocalJobApplications().filter((item) => item.id !== id);
  writeStorageItem(JOB_APPS_STORAGE_KEY, JSON.stringify(next));
  await deleteCvDataUrl(id);
}

export function loadLocalSiteContent(): SiteContent | null {
  try {
    const raw = readStorageItem(SITE_CONTENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SiteContent;
    if (parsed && parsed.hero && Array.isArray(parsed.services)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocalSiteContent(content: SiteContent): void {
  writeStorageItem(SITE_CONTENT_STORAGE_KEY, JSON.stringify(content));
}

export function clearLocalFallbackStoreForTest(): void {
  memoryStorage.clear();
  memoryCvMap.clear();
}
