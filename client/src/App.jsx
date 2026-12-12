import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Plus,
  Users,
  Wallet,
  MapPin,
  Sparkles,
  MessageSquare,
  FileText,
  PieChart,
  User,
  Award,
  ArrowLeft,
  KeyRound,
  LogIn,
  LogOut,
  Plane,
  Train,
  Bus,
  Building2,
  CheckCircle2,
  Split,
  Trash2,
  Smartphone,
  Lock,
  Unlock
} from 'lucide-react';

import NewTripWizard from './modules/onboarding/NewTripWizard';
import GroupSquadHub from './modules/collaboration/GroupSquadHub';
import ItineraryPlanner from './modules/itinerary/ItineraryPlanner';
import SmartSplitModal from './modules/expenses/SmartSplitModal';
import ReceiptScanner from './modules/expenses/ReceiptScanner';
import AiExpenseAssistant from './modules/ai/AiExpenseAssistant';
import TripRouteMap from './modules/map/TripRouteMap';
import TripMemoriesAndAnalytics from './modules/memories/TripMemoriesAndAnalytics';
import { InviteCodeBar, ProfileModal } from './components/RoyalModals';
import AuthGate from './components/AuthGate';
import UpiSettlementModal from './components/UpiSettlementModal';
import { calculateSettlements } from './utils/settlementEngine';
import { exportTripCsv, exportTripPdf } from './utils/exportReport';
import { tripApi, subscribeToTrip } from './services/tripApi';

const LEGACY_TRIPS_KEYS = ['tripsplit_trips', 'tripsplit_royal_trips_v1'];
const STORAGE_PROFILE_KEY = 'tripsplit_royal_profile_v1';
const STORAGE_AUTH_KEY = 'tripsplit_auth_v1';

const DEFAULT_PROFILE = {
  name: 'You (Organizer)',
  homeCity: 'Bengaluru',
  upiHandle: 'traveler@okaxis',
  travelStyle: 'Sunlit Explorer'
};
const MAX_VAULT_FILE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB

const BOOKING_CATALOG = {
  Hotels: [
    {
      id: 'htl_1',
      name: 'Vembanad Heritage Lakeside Villa',
      location: 'Alleppey',
      price: 4200,
      meta: '2 Nights • Breakfast Included • 4.8★'
    },
    {
      id: 'htl_2',
      name: 'Cardamom Ridge Eco Stay',
      location: 'Munnar',
      price: 3400,
      meta: '2 Nights • Tea Valley View • 4.7★'
    }
  ],
  Trains: [
    {
      id: 'trn_1',
      name: 'Kerala Express (12625) • 3AC',
      location: 'Bengaluru → Ernakulam',
      price: 1650,
      meta: 'Overnight • Confirmed Berth'
    },
    {
      id: 'trn_2',
      name: 'Vande Bharat Express • CC',
      location: 'Mangaluru → Kozhikode',
      price: 980,
      meta: 'Day Express • Fast Coastal Route'
    }
  ],
  Buses: [
    {
      id: 'bus_1',
      name: 'KSRTC Garuda Multi-Axle Sleeper',
      location: 'Bengaluru → Kochi',
      price: 1450,
      meta: 'AC Sleeper • Live Tracking'
    },
    {
      id: 'bus_2',
      name: 'Highland Luxury Coach',
      location: 'Kochi → Munnar',
      price: 620,
      meta: 'Ghat Road • Morning Departure'
    }
  ],
  Flights: [
    {
      id: 'flt_1',
      name: 'IndiGo 6E Coastal Direct',
      location: 'BLR → COK',
      price: 3850,
      meta: '1h 15m • 15kg Check-in'
    },
    {
      id: 'flt_2',
      name: 'Air India Express',
      location: 'BLR → TRV',
      price: 4300,
      meta: '1h 25m • Flexible Fare'
    }
  ]
};

function getMemberName(member) {
  return typeof member === 'string' ? member : member?.name || '';
}

function getUserIdentityKey(user) {
  const identity = getUserIdentity(user);
  return identity.userId || identity.email
    ? `${identity.userId}|${identity.email}`
    : null;
}

function getInitialTripIdFromUrl() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('tripId') || null;
}

function getUserIdentity(user) {
  return {
    userId: String(user?.userId || user?.id || user?._id || '').trim(),
    email: String(user?.email || '').trim().toLowerCase()
  };
}

function getTripsStorageKey(user) {
  const identity = getUserIdentity(user);
  const userKey = identity.userId || identity.email;
  return userKey ? `tripsplit_trips_${encodeURIComponent(userKey)}` : null;
}

function belongsToUser(trip, user) {
  const identity = getUserIdentity(user);
  if (
    identity.userId &&
    [trip?.createdBy, trip?.ownerId].some((id) => String(id || '').trim() === identity.userId)
  ) {
    return true;
  }

  const emails = [
    trip?.ownerEmail,
    trip?.organizerEmail,
    trip?.createdByEmail,
    ...(Array.isArray(trip?.members) ? trip.members.map((member) => member?.email) : [])
  ];
  return Boolean(
    identity.email &&
    emails.some((email) => String(email || '').trim().toLowerCase() === identity.email)
  );
}

function mergeTrips(...lists) {
  const byId = new Map();
  for (const trip of lists.flat()) {
    const id = trip?._id || trip?.id || trip?.clientId;
    if (trip && id) byId.set(String(id), trip);
  }
  return [...byId.values()];
}

