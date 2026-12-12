/* Lo que la web usa de Firebase. Se empaqueta en vendor/firebase.js con: npm run firebase */
import { initializeApp } from "firebase/app";
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider,
  signInWithPopup, signInWithEmailAndPassword, sendPasswordResetEmail, signOut,
  updatePassword, reauthenticateWithPopup, reauthenticateWithCredential, connectAuthEmulator,
  signInWithCredential
} from "firebase/auth";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  connectFirestoreEmulator, collection, doc, setDoc, deleteDoc, getDoc, getDocFromCache, onSnapshot, writeBatch,
  waitForPendingWrites, terminate, clearIndexedDbPersistence
} from "firebase/firestore";

window.FB = {
  initializeApp,
  getAuth, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider,
  signInWithPopup, signInWithEmailAndPassword, sendPasswordResetEmail, signOut,
  updatePassword, reauthenticateWithPopup, reauthenticateWithCredential, connectAuthEmulator,
  signInWithCredential, /* solo lo usan las pruebas, para entrar como una cuenta de Google inventada */
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  connectFirestoreEmulator, collection, doc, setDoc, deleteDoc, getDoc, getDocFromCache, onSnapshot, writeBatch,
  waitForPendingWrites, terminate, clearIndexedDbPersistence
};
