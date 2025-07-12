import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAIk01EcDHrjrrU3Uh-oIgYmmB0JKM5kBc",
    authDomain: "hacker0x1-7efbc.firebaseapp.com",
    projectId: "hacker0x1-7efbc",
    storageBucket: "hacker0x1-7efbc.firebasestorage.app",
    messagingSenderId: "627313185782",
    appId: "1:627313185782:web:0d1bcc44842f15981d6dd7",
    measurementId: "G-MJE86HFXRZ"
  // Add other config values as needed
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app); 