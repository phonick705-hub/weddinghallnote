import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  doc,
  collection,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  getDocFromServer,
  query,
  limit,
  Unsubscribe,
} from 'firebase/firestore';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
  Auth,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { WeddingHall, RoomSettings } from '../types/wedding';

// Operation types for strict Firestore error handling
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return new Error(JSON.stringify(errInfo));
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let isFirebaseInitialized = false;

try {
  if (firebaseConfig && firebaseConfig.projectId && firebaseConfig.apiKey) {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }

    // Critical: initialize with ignoreUndefinedProperties to prevent crashes on optional form fields
    try {
      db = initializeFirestore(app, {
        ignoreUndefinedProperties: true,
      }, (firebaseConfig as any).firestoreDatabaseId);
    } catch {
      db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
    }

    auth = getAuth(app);
    isFirebaseInitialized = true;
  }
} catch (e) {
  console.warn('Firebase initialization warning:', e);
}

export { db, auth, isFirebaseInitialized };

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

/**
 * Sign in with Google Popup
 */
export async function signInWithGoogle(): Promise<User> {
  if (!auth) throw new Error('Firebase Auth is not initialized');
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Google Sign-in failed:', error);
    throw error;
  }
}

/**
 * Sign out
 */
export async function logoutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

/**
 * Subscribe to Auth State Changes
 */
export function subscribeToAuthState(callback: (user: User | null) => void): Unsubscribe {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

/**
 * User Profile type for Firestore multi-device sync
 */
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  currentRoomId: string;
  updatedAt: number;
}

/**
 * Save user profile and their active room
 */
export async function saveUserProfile(profile: Partial<UserProfile> & { uid: string; email: string }): Promise<void> {
  if (!db) return;
  const userDocRef = doc(db, 'users', profile.uid);
  try {
    await setDoc(
      userDocRef,
      {
        ...profile,
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${profile.uid}`);
  }
}

/**
 * Get user profile to restore room ID
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) return null;
  const userDocRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    return null;
  }
}

/**
 * Test server connection to Firestore
 */
export async function testFirestoreConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore is running in offline mode.');
      return false;
    }
    return true;
  }
}

/**
 * Sanitize an object to ensure no undefined keys exist
 */
function sanitizeDocData<T extends Record<string, any>>(data: T): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      clean[key] = val;
    }
  }
  return clean;
}

/**
 * Subscribe to Wedding Halls in a room
 */
export function subscribeToHalls(
  roomId: string,
  onHallsUpdate: (halls: WeddingHall[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }

  const hallsColRef = collection(db, 'rooms', roomId, 'halls');

  const unsubscribe = onSnapshot(
    hallsColRef,
    (snapshot) => {
      const items: WeddingHall[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as WeddingHall;
        items.push({
          ...data,
          id: docSnap.id,
        });
      });
      onHallsUpdate(items);
    },
    (error) => {
      const wrapped = handleFirestoreError(error, OperationType.GET, `rooms/${roomId}/halls`);
      if (onError) onError(wrapped);
    }
  );

  return unsubscribe;
}

/**
 * Fetch all halls from Firestore room once
 */
export async function fetchRoomHalls(roomId: string): Promise<WeddingHall[]> {
  if (!db) return [];
  try {
    const snap = await getDocs(collection(db, 'rooms', roomId, 'halls'));
    const items: WeddingHall[] = [];
    snap.forEach((d) => {
      items.push({
        ...(d.data() as WeddingHall),
        id: d.id,
      });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rooms/${roomId}/halls`);
    return [];
  }
}

/**
 * Save or update a wedding hall in Firestore
 */
export async function saveWeddingHallToFirestore(hall: WeddingHall): Promise<void> {
  if (!db) {
    throw new Error('Firestore not initialized');
  }

  // Prevent saving any document that has been tombstoned/deleted by user
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('wedding_hall_deleted_ids');
      if (raw) {
        const deletedIds: string[] = JSON.parse(raw);
        if (Array.isArray(deletedIds) && deletedIds.includes(hall.id)) {
          console.warn(`Prevented resurrecting deleted hall: ${hall.id} (${hall.name})`);
          return;
        }
      }
    }
  } catch {}

  const cleanPayload = sanitizeDocData({
    ...hall,
    rentalFee: Number(hall.rentalFee) || 0,
    mealCost: Number(hall.mealCost) || 0,
    ceremonyDuration: hall.ceremonyDuration ? Number(hall.ceremonyDuration) : 0,
    sameDayBenefit: hall.sameDayBenefit || '',
    visitTime: hall.visitTime || '',
    weddingDate: hall.weddingDate || '',
    mapUrl: hall.mapUrl || '',
    location: hall.location || '',
    parkingInfo: hall.parkingInfo || '',
    memo: hall.memo || '',
    rejectionReason: hall.rejectionReason || '',
    additionalCosts: hall.additionalCosts || [],
    updatedAt: Date.now(),
  });

  const hallDocRef = doc(db, 'rooms', hall.roomId, 'halls', hall.id);
  try {
    await setDoc(hallDocRef, cleanPayload);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.WRITE, `rooms/${hall.roomId}/halls/${hall.id}`);
  }
}

/**
 * Delete a wedding hall from Firestore
 */
