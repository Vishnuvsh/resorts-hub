import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import type { UserProfile } from '../types/resort';

export function observeAccount(listener: (user: UserProfile | null) => void) {
  return onAuthStateChanged(auth, identity => listener(identity ? {
    uid: identity.uid, displayName: identity.displayName || 'Kerala Traveler',
    email: identity.email || '', photoURL: identity.photoURL || undefined, role: 'owner',
  } : null), () => listener(null));
}

export function signIn() { return signInWithPopup(auth, googleProvider); }
export function signOutAccount() { return signOut(auth); }
