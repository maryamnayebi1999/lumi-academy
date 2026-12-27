import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, getDocs } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export async function loginWithGoogle() {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    return res.user;
  } catch (err) {
    console.error('Google Auth Error:', err);
    throw err;
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (err) {
    console.error('Logout Error:', err);
  }
}

export async function syncUserDataToCloud(user: User, dataKey: string, payload: any) {
  if (!user) return;
  try {
    const ref = doc(db, 'users', user.uid, 'userData', dataKey);
    await setDoc(ref, { payload, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.error('Cloud Sync Error:', err);
  }
}

export async function loadUserDataFromCloud(user: User, dataKey: string) {
  if (!user) return null;
  try {
    const ref = doc(db, 'users', user.uid, 'userData', dataKey);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data().payload;
    }
  } catch (err) {
    console.error('Cloud Load Error:', err);
  }
  return null;
}
