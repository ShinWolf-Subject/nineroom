// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getAuth,
    connectAuthEmulator 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
    getDatabase,
    connectDatabaseEmulator 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDUJd0cyp20L6ptAr8LvkTWsk2Uc8_Xqzw",
    authDomain: "nineroom-b6ca0.firebaseapp.com",
    projectId: "nineroom-b6ca0",
    storageBucket: "nineroom-b6ca0.firebasestorage.app",
    messagingSenderId: "896202980624",
    appId: "1:896202980624:web:297b5e910a4d6028f33995",
    measurementId: "G-M66LQGKYDQ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

// For development: Connect to emulators if running locally
if (window.location.hostname === "localhost") {
    connectAuthEmulator(auth, "http://localhost:9099");
    connectDatabaseEmulator(database, "localhost", 9000);
    console.log("Connected to Firebase Emulators");
}

export { app, auth, database };
