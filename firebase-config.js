
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// Substitua pelos dados reais do seu aplicativo Web.
const firebaseConfig = {
  apiKey: "AIzaSyCPsIZay53PjtHvkutbuIWa72SW0ubC-Ho",
  authDomain: "central-vendas-ia.firebaseapp.com",
  projectId: "central-vendas-ia",
  storageBucket: "central-vendas-ia.firebasestorage.app",
  messagingSenderId: "231455935679",
  appId: "1:231455935679:web:3c69e772cb974ea7c30a0a"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
