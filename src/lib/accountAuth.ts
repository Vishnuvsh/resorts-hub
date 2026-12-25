import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import type { UserProfile } from '../types/resort';

export function observeAccount(listener: (user: UserProfile | null) => void) {
  return onAuthStateChanged(auth, identity => listener(identity ? {
    uid: identity.uid, displayName: identity.displayName || 'Kerala Traveler',
    email: identity.email || '', photoURL: identity.photoURL || undefined, role: 'owner',
  } : null), () => listener(null));
}

export function signIn() { return signInWithPopup(auth, googleProvider); }
export function emailAccount(email: string, password: string, register: boolean) {
  return register ? createUserWithEmailAndPassword(auth, email, password) : signInWithEmailAndPassword(auth, email, password);
}
export function signOutAccount() { return signOut(auth); }
