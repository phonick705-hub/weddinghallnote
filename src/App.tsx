import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import { TopNav } from './components/TopNav';
import { GuestCountBar } from './components/GuestCountBar';
import { FilterBar } from './components/FilterBar';
import { HallTableView } from './components/HallTableView';
import { HallCardView } from './components/HallCardView';
import { HallFormModal } from './components/HallFormModal';
import { RoomSwitcherModal } from './components/RoomSwitcherModal';
import { RoomEntryView } from './components/RoomEntryView';
import { AdminRoomManagerModal } from './components/AdminRoomManagerModal';
import { SetupGuideModal } from './components/SetupGuideModal';
import { RejectionModal } from './components/RejectionModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import {
  WeddingHall,
  HallStatus,
  SortKey,
  SortOrder,
  STATUS_CONFIG,
  isAdminUser,
  isSampleRoom,
} from './types/wedding';
import { getSampleWeddingHalls } from './data/sampleHalls';
import {
  subscribeToHalls,
  subscribeToRoomSettings,
  saveWeddingHallToFirestore,
  deleteWeddingHallFromFirestore,
  saveRoomGuestCountToFirestore,
  verifyRoomExists,
  testFirestoreConnection,
  isFirebaseInitialized,
  signInWithGoogle,
  logoutUser,
  subscribeToAuthState,
  getUserProfile,
  saveUserProfile,
} from './services/firebase';
import { calculateTotalCost } from './utils/formatters';

const STORAGE_KEY_ROOM = 'wedding_hall_current_room';
const STORAGE_KEY_LOCAL_HALLS = 'wedding_hall_local_items_';
const STORAGE_KEY_LOCAL_GUEST = 'wedding_hall_local_guest_';
const STORAGE_KEY_ROOM_SEEDED = 'wedding_hall_seeded_';
const STORAGE_KEY_DELETED = 'wedding_hall_deleted_ids';

function getDeletedHallIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DELETED);
    const set = new Set<string>(raw ? JSON.parse(raw) : []);
    set.add('test-undefined-fixed');
    return set;
  } catch {
    return new Set<string>(['test-undefined-fixed']);
  }
}

function markHallAsDeleted(id: string) {
  try {
    const set = getDeletedHallIds();
    set.add(id);
    localStorage.setItem(STORAGE_KEY_DELETED, JSON.stringify(Array.from(set)));
  } catch {}
}

function unmarkHallAsDeleted(id: string) {
  try {
    const set = getDeletedHallIds();
    if (set.has(id)) {
      set.delete(id);
      localStorage.setItem(STORAGE_KEY_DELETED, JSON.stringify(Array.from(set)));
    }
  } catch {}
}

