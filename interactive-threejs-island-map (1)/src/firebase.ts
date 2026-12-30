import { getAnalytics, isSupported } from "firebase/analytics"
import { initializeApp } from "firebase/app"

const firebaseConfig = {
  apiKey: "AIzaSyCWUOYFuV1yiTUlGmyOsCSSxy0gXauxnc4",
  authDomain: "studio-8424919442-73806.firebaseapp.com",
  projectId: "studio-8424919442-73806",
  storageBucket: "studio-8424919442-73806.firebasestorage.app",
  messagingSenderId: "344537223789",
  appId: "1:344537223789:web:8d4541b87a150d5096a564",
  measurementId: "G-R913NEHQRD",
}

export const firebaseApp = initializeApp(firebaseConfig)
export const analyticsReady = isSupported().then(supported =>
  supported ? getAnalytics(firebaseApp) : null,
)
