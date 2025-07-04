// config/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAAXUxXeajxsQH1aiwgTqC_mwiYVRIqO9Y",
  authDomain: "morcares-46ab4.firebaseapp.com",
  projectId: "morcares-46ab4",
  storageBucket: "morcares-46ab4.firebasestorage.app",
  messagingSenderId: "901151955178",
  appId: "1:901151955178:web:a579cf4b10fe62dab91f93"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

// Initialize Firebase Auth
const auth = getAuth(app);

export { app, db, auth };