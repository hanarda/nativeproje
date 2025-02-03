// config/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyA_lNBu_FzdzL60xae88Mhg4HxViEo04es",
  authDomain: "morcares-c6a44.firebaseapp.com",
  projectId: "morcares-c6a44",
  storageBucket: "morcares-c6a44.firebasestorage.app",
  messagingSenderId: "916461541811",
  appId: "1:916461541811:web:5e1f9129c25d8c015393c6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

export { app, db };