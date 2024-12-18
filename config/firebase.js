// config/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyABcksn-JKmxGstAxpIBu-8hTVFqmgYITg",
  authDomain: "morcare-b2e15.firebaseapp.com",
  projectId: "morcare-b2e15",
  storageBucket: "morcare-b2e15.firebasestorage.app",
  messagingSenderId: "70385335733",
  appId: "1:70385335733:web:d68b813cf900aef5192dfc",
  measurementId: "G-42LHE47W25"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

export { app, db };