export async function deleteWeddingHallFromFirestore(roomId: string, hallId: string): Promise<void> {
  if (!db) {
    throw new Error('Firestore not initialized');
  }

  // Ensure hall is tombstoned in localStorage
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem('wedding_hall_deleted_ids');
      const set = new Set<string>(raw ? JSON.parse(raw) : []);
      set.add(hallId);
      window.localStorage.setItem('wedding_hall_deleted_ids', JSON.stringify(Array.from(set)));
    }
  } catch {}

  const hallDocRef = doc(db, 'rooms', roomId, 'halls', hallId);
  try {
    await deleteDoc(hallDocRef);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}/halls/${hallId}`);
  }
}

/**
 * Subscribe to Room Settings (e.g. guaranteeGuestCount)
 */
export function subscribeToRoomSettings(
  roomId: string,
  onSettingsUpdate: (settings: RoomSettings) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }

  const roomDocRef = doc(db, 'rooms', roomId);

  const unsubscribe = onSnapshot(
    roomDocRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as RoomSettings;
        onSettingsUpdate({
          id: roomId,
          guaranteeGuestCount: typeof data.guaranteeGuestCount === 'number' ? data.guaranteeGuestCount : 250,
          updatedAt: data.updatedAt || Date.now(),
        });
      }
    },
    (error) => {
      const wrapped = handleFirestoreError(error, OperationType.GET, `rooms/${roomId}`);
      if (onError) onError(wrapped);
    }
  );

  return unsubscribe;
}

/**
 * Update Room guarantee guest count (only updates existing admin-issued rooms)
 */
export async function saveRoomGuestCountToFirestore(roomId: string, guestCount: number): Promise<void> {
  if (!db) return;
  const roomDocRef = doc(db, 'rooms', roomId);
  try {
    await updateDoc(roomDocRef, {
      guaranteeGuestCount: guestCount,
      updatedAt: Date.now(),
    });
  } catch (error) {
    throw handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

/**
 * Verify that a room code has been issued and exists in Firestore
 */
export async function verifyRoomExists(roomId: string): Promise<boolean> {
  if (!roomId) return false;
  const clean = roomId.trim().toUpperCase();
  if (clean === 'SAMPLE') return true;
  if (!db) return false;
  if (!/^[a-zA-Z0-9_-]+$/.test(clean)) return false;

  const roomDocRef = doc(db, 'rooms', clean);
  try {
    const snap = await getDoc(roomDocRef);
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rooms/${clean}`);
    return false;
  }
}

/**
 * Admin-only: Issue a new room code (auto-generated or custom) in Firestore
 */
export async function adminIssueRoomCode(options?: {
  customCode?: string;
  name?: string;
  defaultGuestCount?: number;
}): Promise<RoomSettings> {
  if (!db) throw new Error('Firestore가 초기화되지 않았습니다.');
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error('관리자 로그인이 필요합니다.');

  const defaultGuestCount = options?.defaultGuestCount ?? 250;
  const roomName = (options?.name || '').trim().slice(0, 100);
  const custom = (options?.customCode || '').trim().toUpperCase();

  let selectedCode = '';

  if (custom) {
    if (!/^[a-zA-Z0-9_-]+$/.test(custom) || custom.length > 64) {
      throw new Error('방 코드는 영문, 숫자, 하이픈(-), 밑줄(_)만 사용할 수 있습니다.');
    }
    const existingRef = doc(db, 'rooms', custom);
    try {
      const existingSnap = await getDoc(existingRef);
      if (existingSnap.exists()) {
        throw new Error(`이미 존재하는 방 코드(${custom})입니다. 다른 코드를 입력해주세요.`);
      }
    } catch (error: any) {
      if (error?.message?.includes('이미 존재하는 방 코드')) {
        throw error;
      }
      throw handleFirestoreError(error, OperationType.GET, `rooms/${custom}`);
    }
    selectedCode = custom;
  } else {
    const generateCandidate = () => `WED-${Math.floor(1000 + Math.random() * 9000)}`;
    selectedCode = generateCandidate();
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateCandidate();
      const candidateRef = doc(db, 'rooms', candidate);
      try {
        const snap = await getDoc(candidateRef);
        if (!snap.exists()) {
          selectedCode = candidate;
          break;
        }
      } catch (error) {
        throw handleFirestoreError(error, OperationType.GET, `rooms/${candidate}`);
      }
    }
  }

  const now = Date.now();
  const payload: RoomSettings = {
    id: selectedCode,
    name: roomName,
    guaranteeGuestCount: defaultGuestCount,
    createdBy: uid,
    createdAt: now,
    updatedAt: now,
  };

  const targetDocRef = doc(db, 'rooms', selectedCode);
  try {
    await setDoc(targetDocRef, payload);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.CREATE, `rooms/${selectedCode}`);
  }

  return payload;
}

/**
 * Admin-only: List issued rooms
 */
export async function adminListRooms(): Promise<RoomSettings[]> {
  if (!db) return [];
  try {
    const q = query(collection(db, 'rooms'), limit(100));
    const snap = await getDocs(q);
    const items: RoomSettings[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Partial<RoomSettings>;
      items.push({
        id: docSnap.id,
        name: data.name || '',
        guaranteeGuestCount:
          typeof data.guaranteeGuestCount === 'number' ? data.guaranteeGuestCount : 250,
        createdBy: data.createdBy,
        createdAt: data.createdAt || 0,
        updatedAt: data.updatedAt || 0,
      });
    });
    return items.sort((a, b) => (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0));
  } catch (error) {
    throw handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

/**
 * Admin-only: Delete / revoke an issued room code
 */
export async function adminDeleteRoom(roomId: string): Promise<void> {
  if (!db) throw new Error('Firestore가 초기화되지 않았습니다.');
  const roomDocRef = doc(db, 'rooms', roomId);
  try {
    await deleteDoc(roomDocRef);
  } catch (error) {
    throw handleFirestoreError(error, OperationType.DELETE, `rooms/${roomId}`);
  }
}
