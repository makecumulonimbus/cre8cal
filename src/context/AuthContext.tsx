'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/lib/firebase';
import {
  createDefaultProfile,
  getUserProfile,
  saveUserProfile,
} from '@/lib/storage';
import { UserProfile } from '@/types/health';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isFirebaseReady: boolean;
  loginWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string, rememberMe?: boolean) => Promise<void>;
  loginWithGoogle: (rememberMe?: boolean) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateUserProfile: (updated: UserProfile) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function requireAuth() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('ยังไม่ได้ตั้งค่า Firebase กรุณาใส่ค่า NEXT_PUBLIC_FIREBASE_* ในไฟล์ .env.local');
  }
  return auth;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const pendingDisplayNameRef = useRef<string | null>(null);

  const loadOrCreateProfile = useCallback(
    async (
      uid: string,
      email: string,
      displayName: string,
      photoURL?: string,
      forceDisplayName?: string
    ) => {
      let existing = await getUserProfile(uid);
      const preferredName = forceDisplayName || pendingDisplayNameRef.current || displayName;

      if (!existing) {
        existing = createDefaultProfile(uid, email, preferredName);
        if (photoURL) existing.photoURL = photoURL;
        await saveUserProfile(existing);
      } else if (forceDisplayName && existing.displayName !== forceDisplayName) {
        existing = { ...existing, displayName: forceDisplayName };
        await saveUserProfile(existing);
      }
      setUser(existing);
      return existing;
    },
    []
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    // Complete any pending Google redirect sign-in on mobile/PWA
    getRedirectResult(auth).catch(() => {
      // handled by onAuthStateChanged or surfaced on explicit login
    });

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          await loadOrCreateProfile(
            fbUser.uid,
            fbUser.email || '',
            fbUser.displayName || fbUser.email?.split('@')[0] || 'ผู้ใช้งาน',
            fbUser.photoURL || undefined
          );
        } catch (err) {
          console.error('Failed to load Firestore profile:', err);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [loadOrCreateProfile]);

  const applyPersistence = async (rememberMe: boolean) => {
    const fbAuth = requireAuth();
    await setPersistence(
      fbAuth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  };

  const loginWithEmail = async (email: string, password: string, rememberMe = true) => {
    const fbAuth = requireAuth();
    await applyPersistence(rememberMe);
    const cred = await signInWithEmailAndPassword(fbAuth, email, password);
    await loadOrCreateProfile(
      cred.user.uid,
      cred.user.email || email,
      cred.user.displayName || email.split('@')[0]
    );
  };

  const registerWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    rememberMe = true
  ) => {
    const fbAuth = requireAuth();
    const cleanName = displayName.trim() || email.split('@')[0] || 'ผู้ใช้งาน';
    pendingDisplayNameRef.current = cleanName;
    try {
      await applyPersistence(rememberMe);
      const cred = await createUserWithEmailAndPassword(fbAuth, email, password);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      await loadOrCreateProfile(cred.user.uid, email, cleanName, undefined, cleanName);
    } finally {
      pendingDisplayNameRef.current = null;
    }
  };

  const loginWithGoogle = async (rememberMe = true) => {
    const fbAuth = requireAuth();
    await applyPersistence(rememberMe);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const cred = await signInWithPopup(fbAuth, provider);
      await loadOrCreateProfile(
        cred.user.uid,
        cred.user.email || '',
        cred.user.displayName || 'ผู้ใช้งาน',
        cred.user.photoURL || undefined
      );
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(fbAuth, provider);
        return;
      }
      throw err;
    }
  };

  const resetPassword = async (email: string) => {
    const fbAuth = requireAuth();
    await sendPasswordResetEmail(fbAuth, email.trim());
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  const refreshProfile = async () => {
    if (!user) return;
    const latest = await getUserProfile(user.uid);
    if (latest) setUser(latest);
  };

  const updateUserProfile = async (updated: UserProfile) => {
    await saveUserProfile(updated);
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseReady: isFirebaseConfigured,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshProfile,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
