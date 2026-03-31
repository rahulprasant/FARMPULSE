import { useEffect, useState } from "react";

type SyncMessage = {
  type: "REGISTER_SYNC";
};

const sendMessageToSW = async (message: SyncMessage) => {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const controller = navigator.serviceWorker.controller || registration.active;
    controller?.postMessage(message);
  } catch (error) {
    console.warn("Service worker is not ready", error);
  }
};

export function useServiceWorkerSync() {
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [lastSynced, setLastSynced] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleOnline = () => {
      setIsOnline(true);
      sendMessageToSW({ type: "REGISTER_SYNC" });
    };

    const handleOffline = () => setIsOnline(false);

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "MARKET_SYNC") {
        setLastSynced(event.data.lastSynced || new Date().toISOString());
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(() => {
        sendMessageToSW({ type: "REGISTER_SYNC" });
      });
      navigator.serviceWorker.addEventListener("message", handleMessage);
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", handleMessage);
      }
    };
  }, []);

  return {
    isOnline,
    lastSynced,
  };
}
