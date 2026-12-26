import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDOOJxO7A7mns2Lz1-s0lsXj6_WGXGMEa0",
  authDomain: "financerto-101c5.firebaseapp.com",
  projectId: "financerto-101c5",
  storageBucket: "financerto-101c5.firebasestorage.app",
  messagingSenderId: "6191294333",
  appId: "1:6191294333:web:2444278594d36ea4a08e14"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);