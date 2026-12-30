import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { analyticsReady } from "./firebase";
import App from "./App";

void analyticsReady.catch((error: unknown) => {
  console.error("Firebase Analytics initialization failed.", error);
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
