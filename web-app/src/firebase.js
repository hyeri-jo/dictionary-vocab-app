import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBit0SswfckOhCkcADCO6wOIViXEoqQozw",
  authDomain: "my-voca-dc44c.firebaseapp.com",
  projectId: "my-voca-dc44c",
  storageBucket: "my-voca-dc44c.firebasestorage.app",
  messagingSenderId: "1088731263175",
  appId: "1:1088731263175:web:1ec759f7a5f0e0e95bcee2",
  measurementId: "G-5HE2Z0YJWY",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