function checkIsTripOrganizer(trip, currentProfile) {
  if (!trip) return false;

  const userName = (currentProfile?.name || '').trim().toLowerCase();
  const userEmail = (currentProfile?.email || '').trim().toLowerCase();
  const orgEmail = (trip.organizerEmail || trip.createdByEmail || '').trim().toLowerCase();
  const orgName = (trip.organizerName || trip.organizer || '').trim().toLowerCase();

  if (userEmail && orgEmail && orgEmail === userEmail) {
    return true;
  }

  if (orgName && userName && orgName === userName) {
    return true;
  }

  const members = Array.isArray(trip.members) ? trip.members : [];
  for (const m of members) {
    if (typeof m === 'object' && m !== null) {
      const role = String(m.role || '').toUpperCase();
      if (role === 'ORGANIZER') {
        const mEmail = String(m.email || '').trim().toLowerCase();
        const mName = String(m.name || '').trim().toLowerCase();
        if ((userEmail && mEmail && mEmail === userEmail) || (userName && mName && mName === userName)) {
          return true;
        }
      }
    } else if (typeof m === 'string') {
      const lower = m.toLowerCase();
      if (lower.includes('(organizer)')) {
        return true;
      }
    }
  }

  return !orgEmail && !orgName;
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [trips, setTrips] = useState([]);

  const [profile, setProfile] = useState(() => {
    try {
      if (localStorage.getItem(STORAGE_AUTH_KEY) === 'true') {
        const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
        if (saved) return JSON.parse(saved);
      } else {
        localStorage.removeItem(STORAGE_PROFILE_KEY);
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PROFILE;
  });

  const [activeTripId, setActiveTripId] = useState(() => getInitialTripIdFromUrl());
  const [activeTab, setActiveTab] = useState('expenses');
  const [showWizard, setShowWizard] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSmartSplit, setShowSmartSplit] = useState(false);
  const [showWrappedModal, setShowWrappedModal] = useState(false);
  const [upiSettlementTx, setUpiSettlementTx] = useState(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [toast, setToast] = useState('');
  const currentUserId = String(profile?.id || profile?._id || '').trim();
  const currentUserEmail = String(profile?.email || '').trim().toLowerCase();
  const currentUser = useMemo(
    () => (isAuthenticated ? { userId: currentUserId, email: currentUserEmail } : null),
    [isAuthenticated, currentUserId, currentUserEmail]
  );
  const currentUserKey = currentUser ? getUserIdentityKey(currentUser) : null;
  const currentUserStorageKey = currentUser?.userId || currentUser?.email || null;
  const hydratedTripsUserKey = useRef(null);

  // Quick expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Food');
  const [expPaidBy, setExpPaidBy] = useState('');
  const [expViaKitty, setExpViaKitty] = useState(false);

  // Bookings state
  const [bookingCategory, setBookingCategory] = useState('Hotels');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingPayViaKitty, setBookingPayViaKitty] = useState(false);

  // Vault state
  const [docTitle, setDocTitle] = useState('');
  const [docNote, setDocNote] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [docFileError, setDocFileError] = useState('');

  const notify = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist trips only after the current user's cache has been loaded.
  useEffect(() => {
    const storageKey = currentUser && getTripsStorageKey(currentUser);
    if (!storageKey || hydratedTripsUserKey.current !== currentUserKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(trips));
    } catch {
      // ignore quota errors
    }
  }, [trips, currentUser, currentUserKey]);

  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore quota errors
    }
  }, [profile, isAuthenticated]);

  // Load this user's cache first, then refresh it from MongoDB when available.
  useEffect(() => {
    hydratedTripsUserKey.current = null;
    if (!currentUser || !currentUserKey) return undefined;

    let mounted = true;
    const storageKey = getTripsStorageKey(currentUser);
    let cachedTrips = [];
    try {
      const saved = storageKey && localStorage.getItem(storageKey);
      const parsed = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed)) cachedTrips = parsed;
    } catch {
      // ignore invalid or unavailable scoped cache data
    }

    for (const legacyKey of LEGACY_TRIPS_KEYS) {
      try {
        const legacySaved = localStorage.getItem(legacyKey);
        if (!legacySaved) continue;
        const legacyTrips = JSON.parse(legacySaved);
        if (!Array.isArray(legacyTrips)) {
          localStorage.removeItem(legacyKey);
          continue;
        }
        cachedTrips = mergeTrips(
          cachedTrips,
          legacyTrips.filter((trip) => belongsToUser(trip, currentUser))
        );
        localStorage.setItem(storageKey, JSON.stringify(cachedTrips));
        localStorage.removeItem(legacyKey);
      } catch {
        // Keep legacy cache data if it cannot be safely migrated.
      }
    }
    hydratedTripsUserKey.current = currentUserKey;

    if (cachedTrips.length > 0) {
      Promise.resolve().then(() => {
        if (mounted && hydratedTripsUserKey.current === currentUserKey) {
          setTrips(cachedTrips);
        }
      });
    }

    tripApi
      .getTrips?.(currentUser)
      .then((remoteTrips) => {
        const list = Array.isArray(remoteTrips) ? remoteTrips : remoteTrips?.trips;
        if (mounted && Array.isArray(list)) {
          hydratedTripsUserKey.current = currentUserKey;
          setTrips((currentTrips) => mergeTrips(currentTrips, list));
        }
      })
      .catch(() => {
        // Offline / local mode fallback
      });
    return () => {
      mounted = false;
    };
  }, [currentUser, currentUserKey, currentUserStorageKey]);

  // Sync activeTripId with browser Back / Forward history
  useEffect(() => {
    const handlePopState = (event) => {
      const stateTripId = event.state?.tripId ?? getInitialTripIdFromUrl();
      setActiveTripId(stateTripId || null);
      setActiveTab('expenses');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openTrip = (tripId, { pushHistory = true } = {}) => {
    setActiveTripId(tripId);
    setActiveTab('expenses');

    if (pushHistory && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tripId) {
        url.searchParams.set('tripId', tripId);
      } else {
        url.searchParams.delete('tripId');
      }
      window.history.pushState({ tripId: tripId || null }, '', url.toString());
    }
  };

  const goHome = () => {
    setActiveTripId(null);
    setActiveTab('expenses');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('tripId');
      window.history.pushState({ tripId: null }, '', url.toString());
    }
  };

  const resetUserTripState = () => {
    hydratedTripsUserKey.current = null;
    setTrips([]);
    setActiveTripId(null);
  };

  const handleSaveProfile = (nextProfile) => {
    if (getUserIdentityKey(nextProfile) !== currentUserKey) {
      resetUserTripState();
    }
    setProfile(nextProfile);
    notify('Profile saved');
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem(STORAGE_AUTH_KEY);
      localStorage.removeItem(STORAGE_PROFILE_KEY);
    } catch {
      // ignore storage errors
    }
    resetUserTripState();
    setProfile(DEFAULT_PROFILE);
    setIsAuthenticated(false);
    goHome();
  };

  // Check ?join=CODE on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get('join');
    if (joinParam) {
      setJoinCodeInput(joinParam.toUpperCase());
    }
  }, []);

  const activeTrip = useMemo(
    () => trips.find((t) => (t._id || t.id) === activeTripId) || null,
    [trips, activeTripId]
  );

  const isTripCompleted = Boolean(activeTrip?.isCompleted);
  const isOrganizer = useMemo(
    () => checkIsTripOrganizer(activeTrip, profile),
    [activeTrip, profile]
  );

  // Subscribe to Socket.IO updates for the current user's active trip.
  useEffect(() => {
    if (!activeTripId || !currentUserKey) return;
    const unsub = subscribeToTrip?.(activeTripId, (updatedTrip) => {
      if (!updatedTrip) return;
      setTrips((prev) =>
        prev.map((t) => {
          const currentId = t._id || t.id;
          const incomingId = updatedTrip._id || updatedTrip.id;
          const matchesClientId = updatedTrip.clientId && currentId === updatedTrip.clientId;
          return currentId === incomingId || matchesClientId ? updatedTrip : t;
        })
      );
    }, currentUser);
    return () => {
      unsub?.();
    };
  }, [activeTripId, currentUserKey, currentUser]);

  const memberNames = useMemo(() => {
    const raw = (activeTrip?.members || []).map(getMemberName).filter(Boolean);
    return raw.length > 0 ? raw : [profile.name || 'You (Organizer)'];
  }, [activeTrip, profile.name]);

  useEffect(() => {
    if (memberNames.length > 0 && !memberNames.includes(expPaidBy)) {
      setExpPaidBy(memberNames[0]);
    }
  }, [memberNames, expPaidBy]);

  const updateTrip = (tripId, updater, { allowWhenCompleted = false } = {}) => {
    setTrips((prev) =>
      prev.map((trip) => {
        const id = trip._id || trip.id;
        if (id !== tripId) return trip;
        if (trip.isCompleted && !allowWhenCompleted) {
          return trip;
        }
        const nextTrip = typeof updater === 'function' ? updater(trip) : { ...trip, ...updater };
        tripApi.syncTrip?.(id, nextTrip, currentUser).catch(() => {});
        return nextTrip;
      })
    );
  };

  const guardTripEditable = () => {
    if (activeTrip?.isCompleted) {
      notify('This trip is completed and locked against further changes.');
      return false;
    }
    return true;
  };

  const handleToggleTripCompletion = () => {
    if (!activeTrip) return;
    if (!isOrganizer) {
      notify('Only the trip organizer can complete or reopen this trip.');
      return;
    }

    const nextState = !Boolean(activeTrip.isCompleted);
    if (nextState) {
      const ok = window.confirm(
        `Mark "${activeTrip.title}" as completed? All expenses, splits, bookings, vault uploads, and edits will be locked.`
      );
      if (!ok) return;
    }

    const id = activeTrip._id || activeTrip.id;
    updateTrip(
      id,
      (trip) => ({
        ...trip,
        isCompleted: nextState,
        completedAt: nextState ? new Date().toISOString() : null,
        completedBy: nextState ? profile.name : null
      }),
      { allowWhenCompleted: true }
    );

    notify(
      nextState
        ? `"${activeTrip.title}" marked as completed. Editing is now locked.`
        : `"${activeTrip.title}" reopened for editing.`
    );
  };

  const handleCreateTrip = async (newTripData) => {
    const tempId = `trip_${Date.now()}`;
    const created = {
      ...newTripData,
      _id: tempId,
      id: tempId,
      clientId: tempId,
      isCompleted: false,
      completedAt: null,
      organizerName: newTripData.organizerName || profile.name,
      organizerEmail: newTripData.organizerEmail || profile.email || '',
      createdBy: currentUser?.userId || undefined,
      ownerEmail: currentUser?.email || undefined,
      expenses: [],
      messages: [],
      votes: [],
      documents: [],
      memories: [],
      splitRules: []
    };

    setTrips((prev) => [created, ...prev]);
    setShowWizard(false);
    openTrip(tempId);
    notify(`Created "${created.title}"`);

    try {
      const apiPayload = { ...created };
      delete apiPayload._id;
      const savedTrip = await tripApi.createTrip?.(apiPayload, currentUser);
      const resolvedTrip = savedTrip?.trip || savedTrip;
      const mongoId = resolvedTrip?._id || resolvedTrip?.id;
      if (resolvedTrip && mongoId) {
        const normalized = { ...resolvedTrip, _id: mongoId, id: mongoId };
        setTrips((prev) =>
          prev.map((t) => ((t._id || t.id) === tempId ? normalized : t))
        );
        setActiveTripId((curr) => (curr === tempId ? mongoId : curr));
        if (typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          if (url.searchParams.get('tripId') === tempId) {
            url.searchParams.set('tripId', mongoId);
            window.history.replaceState({ tripId: mongoId }, '', url.toString());
          }
        }
      }
    } catch {
      // Keep local trip if backend is unreachable
    }
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    if (!code) return;

    const found = trips.find((t) => (t.inviteCode || '').toUpperCase() === code);
    if (!found) {
      notify(`No trip found with invite code "${code}"`);
      return;
    }

    const id = found._id || found.id;
    const currentMembers = (found.members || []).map(getMemberName);
    if (!found.isCompleted && !currentMembers.includes(profile.name)) {
      updateTrip(id, (trip) => ({
        ...trip,
        members: [...(trip.members || []), profile.name]
      }));
    }
    setJoinCodeInput('');
    openTrip(id);
    notify(found.isCompleted ? `Opened completed trip "${found.title}"` : `Joined "${found.title}"`);
  };

  const handleLogQuickExpense = (e) => {
    e.preventDefault();
    if (!activeTrip || !guardTripEditable()) return;

    const numericAmt = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(numericAmt) || numericAmt <= 0) {
      notify('Enter an expense description and valid amount');
      return;
    }

    const kittyBalance = Number(activeTrip.sharedKitty || 0);
    if (expViaKitty && kittyBalance < numericAmt) {
      notify(`Insufficient Shared UPI Kitty balance (₹${kittyBalance.toLocaleString()} available)`);
      return;
    }

    const payer = expPaidBy || memberNames[0];
    const equalShare = Math.round((numericAmt / memberNames.length) * 100) / 100;

    const newExpense = {
      id: `exp_${Date.now()}`,
      title: expTitle.trim(),
      amount: numericAmt,
      category: expCategory,
      paidBy: payer,
      paidViaPool: Boolean(expViaKitty),
      splits: expViaKitty
        ? []
        : memberNames.map((name) => ({ name, amountOwed: equalShare })),
      date: new Date().toISOString().slice(0, 10)
    };

    const id = activeTrip._id || activeTrip.id;
    updateTrip(id, (trip) => ({
      ...trip,
      sharedKitty: expViaKitty
        ? Math.max(0, Number(trip.sharedKitty || 0) - numericAmt)
        : Number(trip.sharedKitty || 0),
      expenses: [newExpense, ...(trip.expenses || [])]
    }));

    setExpTitle('');
    setExpAmount('');
    setExpViaKitty(false);
    notify(`Logged ₹${numericAmt.toLocaleString()} for "${newExpense.title}"`);
  };

  const handleConfirmSmartSplit = (splitPayload) => {
    if (!activeTrip || !guardTripEditable()) return;
    const kittyBalance = Number(activeTrip.sharedKitty || 0);
    if (splitPayload.paidViaPool && kittyBalance < splitPayload.amount) {
      notify(`Insufficient Shared UPI Kitty balance (₹${kittyBalance.toLocaleString()} available)`);
      return;
    }

    const id = activeTrip._id || activeTrip.id;
    const newExpense = {
      id: `exp_${Date.now()}`,
      ...splitPayload,
      date: new Date().toISOString().slice(0, 10)
    };

    updateTrip(id, (trip) => ({
      ...trip,
      sharedKitty: splitPayload.paidViaPool
        ? Math.max(0, Number(trip.sharedKitty || 0) - splitPayload.amount)
        : Number(trip.sharedKitty || 0),
      expenses: [newExpense, ...(trip.expenses || [])]
    }));

    notify(`Smart split applied: ${newExpense.title}`);
  };

  const handleRecordUpiSettlement = (tx, upiHandleUsed) => {
    if (!activeTrip || !tx || !guardTripEditable()) return;
    const id = activeTrip._id || activeTrip.id;
    const amount = Number(tx.amount || 0);
    if (amount <= 0) return;

    const settlementExpense = {
      id: `settle_${Date.now()}`,
      title: `UPI Settlement: ${tx.from} → ${tx.to}${upiHandleUsed ? ` (${upiHandleUsed})` : ''}`,
      amount,
      category: 'Settlement',
      paidBy: tx.from,
      paidViaPool: false,
      splits: [{ name: tx.to, amountOwed: amount }],
      date: new Date().toISOString().slice(0, 10)
    };

    updateTrip(id, (trip) => ({
      ...trip,
      expenses: [settlementExpense, ...(trip.expenses || [])]
    }));

    notify(`Settled ₹${amount.toLocaleString()} (${tx.from} → ${tx.to})`);
  };

  const handleDeleteExpense = (expenseId) => {
    if (!activeTrip || !guardTripEditable()) return;
    const id = activeTrip._id || activeTrip.id;
    updateTrip(id, (trip) => {
      const target = (trip.expenses || []).find((ex) => ex.id === expenseId);
      const refundKitty = target?.paidViaPool ? Number(target.amount || 0) : 0;
      return {
        ...trip,
        sharedKitty: Number(trip.sharedKitty || 0) + refundKitty,
        expenses: (trip.expenses || []).filter((ex) => ex.id !== expenseId)
      };
    });
    notify('Expense removed');
  };

  const handleBookItem = (item) => {
    if (!activeTrip || !guardTripEditable()) return;
    const kittyBalance = Number(activeTrip.sharedKitty || 0);
    if (bookingPayViaKitty && kittyBalance < item.price) {
      notify(`Insufficient Shared UPI Kitty balance (₹${kittyBalance.toLocaleString()} available)`);
      return;
    }

    const categoryMap = {
      Hotels: 'Stay',
      Trains: 'Transit',
      Buses: 'Transit',
      Flights: 'Transit'
    };

    const equalShare = Math.round((item.price / memberNames.length) * 100) / 100;
    const newExpense = {
      id: `bk_${Date.now()}`,
      title: `${bookingCategory}: ${item.name}`,
      amount: item.price,
      category: categoryMap[bookingCategory] || 'Transit',
      paidBy: memberNames[0],
      paidViaPool: Boolean(bookingPayViaKitty),
      splits: bookingPayViaKitty
        ? []
        : memberNames.map((name) => ({ name, amountOwed: equalShare })),
      date: new Date().toISOString().slice(0, 10)
    };

    const id = activeTrip._id || activeTrip.id;
    updateTrip(id, (trip) => ({
      ...trip,
      sharedKitty: bookingPayViaKitty
        ? Math.max(0, Number(trip.sharedKitty || 0) - item.price)
        : Number(trip.sharedKitty || 0),
      expenses: [newExpense, ...(trip.expenses || [])]
    }));

    notify(`Booked "${item.name}" & logged ₹${item.price.toLocaleString()}`);
  };

  const handleDocFileChange = (e) => {
    const file = e.target.files?.[0];
    setDocFileError('');
    if (!file) {
      setDocFile(null);
      return;
    }

    if (file.size > MAX_VAULT_FILE_BYTES) {
      setDocFile(null);
      e.target.value = '';
      setDocFileError('Please select a file smaller than 1.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setDocFile({
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: reader.result
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAddDocument = (e) => {
    e.preventDefault();
    if (!activeTrip || !guardTripEditable()) return;

    const finalTitle = docTitle.trim() || docFile?.name || '';
    if (!finalTitle) {
      notify('Enter a document title or attach a file');
      return;
    }

    const id = activeTrip._id || activeTrip.id;
    updateTrip(id, (trip) => ({
      ...trip,
      documents: [
        {
          id: `doc_${Date.now()}`,
          title: finalTitle,
          note: docNote.trim(),
          file: docFile,
          addedAt: new Date().toLocaleDateString()
        },
        ...(trip.documents || [])
      ]
    }));

    setDocTitle('');
    setDocNote('');
    setDocFile(null);
    setDocFileError('');
    notify('Saved to Trip Vault');
  };

  const overallSpend = useMemo(
    () =>
      trips.reduce(
        (sum, t) => sum + (t.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0),
        0
      ),
    [trips]
  );

  // ==================== AUTH GATE ====================
  if (!isAuthenticated) {
    return (
      <AuthGate
        defaultProfile={profile}
        onAuthenticated={(userProfile) => {
          if (getUserIdentityKey(userProfile) !== currentUserKey) {
            resetUserTripState();
          }
          setProfile((prev) => ({ ...prev, ...userProfile }));
          try {
            localStorage.setItem(STORAGE_AUTH_KEY, 'true');
          } catch {
            // ignore storage errors
          }
          setIsAuthenticated(true);
          notify(`Welcome aboard, ${userProfile.name}!`);
        }}
      />
    );
  }

  // ==================== HOME DASHBOARD ====================
  if (!activeTrip) {
    return (
      <div className="home-shell">
        {toast && (
          <div className="wizard-card card-3d" style={{ marginBottom: '1rem', padding: '0.75rem 1rem' }}>
            <strong style={{ color: '#c2410c' }}>{toast}</strong>
          </div>
        )}

        <div className="royal-hero">
          <div className="top-bar" style={{ marginBottom: '0.85rem' }}>
            <span className="royal-crown-badge">
              <Crown size={14} /> TripSplit Sunlit Travel OS
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setShowProfileModal(true)}
              >
                <User size={16} /> {profile.name}
              </button>
              <button
                type="button"
                className="primary-btn-sm"
                onClick={() => setShowWizard(true)}
              >
                <Plus size={16} /> New Trip
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={handleSignOut}
              >
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          </div>

          <h1>Plan Journeys, Pool Funds & Settle Effortlessly</h1>
          <p className="subtitle" style={{ marginTop: '0.45rem', maxWidth: '680px' }}>
            Run solo adventures or group expeditions with shared UPI kitty tracking, smart splits,
            route maps, and instant bookings.
          </p>

          <form
            onSubmit={handleJoinByCode}
            style={{
              display: 'flex',
              gap: '0.55rem',
              marginTop: '1.1rem',
              maxWidth: '430px',
              flexWrap: 'wrap'
            }}
          >
            <input
              type="text"
              placeholder="Enter invite code (e.g., SOU641)"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              style={{ flex: '1 1 190px' }}
            />
            <button type="submit" className="secondary-btn">
              <LogIn size={16} /> Join Trip
            </button>
          </form>
        </div>

        <div className="stats-grid perspective-wrap">
          <div className="stat-card card-3d">
            <small>Active Trips</small>
            <h3>{trips.length}</h3>
          </div>
          <div className="stat-card card-3d">
            <small>Total Logged Spend</small>
            <h3>₹{overallSpend.toLocaleString()}</h3>
          </div>
          <div className="stat-card card-3d">
            <small>Home Base</small>
            <h3>{profile.homeCity}</h3>
          </div>
        </div>

        <div className="module-grid perspective-wrap">
          {trips.map((trip) => {
            const id = trip._id || trip.id;
            const spent = (trip.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
            const tMembers = (trip.members || []).map(getMemberName).filter(Boolean);

            return (
              <div
                key={id}
                className="card-box card-3d trip-select-card"
                onClick={() => openTrip(id)}
              >
                {trip.coverImage && (
                  <img src={trip.coverImage} alt={trip.title} className="trip-cover-img" />
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="mode-badge">
                      <Users size={12} /> {trip.mode === 'SOLO' ? 'SOLO MODE' : 'GROUP MODE'}
                    </span>
                    {trip.isCompleted && (
                      <span
                        className="mode-badge"
                        style={{ background: '#ecfdf5', color: '#047857', borderColor: '#6ee7b7' }}
                      >
                        <Lock size={11} /> Completed
                      </span>
                    )}
                  </div>
                  {trip.inviteCode && (
                    <span className="invite-pill">
                      <KeyRound size={12} /> {trip.inviteCode}
                    </span>
                  )}
                </div>

                <h3 style={{ marginTop: '0.6rem' }}>{trip.title}</h3>
                <p className="dest-text">
                  <MapPin size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> {trip.destination}
                  {trip.startDate ? ` • ${trip.startDate}` : ''}
                  {trip.endDate ? ` → ${trip.endDate}` : ''}
                </p>

                {trip.mode === 'GROUP' && tMembers.length > 0 && (
                  <p className="muted" style={{ fontSize: '0.82rem', marginTop: '0.5rem' }}>
                    <strong>Squad:</strong> {tMembers.join(', ')}
                  </p>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '0.9rem',
                    paddingTop: '0.7rem',
                    borderTop: '1px solid #eeddcc'
                  }}
                >
                  <span className="muted" style={{ fontSize: '0.84rem' }}>
                    Spent: <strong style={{ color: '#1f1411' }}>₹{spent.toLocaleString()}</strong>
                  </span>
                  <span className="text-mint" style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                    Open Trip →
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {showWizard && (
          <NewTripWizard
            defaultOrganizer={profile.name}
            onCreate={handleCreateTrip}
            onClose={() => setShowWizard(false)}
          />
        )}

        {showProfileModal && (
          <ProfileModal
            profile={profile}
            tripCount={trips.length}
            totalSpend={overallSpend}
            onSave={handleSaveProfile}
            onClose={() => setShowProfileModal(false)}
          />
        )}
      </div>
    );
  }

  // ==================== ACTIVE TRIP WORKSPACE ====================
  const tripId = activeTrip._id || activeTrip.id;
  const expenses = activeTrip.expenses || [];
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const budget = Number(activeTrip.totalBudget || 0);
  const remainingBudget = budget - totalSpent;
  const sharedKitty = Number(activeTrip.sharedKitty ?? activeTrip.kittyBalance ?? 0);
  const isGroup = activeTrip.mode === 'GROUP';

  const { balances, transactions } = calculateSettlements(
    isGroup ? memberNames : [memberNames[0]],
    expenses
  );

  const filteredBookings = (BOOKING_CATALOG[bookingCategory] || []).filter((item) => {
    const q = bookingSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="workspace-shell">
      {toast && (
        <div className="wizard-card card-3d" style={{ marginBottom: '1rem', padding: '0.75rem 1rem' }}>
          <strong style={{ color: '#c2410c' }}>{toast}</strong>
        </div>
      )}

      {/* Workspace Header */}
      <div className="card-box card-3d" style={{ marginBottom: '1.25rem' }}>
        <div className="workspace-header" style={{ marginBottom: 0 }}>
          <div>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="mode-badge">
                <Users size={12} /> {isGroup ? 'GROUP MODE' : 'SOLO MODE'}
              </span>
              {isTripCompleted && (
                <span
                  className="mode-badge"
                  style={{ background: '#ecfdf5', color: '#047857', borderColor: '#6ee7b7' }}
                >
                  <Lock size={12} /> Completed & Locked
                </span>
              )}
            </div>

            <h2 style={{ marginTop: '0.45rem' }}>{activeTrip.title}</h2>
            <p className="dest-text">
              {activeTrip.destination}
              {activeTrip.startDate ? ` • ${activeTrip.startDate}` : ''}
              {activeTrip.endDate ? ` → ${activeTrip.endDate}` : ''}
            </p>

            {/* Visible Team Member Names */}
            {isGroup && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  flexWrap: 'wrap',
                  marginTop: '0.6rem'
                }}
              >
                <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Team ({memberNames.length}):
                </span>
                {memberNames.map((mName) => (
                  <span
                    key={mName}
                    style={{
                      padding: '0.22rem 0.6rem',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      background: '#fff7ed',
                      color: '#9a3412',
                      border: '1px solid #fdba74'
                    }}
                  >
                    {mName}
                  </span>
                ))}
              </div>
            )}

            {isGroup && activeTrip.inviteCode && (
              <InviteCodeBar
                inviteCode={activeTrip.inviteCode}
                tripTitle={activeTrip.title}
                onNotify={notify}
              />
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {isOrganizer && (
              <button
                type="button"
                className={isTripCompleted ? 'ghost-btn' : 'primary-btn-sm'}
                onClick={handleToggleTripCompletion}
              >
                {isTripCompleted ? <Unlock size={15} /> : <Lock size={15} />}
                {isTripCompleted ? 'Reopen Trip' : 'Complete Trip'}
              </button>
            )}
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setShowProfileModal(true)}
            >
              <User size={16} /> Profile
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setShowWrappedModal(true)}
            >
              <Award size={16} /> Trip Wrapped
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={goHome}
            >
              <ArrowLeft size={16} /> All Trips
            </button>
          </div>
        </div>

        {isTripCompleted && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              borderRadius: '12px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              fontSize: '0.86rem',
              fontWeight: 600
            }}
          >
            This trip has been marked completed. All new expenses, splits, bookings, vault uploads, and edits are locked—you can still view summaries, export CSV/PDF reports, and open Trip Wrapped.
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="stats-grid perspective-wrap">
        <div className="stat-card card-3d">
          <small>Total Spent</small>
          <h3>₹{totalSpent.toLocaleString()}</h3>
        </div>
        <div className="stat-card card-3d">
          <small>Budget Remaining</small>
          <h3 className={remainingBudget < 0 ? 'text-danger' : 'text-mint'}>
            ₹{remainingBudget.toLocaleString()}
          </h3>
        </div>
        {isGroup && (
          <div className="stat-card card-3d">
            <small>Shared UPI Kitty</small>
            <h3 style={{ color: '#c2410c' }}>₹{sharedKitty.toLocaleString()}</h3>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="tab-bar">
        <button
          type="button"
          className={activeTab === 'expenses' ? 'active' : ''}
          onClick={() => setActiveTab('expenses')}
        >
          <Wallet size={15} /> Expenses & Splits
        </button>
        <button
          type="button"
          className={activeTab === 'itinerary' ? 'active' : ''}
          onClick={() => setActiveTab('itinerary')}
        >
          <Sparkles size={15} /> AI Itinerary & Votes
        </button>
        <button
          type="button"
          className={activeTab === 'map' ? 'active' : ''}
          onClick={() => setActiveTab('map')}
        >
          <MapPin size={15} /> Route Map
        </button>
        <button
          type="button"
          className={activeTab === 'bookings' ? 'active' : ''}
          onClick={() => setActiveTab('bookings')}
        >
          <Plane size={15} /> Bookings (Hotels/Travel)
        </button>
        <button
          type="button"
          className={activeTab === 'vault' ? 'active' : ''}
          onClick={() => setActiveTab('vault')}
        >
          <FileText size={15} /> Vault & Docs
        </button>
        <button
          type="button"
          className={activeTab === 'memories' ? 'active' : ''}
          onClick={() => setActiveTab('memories')}
        >
          <PieChart size={15} /> Analytics & Memories
        </button>
        {isGroup && (
          <button
            type="button"
            className={activeTab === 'squad' ? 'active' : ''}
            onClick={() => setActiveTab('squad')}
          >
            <MessageSquare size={15} /> Squad Chat & Roles
          </button>
        )}
      </div>

      {/* TAB 1: EXPENSES & SPLITS */}
      {activeTab === 'expenses' && (
        <div className="module-grid perspective-wrap">
          <div className="card-box card-3d">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ margin: 0 }}>Quick Expense</h3>
              {isGroup && (
                <button
                  type="button"
                  className="secondary-btn"
                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                  disabled={isTripCompleted}
                  onClick={() => {
                    if (!guardTripEditable()) return;
                    setShowSmartSplit(true);
                  }}
                >
                  <Split size={14} /> Smart Split
                </button>
              )}
            </div>

            <fieldset disabled={isTripCompleted} style={{ border: 'none', padding: 0, margin: 0 }}>
              <ReceiptScanner
                onExtracted={({ title, amount }) => {
                  if (!guardTripEditable()) return;
                  if (title) setExpTitle(title);
                  if (amount) setExpAmount(String(amount));
                }}
              />

              <form onSubmit={handleLogQuickExpense}>
                <input
                  type="text"
                  placeholder="What was this for?"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  style={{ marginBottom: '0.6rem' }}
                />

                <div className="row-2" style={{ marginTop: 0 }}>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    placeholder="Amount (₹)"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                  />
                  <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)}>
                    <option>Food</option>
                    <option>Stay</option>
                    <option>Transit</option>
                    <option>Activities</option>
                  </select>
                </div>

                {isGroup && (
                  <>
                    <select
                      value={expPaidBy}
                      onChange={(e) => setExpPaidBy(e.target.value)}
                      style={{ marginBottom: '0.6rem' }}
                    >
                      {memberNames.map((name) => (
                        <option key={name} value={name}>
                          Paid by: {name}
                        </option>
                      ))}
                    </select>

                    <label className="checkbox-row" style={{ marginBottom: '0.75rem' }}>
                      <input
                        type="checkbox"
                        checked={expViaKitty}
                        onChange={(e) => setExpViaKitty(e.target.checked)}
                      />
                      <span>
                        Deduct from Shared UPI Kitty (₹{sharedKitty.toLocaleString()} available)
                      </span>
                    </label>
                  </>
                )}

                <button type="submit" className="primary-btn" disabled={isTripCompleted}>
                  Log Expense
                </button>
              </form>
            </fieldset>
          </div>

          {isGroup ? (
            <div className="card-box card-3d">
              <h3>Minimum Settlement Plan</h3>
              <p className="muted" style={{ fontSize: '0.84rem', marginBottom: '0.75rem' }}>
                Shared UPI Kitty expenses are pooled and excluded from member-to-member debts.
              </p>

              {transactions.length === 0 ? (
                <p className="text-mint" style={{ fontWeight: 600 }}>
                  All group balances are settled!
                </p>
              ) : (
                transactions.map((tx, idx) => (
                  <div
                    key={`${tx.from}-${tx.to}-${idx}`}
                    className="settle-row"
                    style={{ gap: '0.5rem', flexWrap: 'wrap' }}
                  >
                    <span style={{ flex: '1 1 150px' }}>
                      <strong>{tx.from}</strong> pays <strong>{tx.to}</strong>
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span className="amount-pill">₹{tx.amount.toLocaleString()}</span>
                      <button
                        type="button"
                        className="primary-btn-sm"
                        disabled={isTripCompleted}
                        style={{
                          padding: '0.28rem 0.6rem',
                          fontSize: '0.76rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                        onClick={() => {
                          if (!guardTripEditable()) return;
                          setUpiSettlementTx(tx);
                        }}
                      >
                        <Smartphone size={12} /> Pay UPI
                      </button>
                    </div>
                  </div>
                ))
              )}

              <div style={{ marginTop: '0.85rem', paddingTop: '0.7rem', borderTop: '1px solid #eeddcc' }}>
                <small className="muted" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 700 }}>
                  NET BALANCES
                </small>
                {Object.entries(balances).map(([person, bal]) => (
                  <div
                    key={person}
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', padding: '0.2rem 0' }}
                  >
                    <span>{person}</span>
                    <strong className={bal >= 0 ? 'text-mint' : 'text-danger'}>
                      {bal >= 0 ? `+₹${bal.toLocaleString()}` : `-₹${Math.abs(bal).toLocaleString()}`}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="card-box card-3d">
              <h3>Solo Budget Pace</h3>
              <p className="muted" style={{ fontSize: '0.88rem', marginBottom: '0.6rem' }}>
                Planned Budget: <strong>₹{budget.toLocaleString()}</strong>
              </p>
              <p className="muted" style={{ fontSize: '0.88rem' }}>
                Remaining: <strong className={remainingBudget < 0 ? 'text-danger' : 'text-mint'}>
                  ₹{remainingBudget.toLocaleString()}
                </strong>
              </p>
            </div>
          )}

          {/* Expense Ledger */}
          <div className="card-box card-3d full-span">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
                marginBottom: '0.75rem'
              }}
            >
              <h3 style={{ margin: 0 }}>Logged Expenses ({expenses.length})</h3>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="ghost-btn"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                  onClick={() => {
                    exportTripCsv(activeTrip, balances, transactions);
                    notify('Exported CSV report');
                  }}
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                  onClick={() => exportTripPdf(activeTrip, balances, transactions)}
                >
                  Export PDF
                </button>
              </div>
            </div>

            {expenses.length === 0 ? (
              <p className="muted">No expenses logged yet.</p>
            ) : (
              expenses.map((exp) => (
                <div key={exp.id} className="expense-item">
                  <div>
                    <strong>{exp.title}</strong>
                    <small>
                      {exp.category}
                      {isGroup
                        ? exp.paidViaPool
                          ? ' • Paid via Shared UPI Kitty'
                          : ` • Paid by ${exp.paidBy}`
                        : ''}
                      {exp.date ? ` • ${exp.date}` : ''}
                    </small>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span className="exp-amt">₹{Number(exp.amount || 0).toLocaleString()}</span>
                    <button
                      type="button"
                      className="ghost-btn"
                      disabled={isTripCompleted}
                      style={{ padding: '0.35rem 0.55rem' }}
                      onClick={() => handleDeleteExpense(exp.id)}
                      aria-label={`Delete ${exp.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI ITINERARY & VOTES */}
      {activeTab === 'itinerary' && (
        <fieldset disabled={isTripCompleted} style={{ border: 'none', padding: 0, margin: 0 }}>
          <ItineraryPlanner
            trip={activeTrip}
            currentUser={profile.name}
            onUpdateTrip={(nextPartial) => {
              if (!guardTripEditable()) return;
              updateTrip(tripId, nextPartial);
            }}
            onNotify={notify}
          />
        </fieldset>
      )}

      {/* TAB 3: ROUTE MAP */}
      {activeTab === 'map' && (
        <fieldset disabled={isTripCompleted} style={{ border: 'none', padding: 0, margin: 0 }}>
          <TripRouteMap
            trip={activeTrip}
            onUpdateTrip={(nextPartial) => {
              if (!guardTripEditable()) return;
              updateTrip(tripId, nextPartial);
            }}
            onNotify={notify}
          />
        </fieldset>
      )}

      {/* TAB 4: BOOKINGS HUB */}
      {activeTab === 'bookings' && (
        <fieldset disabled={isTripCompleted} style={{ border: 'none', padding: 0, margin: 0 }}>
          <div className="card-box card-3d">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
              <div>
                <h3>Travel & Stay Bookings</h3>
                <p className="muted" style={{ fontSize: '0.85rem' }}>
                  Instant booking confirmation with automatic expense logging.
                </p>
              </div>
              {isGroup && (
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={bookingPayViaKitty}
                    onChange={(e) => setBookingPayViaKitty(e.target.checked)}
                  />
                  <span>Pay bookings via Shared UPI Kitty</span>
                </label>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
              {Object.keys(BOOKING_CATALOG).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={bookingCategory === cat ? 'primary-btn-sm' : 'ghost-btn'}
                  onClick={() => setBookingCategory(cat)}
                >
                  {cat === 'Hotels' && <Building2 size={14} />}
                  {cat === 'Trains' && <Train size={14} />}
                  {cat === 'Buses' && <Bus size={14} />}
                  {cat === 'Flights' && <Plane size={14} />}
                  {cat}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder={`Search ${bookingCategory.toLowerCase()} by name or city...`}
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              style={{ marginBottom: '1rem', maxWidth: '420px' }}
            />

            <div className="module-grid">
              {filteredBookings.map((item) => (
                <div key={item.id} className="card-box card-3d">
                  <strong>{item.name}</strong>
                  <p className="dest-text">{item.location}</p>
                  <p className="muted" style={{ fontSize: '0.82rem', margin: '0.4rem 0 0.85rem' }}>
                    {item.meta}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="exp-amt">₹{item.price.toLocaleString()}</span>
                    <button
                      type="button"
                      className="primary-btn-sm"
                      disabled={isTripCompleted}
                      onClick={() => handleBookItem(item)}
                    >
                      Book & Log
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </fieldset>
      )}

      {/* TAB 5: VAULT & DOCS */}
      {activeTab === 'vault' && (
        <div className="module-grid perspective-wrap">
          <fieldset disabled={isTripCompleted} style={{ border: 'none', padding: 0, margin: 0 }}>
            <div className="card-box card-3d">
              <h3>Add Trip Document / Note</h3>
              <form onSubmit={handleAddDocument}>
                <input
                  type="text"
                  placeholder="Document title (e.g., Resort Booking ID)"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  style={{ marginBottom: '0.6rem' }}
                />
                <textarea
                  rows={3}
                  placeholder="Confirmation number, check-in rules, or emergency info..."
                  value={docNote}
                  onChange={(e) => setDocNote(e.target.value)}
                  style={{ marginBottom: '0.7rem' }}
                />
                <div style={{ marginBottom: '0.75rem' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#7c2d12',
                      marginBottom: '0.3rem'
                    }}
                  >
                    Upload File (PDF, Image, Ticket, etc. — max 1.5 MB)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
                    onChange={handleDocFileChange}
                    style={{ marginBottom: '0.25rem' }}
                  />
                  {docFile && (
                    <small className="muted" style={{ display: 'block', fontSize: '0.78rem' }}>
                      Selected: <strong>{docFile.name}</strong> ({Math.max(1, Math.round(docFile.size / 1024))} KB)
                    </small>
                  )}
                  {docFileError && (
                    <small className="text-danger" style={{ display: 'block', fontSize: '0.78rem' }}>
                      {docFileError}
                    </small>
                  )}
                </div>
                <button type="submit" className="primary-btn" disabled={isTripCompleted}>
                  Save to Vault
                </button>
              </form>
            </div>
          </fieldset>

          <div className="card-box card-3d">
            <h3>Saved Documents ({(activeTrip.documents || []).length})</h3>
            {(activeTrip.documents || []).length === 0 ? (
              <p className="muted">No documents saved yet.</p>
            ) : (
              (activeTrip.documents || []).map((doc) => (
                <div key={doc.id} className="doc-row">
                  <div>
                    <strong>{doc.title}</strong>
                    {doc.note && (
                      <p className="muted" style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>
                        {doc.note}
                      </p>
                    )}
                    {doc.file?.dataUrl && (
                      <div style={{ marginTop: '0.35rem' }}>
                        <a
                          href={doc.file.dataUrl}
                          download={doc.file.name || doc.title}
                          style={{ fontSize: '0.8rem', fontWeight: 700, color: '#c2410c' }}
                        >
                          Download {doc.file.name || 'Attachment'}
                        </a>
                      </div>
                    )}
                  </div>
                  <small className="muted">{doc.addedAt}</small>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: ANALYTICS & MEMORIES */}
      {activeTab === 'memories' && (
        <TripMemoriesAndAnalytics
          trip={activeTrip}
          onAddMemory={(mem) => {
            if (!guardTripEditable()) return;
            updateTrip(tripId, (trip) => ({
              ...trip,
              memories: [mem, ...(trip.memories || [])]
            }));
            notify('Memory saved');
          }}
        />
      )}

      {/* TAB 7: SQUAD CHAT & ROLES */}
      {activeTab === 'squad' && isGroup && (
        <fieldset disabled={isTripCompleted} style={{ border: 'none', padding: 0, margin: 0 }}>
          <GroupSquadHub
            trip={activeTrip}
            currentUser={profile.name}
            onUpdateTrip={(nextPartial) => {
              if (!guardTripEditable()) return;
              updateTrip(tripId, nextPartial);
            }}
            onNotify={notify}
          />
        </fieldset>
      )}

      {/* Floating AI Copilot */}
      <AiExpenseAssistant trip={activeTrip} />

      {/* Modals */}
      {upiSettlementTx && (
        <UpiSettlementModal
          tx={upiSettlementTx}
          tripTitle={activeTrip.title}
          defaultUpiHandle={profile.upiHandle}
          onMarkSettled={handleRecordUpiSettlement}
          onClose={() => setUpiSettlementTx(null)}
        />
      )}

      {showSmartSplit && (
        <SmartSplitModal
          members={memberNames}
          splitRules={activeTrip.splitRules || []}
          onSaveRule={(rule) => {
            if (!guardTripEditable()) return;
            updateTrip(tripId, (trip) => ({
              ...trip,
              splitRules: [...(trip.splitRules || []), rule]
            }));
            notify(`Saved preset "${rule.name}"`);
          }}
          onConfirmSplit={handleConfirmSmartSplit}
          onClose={() => setShowSmartSplit(false)}
        />
      )}

      {showProfileModal && (
        <ProfileModal
          profile={profile}
          tripCount={trips.length}
          totalSpend={overallSpend}
          onSave={handleSaveProfile}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {showWrappedModal && (
        <div className="wizard-backdrop">
          <div className="wizard-card card-3d">
            <h3>
              <CheckCircle2 size={20} color="#059669" style={{ display: 'inline', verticalAlign: '-3px' }} />{' '}
              Trip Wrapped — {activeTrip.title}
            </h3>
            <p className="subtitle">Snapshot of your journey so far.</p>
            <div className="summary-box" style={{ marginBottom: '1rem' }}>
              <p><strong>Status:</strong> {isTripCompleted ? 'Completed & Locked' : 'Active'}</p>
              <p><strong>Destination:</strong> {activeTrip.destination}</p>
              <p><strong>Total Spent:</strong> ₹{totalSpent.toLocaleString()}</p>
              <p><strong>Expenses Logged:</strong> {expenses.length}</p>
              <p><strong>Squad Members:</strong> {memberNames.join(', ')}</p>
            </div>
            <button type="button" className="primary-btn" onClick={() => setShowWrappedModal(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}