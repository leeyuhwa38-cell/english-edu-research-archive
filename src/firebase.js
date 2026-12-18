import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBv61FsPL6QHkPUr8XJETVqG2lx-S3KF9Y",
  authDomain: "cindy-ai-7cc87.firebaseapp.com",
  projectId: "cindy-ai-7cc87",
  storageBucket: "cindy-ai-7cc87.firebasestorage.app",
  messagingSenderId: "456562442556",
  appId: "1:456562442556:web:d33ed21cf5cf4c988b9e39",
  measurementId: "G-L85F7CXPR3"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

// 관리자 구글 이메일
export const ADMIN_EMAIL = 'leeyuhwa38@gmail.com';