export default function App() {
  // 1. Room ID State
  const [roomId, setRoomId] = useState<string>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomFromUrl = urlParams.get('room');
    if (roomFromUrl && roomFromUrl.trim()) {
      return roomFromUrl.trim().toUpperCase();
    }
    const savedRoom = localStorage.getItem(STORAGE_KEY_ROOM);
    if (savedRoom && savedRoom.trim()) {
      const upper = savedRoom.trim().toUpperCase();
      if (!isSampleRoom(upper)) {
        return upper;
      }
    }
    return '';
  });

  // 2. Core State
  const [halls, setHalls] = useState<WeddingHall[]>([]);
  const [guestCount, setGuestCount] = useState<number>(() => {
    if (!roomId || isSampleRoom(roomId)) return 250;
    const saved = localStorage.getItem(`${STORAGE_KEY_LOCAL_GUEST}${roomId}`);
    return saved ? parseInt(saved, 10) || 250 : 250;
  });
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthChecked, setIsAuthChecked] = useState<boolean>(false);
  const [isRoomValidated, setIsRoomValidated] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const roomIdRef = useRef(roomId);
  roomIdRef.current = roomId;
  const validatedRoomRef = useRef<string>('');

  const isAdmin = useMemo(() => isAdminUser(currentUser), [currentUser]);

  // 3. Filter & Sort State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<HallStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('visitDate');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

  // 4. Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingHall, setEditingHall] = useState<WeddingHall | null>(null);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
  const [rejectionTargetHall, setRejectionTargetHall] = useState<WeddingHall | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTargetHall, setDeleteTargetHall] = useState<WeddingHall | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Sync Room with URL and Local Storage, and validate initial/URL room against Firestore
  useEffect(() => {
    if (!roomId) {
      validatedRoomRef.current = '';
      setIsRoomValidated(false);
      localStorage.removeItem(STORAGE_KEY_ROOM);
      const url = new URL(window.location.href);
      if (url.searchParams.has('room')) {
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.toString());
      }
      return;
    }

    let cancelled = false;

    const validateAndSync = async () => {
      if (validatedRoomRef.current !== roomId && isFirebaseInitialized) {
        setIsRoomValidated(false);
        const exists = await verifyRoomExists(roomId);
        if (cancelled) return;
        if (!exists) {
          validatedRoomRef.current = '';
          setIsRoomValidated(false);
          setRoomId('');
          showToast('유효하지 않거나 발급되지 않은 방 코드입니다. 관리자에게 발급받은 코드를 입력해 주세요.');
          return;
        }
        validatedRoomRef.current = roomId;
      }

      if (cancelled) return;
      setIsRoomValidated(true);
      if (isSampleRoom(roomId)) {
        try {
          localStorage.removeItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`);
          localStorage.removeItem(`${STORAGE_KEY_LOCAL_GUEST}${roomId}`);
          localStorage.removeItem(`${STORAGE_KEY_ROOM_SEEDED}${roomId}`);
          if (localStorage.getItem(STORAGE_KEY_ROOM)?.trim().toUpperCase() === roomId) {
            localStorage.removeItem(STORAGE_KEY_ROOM);
          }
        } catch {}
        setGuestCount(250);
        setSearchQuery('');
        setSelectedStatus('all');
        setSortKey('visitDate');
        setSortOrder('asc');
        setViewMode('table');
      } else {
        localStorage.setItem(STORAGE_KEY_ROOM, roomId);
        const savedGuest = localStorage.getItem(`${STORAGE_KEY_LOCAL_GUEST}${roomId}`);
        if (savedGuest) {
          const parsed = parseInt(savedGuest, 10);
          if (!isNaN(parsed) && parsed > 0) setGuestCount(parsed);
        } else {
          setGuestCount(250);
        }
      }

      const url = new URL(window.location.href);
      if (url.searchParams.get('room') !== roomId) {
        url.searchParams.set('room', roomId);
        window.history.replaceState({}, '', url.toString());
      }
    };

    validateAndSync();

    return () => {
      cancelled = true;
    };
  }, [roomId, showToast]);

  // Test Firestore Connection
  useEffect(() => {
    testFirestoreConnection().then((ok) => {
      setIsCloudConnected(ok && isFirebaseInitialized);
    });
  }, []);

  // Listen to Auth State
  useEffect(() => {
    const unsubAuth = subscribeToAuthState(async (user) => {
      setCurrentUser(user);
      setIsAuthChecked(true);
      if (user) {
        try {
          const activeRoom = roomIdRef.current;
          const profile = await getUserProfile(user.uid);
          if (profile && profile.currentRoomId) {
            if (profile.currentRoomId !== activeRoom) {
              const exists = await verifyRoomExists(profile.currentRoomId);
              if (exists) {
                validatedRoomRef.current = profile.currentRoomId;
                setIsRoomValidated(true);
                setRoomId(profile.currentRoomId);
                showToast(`${user.displayName || user.email} 계정의 방 [${profile.currentRoomId}] (으)로 이동했습니다.`);
              }
            }
          } else if (activeRoom && validatedRoomRef.current === activeRoom && !isSampleRoom(activeRoom)) {
            await saveUserProfile({
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName,
              photoURL: user.photoURL,
              currentRoomId: activeRoom,
            });
          }
        } catch (err) {
          console.warn('Error handling user profile sync:', err);
        }
      }
    });

    return () => unsubAuth();
  }, [showToast]);

  // Load Initial Local Cache or Samples
  useEffect(() => {
    if (!roomId || !isRoomValidated) {
      setHalls([]);
      return;
    }

    if (isSampleRoom(roomId)) {
      setHalls(getSampleWeddingHalls(roomId));
      return;
    }

    const deletedIds = getDeletedHallIds();
    const localData = localStorage.getItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`);
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((h: WeddingHall) => !deletedIds.has(h.id));
          setHalls(valid);
          return;
        }
      } catch (e) {
        console.error('Error parsing local storage halls', e);
      }
    }

    // Only seed with sample halls on first visit to this room if not already seeded
    const isSeeded = localStorage.getItem(`${STORAGE_KEY_ROOM_SEEDED}${roomId}`);
    if (!isSeeded) {
      const samples = getSampleWeddingHalls(roomId);
      setHalls(samples);
      localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(samples));
      localStorage.setItem(`${STORAGE_KEY_ROOM_SEEDED}${roomId}`, 'true');
    }
  }, [roomId, isRoomValidated]);

  // Subscribe to Firestore Real-Time Changes (Strict authoritative cloud sync, zero resurrection)
  useEffect(() => {
    if (!isFirebaseInitialized || !roomId || !isRoomValidated || isSampleRoom(roomId)) return;

    // Listen to Halls
    const unsubHalls = subscribeToHalls(
      roomId,
      (cloudHalls) => {
        setIsCloudConnected(true);
        const deletedIds = getDeletedHallIds();
        const activeCloudHalls = cloudHalls.filter((h) => !deletedIds.has(h.id));

        if (activeCloudHalls.length > 0) {
          // Cloud has items -> Cloud is authoritative
          setHalls(activeCloudHalls);
          localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(activeCloudHalls));
          localStorage.setItem(`${STORAGE_KEY_ROOM_SEEDED}${roomId}`, 'true');
        } else {
          // Room on cloud has 0 active documents
          const isSeeded = localStorage.getItem(`${STORAGE_KEY_ROOM_SEEDED}${roomId}`);
          if (!isSeeded) {
            // First time this room is ever opened: initialize with realistic samples
            const samples = getSampleWeddingHalls(roomId);
            setHalls(samples);
            localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(samples));
            localStorage.setItem(`${STORAGE_KEY_ROOM_SEEDED}${roomId}`, 'true');
            // Seed to cloud once
            samples.forEach((h) => saveWeddingHallToFirestore(h).catch(() => {}));
          } else {
            // User has intentionally deleted all halls: preserve empty state
            setHalls([]);
            localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify([]));
          }
        }
      },
      (err) => {
        console.warn('Firestore subscription fallback to local cache:', err);
      }
    );

    // Listen to Room Settings (Guarantee guest count)
    const unsubSettings = subscribeToRoomSettings(
      roomId,
      (settings) => {
        if (typeof settings.guaranteeGuestCount === 'number' && settings.guaranteeGuestCount > 0) {
          setGuestCount(settings.guaranteeGuestCount);
          localStorage.setItem(
            `${STORAGE_KEY_LOCAL_GUEST}${roomId}`,
            settings.guaranteeGuestCount.toString()
          );
        }
      },
      (err) => {
        console.warn('Room settings subscription error:', err);
      }
    );

    return () => {
      unsubHalls();
      unsubSettings();
    };
  }, [roomId, isRoomValidated]);

  // Google Login Handler
  const handleLoginGoogle = useCallback(
    async (preferredRoomCode?: string) => {
      try {
        const user = await signInWithGoogle();
        const profile = await getUserProfile(user.uid);
        if (profile && profile.currentRoomId) {
          const exists = await verifyRoomExists(profile.currentRoomId);
          if (exists) {
            validatedRoomRef.current = profile.currentRoomId;
            setIsRoomValidated(true);
            setRoomId(profile.currentRoomId);
            showToast(
              `${user.displayName || user.email} 계정으로 로그인되어 방 [${profile.currentRoomId}] (으)로 이동했습니다.`
            );
            return;
          }
        }

        const validPreferred =
          typeof preferredRoomCode === 'string' && preferredRoomCode.trim()
            ? preferredRoomCode.trim().toUpperCase()
            : undefined;
        const candidateRoom = validPreferred || roomIdRef.current;

        if (candidateRoom && !isSampleRoom(candidateRoom)) {
          const exists = await verifyRoomExists(candidateRoom);
          if (exists) {
            await saveUserProfile({
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName,
              photoURL: user.photoURL,
              currentRoomId: candidateRoom,
            });
            validatedRoomRef.current = candidateRoom;
            setIsRoomValidated(true);
            setRoomId(candidateRoom);
            showToast(`${user.displayName || user.email} 계정으로 연동되었습니다.`);
            return;
          }
        }

        await saveUserProfile({
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName,
          photoURL: user.photoURL,
          currentRoomId: '',
        });

        if (isAdminUser(user)) {
          setIsAdminModalOpen(true);
          showToast('관리자 계정으로 로그인되었습니다. 방 코드를 발급하거나 선택해 주세요.');
        } else {
          showToast('Google 로그인 완료! 관리자에게 발급받은 방 코드를 입력해 입장해 주세요.');
        }
      } catch (err: any) {
        if (err?.code !== 'auth/popup-closed-by-user') {
          showToast('Google 로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
        }
      }
    },
    [showToast]
  );

  // Google Logout Handler
  const handleLogoutGoogle = useCallback(async () => {
    try {
      await logoutUser();
      showToast('로그아웃되었습니다.');
    } catch (err) {
      console.error('Logout error:', err);
    }
  }, [showToast]);

  // Manual Sync Action: Push all local halls to Firestore and pull updates
  const handleManualSync = useCallback(async () => {
    if (isSampleRoom(roomId)) {
      showToast('샘플 체험 방에서는 클라우드 동기화가 지원되지 않습니다.');
      return;
    }
    setIsSyncing(true);
    try {
      // 1. Read all local halls
      const deletedIds = getDeletedHallIds();
      const localData = localStorage.getItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`);
      let localHalls: WeddingHall[] = halls;
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            localHalls = parsed;
          }
        } catch {}
      }

      const activeLocalHalls = localHalls.filter((h) => !deletedIds.has(h.id));

      // 2. Upload active halls to Firestore
      for (const h of activeLocalHalls) {
        await saveWeddingHallToFirestore(h);
      }

      // 3. Sync guest count
      await saveRoomGuestCountToFirestore(roomId, guestCount);

      // 4. Update user profile room if logged in
      if (currentUser) {
        await saveUserProfile({
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL,
          currentRoomId: roomId,
        });
      }

      setIsCloudConnected(true);
      showToast(`클라우드 동기화 완료! (${activeLocalHalls.length}개 웨딩홀 동기화됨)`);
    } catch (error) {
      console.error('Manual sync failed:', error);
      showToast('동기화 중 네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsSyncing(false);
    }
  }, [roomId, halls, guestCount, currentUser, showToast]);

  // Handle Guest Count Updates (Immediate Local State + Firestore Sync)
  const handleGuestCountChange = useCallback(
    (count: number) => {
      setGuestCount(count);
      if (isSampleRoom(roomId)) return;
      localStorage.setItem(`${STORAGE_KEY_LOCAL_GUEST}${roomId}`, count.toString());
      if (isFirebaseInitialized) {
        saveRoomGuestCountToFirestore(roomId, count).catch((e) => {
          console.warn('Error syncing guest count to cloud:', e);
        });
      }
    },
    [roomId]
  );

  // Handle Room Switching / Entry with Validation
  const handleSwitchRoom = useCallback(
    async (newRoomId: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = newRoomId.trim().toUpperCase();
      if (!clean || !/^[a-zA-Z0-9_-]+$/.test(clean)) {
        return {
          ok: false,
          error: '영문, 숫자, 하이픈(-), 밑줄(_)만 입력할 수 있습니다.',
        };
      }

      if (isFirebaseInitialized && !isSampleRoom(clean)) {
        const exists = await verifyRoomExists(clean);
        if (!exists) {
          return {
            ok: false,
            error: '유효하지 않은 방 코드입니다. 관리자에게 발급받은 정확한 코드를 입력해 주세요.',
          };
        }
      }

      validatedRoomRef.current = clean;
      setIsRoomValidated(true);
      setRoomId(clean);
      setSearchQuery('');
      setSelectedStatus('all');

      if (currentUser && !isSampleRoom(clean)) {
        await saveUserProfile({
          uid: currentUser.uid,
          email: currentUser.email || '',
          currentRoomId: clean,
        });
      }

      showToast(
        isSampleRoom(clean)
          ? '샘플 체험 방 [SAMPLE]에 입장했습니다.'
          : `방 [${clean}] (으)로 이동했습니다.`
      );
      return { ok: true };
    },
    [currentUser, showToast]
  );

  // Return to First Entry Screen
  const handleExitToEntry = useCallback(() => {
    validatedRoomRef.current = '';
    setIsRoomValidated(false);
    setRoomId('');
    setSearchQuery('');
    setSelectedStatus('all');
  }, []);

  // Hall Save / Update Handler
  const handleSaveHall = useCallback(
    async (
      hallData: Omit<WeddingHall, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const id = existingId || `hall-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const now = Date.now();

      const newHall: WeddingHall = {
        ...hallData,
        id,
        roomId,
        createdAt: existingId
          ? halls.find((h) => h.id === existingId)?.createdAt || now
          : now,
        updatedAt: now,
      };

      const isSample = isSampleRoom(roomId);

      if (!isSample) {
        // Unmark from deleted set in case of reuse
        unmarkHallAsDeleted(newHall.id);
      }

      // Optimistic Local State Update
      setHalls((prev) => {
        const next = existingId
          ? prev.map((h) => (h.id === existingId ? newHall : h))
          : [newHall, ...prev];
        if (!isSample) {
          localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(next));
        }
        return next;
      });

      // Sync to Firestore
      if (isFirebaseInitialized && !isSample) {
        try {
          await saveWeddingHallToFirestore(newHall);
          setIsCloudConnected(true);
        } catch (e) {
          console.error('Error saving to Firestore:', e);
          showToast('로컬에 임시 저장되었습니다. 네트워크 확인 후 동기화해주세요.');
          return;
        }
      }

      showToast(existingId ? '웨딩홀 정보가 수정되었습니다.' : '새로운 웨딩홀이 등록되었습니다.');
    },
    [halls, roomId, showToast]
  );

  // Trigger In-App Delete Confirmation Modal
  const handleDeleteHall = useCallback((hall: WeddingHall) => {
    setDeleteTargetHall(hall);
    setIsDeleteModalOpen(true);
  }, []);

  // Execute Actual Deletion on Confirmation
  const handleConfirmDelete = useCallback(
    async (hall: WeddingHall) => {
      if (!hall) return;
      const targetId = hall.id;
      const targetRoomId = hall.roomId || roomId;
      const isSample = isSampleRoom(targetRoomId);

      // 1. Mark in tombstone set so it can NEVER be resurrected by sync or local cache
      if (!isSample) {
        markHallAsDeleted(targetId);
      }

      // 2. Immediate functional state update
      setHalls((prev) => {
        const next = prev.filter((h) => h.id !== targetId);
        if (!isSample) {
          localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${targetRoomId}`, JSON.stringify(next));
        }
        return next;
      });

      // 3. Close modal immediately
      setIsDeleteModalOpen(false);
      setDeleteTargetHall(null);

      // 4. Delete from Firestore
      if (isFirebaseInitialized && !isSample) {
        try {
          await deleteWeddingHallFromFirestore(targetRoomId, targetId);
        } catch (e) {
          console.warn('Deleted locally (offline mode):', e);
        }
      }

      showToast(`'${hall.name}' 웨딩홀이 삭제되었습니다.`);
    },
    [roomId, showToast]
  );

  // Quick Status Change Handler (for non-rejected statuses)
  const handleStatusChange = useCallback(
    async (hall: WeddingHall, newStatus: HallStatus) => {
      const isSample = isSampleRoom(roomId);
      const updatedHall: WeddingHall = {
        ...hall,
        status: newStatus,
        updatedAt: Date.now(),
      };
      const updatedList = halls.map((h) => (h.id === hall.id ? updatedHall : h));
      setHalls(updatedList);
      if (!isSample) {
        localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(updatedList));
      }

      if (isFirebaseInitialized && !isSample) {
        try {
          await saveWeddingHallToFirestore(updatedHall);
        } catch (e) {
          console.warn('Updated status locally:', e);
        }
      }
      showToast(`'${hall.name}' 상태가 '${STATUS_CONFIG[newStatus].label}'(으)로 변경되었습니다.`);
    },
    [halls, roomId, showToast]
  );

  // Quick Visit Date/Time Update Handler
  const handleUpdateVisitSchedule = useCallback(
    async (hall: WeddingHall, visitDate: string, visitTime: string) => {
      const isSample = isSampleRoom(roomId);
      const updatedHall: WeddingHall = {
        ...hall,
        visitDate,
        visitTime,
        updatedAt: Date.now(),
      };
      const updatedList = halls.map((h) => (h.id === hall.id ? updatedHall : h));
      setHalls(updatedList);
      if (!isSample) {
        localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(updatedList));
      }

      if (isFirebaseInitialized && !isSample) {
        try {
          await saveWeddingHallToFirestore(updatedHall);
        } catch (e) {
          console.warn('Updated visit schedule locally:', e);
        }
      }
      showToast(`'${hall.name}' 방문 일시가 저장되었습니다.`);
    },
    [halls, roomId, showToast]
  );

  // Trigger Rejection Reason Prompt
  const handlePromptRejection = useCallback((hall: WeddingHall) => {
    setRejectionTargetHall(hall);
    setIsRejectionModalOpen(true);
  }, []);

  // Confirm Rejection with Reason
  const handleConfirmRejection = useCallback(
    async (hall: WeddingHall, reason: string) => {
      const isSample = isSampleRoom(roomId);
      const updatedHall: WeddingHall = {
        ...hall,
        status: 'rejected',
        rejectionReason: reason,
        updatedAt: Date.now(),
      };
      const updatedList = halls.map((h) => (h.id === hall.id ? updatedHall : h));
      setHalls(updatedList);
      if (!isSample) {
        localStorage.setItem(`${STORAGE_KEY_LOCAL_HALLS}${roomId}`, JSON.stringify(updatedList));
      }

      if (isFirebaseInitialized && !isSample) {
        try {
          await saveWeddingHallToFirestore(updatedHall);
        } catch (e) {
          console.warn('Updated status locally:', e);
        }
      }
      showToast(`'${hall.name}' 웨딩홀이 탈락 처리되었습니다.`);
    },
    [halls, roomId, showToast]
  );

  // Status counts for filtering strip
  const statusCounts = useMemo(() => {
    const counts: Record<HallStatus | 'all', number> = {
      all: halls.length,
      reviewing: 0,
      scheduled: 0,
      visited: 0,
      contracted: 0,
      rejected: 0,
    };
    halls.forEach((h) => {
      if (counts[h.status] !== undefined) {
        counts[h.status]++;
      }
    });
    return counts;
  }, [halls]);

  // Identify Lowest Total Cost Hall (Among valid candidates, excluding rejected)
  const lowestHallId = useMemo(() => {
    const candidates = halls.filter((h) => h.status !== 'rejected');
    if (candidates.length === 0) return null;

    let minId = candidates[0].id;
    let minCost = calculateTotalCost(candidates[0], guestCount);

    for (let i = 1; i < candidates.length; i++) {
      const cost = calculateTotalCost(candidates[i], guestCount);
      if (cost < minCost) {
        minCost = cost;
        minId = candidates[i].id;
      }
    }
    return minId;
  }, [halls, guestCount]);

  // Filter & Sort Logic
  const processedHalls = useMemo(() => {
    let result = [...halls];

    // Status Filter
    if (selectedStatus !== 'all') {
      result = result.filter((h) => h.status === selectedStatus);
    }

    // Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (h) =>
          h.name.toLowerCase().includes(q) ||
          (h.location && h.location.toLowerCase().includes(q)) ||
          (h.memo && h.memo.toLowerCase().includes(q)) ||
          (h.parkingInfo && h.parkingInfo.toLowerCase().includes(q))
      );
    }

    // Sort Logic
    result.sort((a, b) => {
      let comparison = 0;

      switch (sortKey) {
        case 'totalCost': {
          const costA = calculateTotalCost(a, guestCount);
          const costB = calculateTotalCost(b, guestCount);
          comparison = costA - costB;
          break;
        }
        case 'visitDate': {
          // Special sorting: Closest upcoming visit dates (and times) first
          if (!a.visitDate && !b.visitDate) comparison = 0;
          else if (!a.visitDate) comparison = 1;
          else if (!b.visitDate) comparison = -1;
          else {
            const dateCompare = a.visitDate.localeCompare(b.visitDate);
            if (dateCompare !== 0) {
              comparison = dateCompare;
            } else {
              const timeA = a.visitTime || '99:99';
              const timeB = b.visitTime || '99:99';
              comparison = timeA.localeCompare(timeB);
            }
          }
          break;
        }
        case 'rating': {
          comparison = (b.rating || 0) - (a.rating || 0);
          break;
        }
        case 'rentalFee': {
          comparison = (a.rentalFee || 0) - (b.rentalFee || 0);
          break;
        }
        case 'mealCost': {
          comparison = (a.mealCost || 0) - (b.mealCost || 0);
          break;
        }
        case 'ceremonyDuration': {
          comparison = (a.ceremonyDuration || 0) - (b.ceremonyDuration || 0);
          break;
        }
        case 'name': {
          comparison = a.name.localeCompare(b.name, 'ko');
          break;
        }
        default:
          comparison = b.createdAt - a.createdAt;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [halls, selectedStatus, searchQuery, sortKey, sortOrder, guestCount]);

  if (!roomId || !isRoomValidated) {
    if (!isAuthChecked || (roomId && !isRoomValidated)) {
      return <div className="min-h-screen bg-[#FAF8F5]" />;
    }
    return (
      <>
        <RoomEntryView
          currentUser={currentUser}
          onEnterRoom={handleSwitchRoom}
          onLoginGoogle={handleLoginGoogle}
          onLogoutGoogle={handleLogoutGoogle}
          onOpenAdminManager={() => setIsAdminModalOpen(true)}
        />
        {isAdmin && (
          <AdminRoomManagerModal
            isOpen={isAdminModalOpen}
            onClose={() => setIsAdminModalOpen(false)}
            currentRoomId={roomId}
            onEnterRoom={(code) => {
              handleSwitchRoom(code);
            }}
          />
        )}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#284232] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg border border-[#3B5643] animate-fade-in flex items-center gap-2">
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800 flex flex-col font-sans">
      {/* 1. Top Navigation */}
      <TopNav
        roomId={roomId}
        isCloudConnected={isCloudConnected}
        currentUser={currentUser}
        isAdmin={isAdmin}
        onLoginGoogle={() => handleLoginGoogle()}
        onLogoutGoogle={handleLogoutGoogle}
        onOpenAddModal={() => {
          setEditingHall(null);
          setIsAddModalOpen(true);
        }}
        onOpenRoomModal={() => setIsRoomModalOpen(true)}
        onOpenGuideModal={() => setIsGuideModalOpen(true)}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
        onManualSync={handleManualSync}
        isSyncing={isSyncing}
      />

      {/* 2. Global Guarantee Guest Count Controller & Live KPIs */}
      <GuestCountBar
        guestCount={guestCount}
        onGuestCountChange={handleGuestCountChange}
        halls={halls}
      />

      {/* 3. Filter, Search, and View Mode Strip */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        statusCounts={statusCounts}
        sortKey={sortKey}
        sortOrder={sortOrder}
        onSortChange={(k, o) => {
          setSortKey(k);
          setSortOrder(o);
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* 4. Main Comparison View Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-6">
        {viewMode === 'table' ? (
          <HallTableView
            halls={processedHalls}
            guestCount={guestCount}
            lowestHallId={lowestHallId}
            sortKey={sortKey}
            sortOrder={sortOrder}
            onSortChange={(k, o) => {
              setSortKey(k);
              setSortOrder(o);
            }}
            onEditHall={(hall) => {
              setEditingHall(hall);
              setIsAddModalOpen(true);
            }}
            onDeleteHall={handleDeleteHall}
            onOpenAddModal={() => {
              setEditingHall(null);
              setIsAddModalOpen(true);
            }}
            onStatusChange={handleStatusChange}
            onPromptRejection={handlePromptRejection}
            onUpdateVisitSchedule={handleUpdateVisitSchedule}
          />
        ) : (
          <HallCardView
            halls={processedHalls}
            guestCount={guestCount}
            lowestHallId={lowestHallId}
            onEditHall={(hall) => {
              setEditingHall(hall);
              setIsAddModalOpen(true);
            }}
            onDeleteHall={handleDeleteHall}
            onOpenAddModal={() => {
              setEditingHall(null);
              setIsAddModalOpen(true);
            }}
            onStatusChange={handleStatusChange}
            onPromptRejection={handlePromptRejection}
            onUpdateVisitSchedule={handleUpdateVisitSchedule}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E7E2D9] bg-white py-6 text-center text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>웨딩홀 견적 비교 · 실시간 하객 보증인원 견적 연산</span>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-stone-500">
            <button
              type="button"
              onClick={handleExitToEntry}
              className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#F0ECE3] text-[#284232] border border-[#D9D3C7] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              첫 화면으로 이동
            </button>
            <span>방 코드: <strong className="font-mono text-[#284232]">{roomId}</strong></span>
            <button
              onClick={() => setIsGuideModalOpen(true)}
              className="text-[#4A6B53] hover:underline whitespace-nowrap"
            >
              모바일 ↔ PC 동기화 안내
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <HallFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveHall}
        editingHall={editingHall}
        roomId={roomId}
      />

      <RejectionModal
        isOpen={isRejectionModalOpen}
        hall={rejectionTargetHall}
        onClose={() => {
          setIsRejectionModalOpen(false);
          setRejectionTargetHall(null);
        }}
        onConfirm={handleConfirmRejection}
      />

      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        hall={deleteTargetHall}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeleteTargetHall(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <RoomSwitcherModal
        isOpen={isRoomModalOpen}
        onClose={() => setIsRoomModalOpen(false)}
        currentRoomId={roomId}
        onSwitchRoom={handleSwitchRoom}
        onExitToEntry={handleExitToEntry}
      />

      <SetupGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        isCloudConnected={isCloudConnected}
        roomId={roomId}
        currentUser={currentUser}
        onLoginGoogle={() => handleLoginGoogle()}
        onManualSync={handleManualSync}
        isSyncing={isSyncing}
      />

      {isAdmin && (
        <AdminRoomManagerModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          currentRoomId={roomId}
          onEnterRoom={(code) => {
            handleSwitchRoom(code);
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#284232] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg border border-[#3B5643] animate-fade-in flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
