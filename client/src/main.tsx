import "leaflet/dist/leaflet.css";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Service worker temporarily disabled due to build issues
// if (typeof window !== "undefined" && "serviceWorker" in navigator) {
// 	window.addEventListener("load", () => {
// 		navigator.serviceWorker
// 			.register("/service-worker.js")
// 			.then((registration) => {
// 				registration.update();
// 			})
// 			.catch((error) => {
// 				console.warn("Service worker registration failed", error);
// 			});
// 	});
// }

createRoot(document.getElementById("root")!).render(<App />);
