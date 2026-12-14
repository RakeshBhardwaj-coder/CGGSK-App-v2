import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

/* =========================================================
   FIREBASE CONFIG
   ========================================================= */

const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const validEnvApiKey =
    typeof envApiKey === "string" && envApiKey.trim().startsWith("AIza")
        ? envApiKey.trim()
        : null;

const firebaseConfig = {

    apiKey:
        validEnvApiKey || "AIzaSyC7wuMU8_SQfk3CK3A-GhUo3tlsqcGjbgU",

    authDomain:
        "cggraminsadhnakendra.firebaseapp.com",

    projectId:
        "cggraminsadhnakendra",

    storageBucket:
        "cggraminsadhnakendra.firebasestorage.app",

    messagingSenderId:
        "1077712453430",

    appId:
        "1:1077712453430:web:3f0834c741111d87107d97",

    measurementId:
        "G-B14NQGHEQG"

};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// EXPORT 'db' HERE (This fixes the error)
export const db = getFirestore(app);
// Initialize Firebase
export const auth = getAuth(app);


