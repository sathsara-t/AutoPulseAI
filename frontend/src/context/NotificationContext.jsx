import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api, { websocketUrl } from "../api/client";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, token } = useAuth();
  const [items, setItems] = useState([]);
  const [toast, setToast] = useState(null);
  const [liveStatus, setLiveStatus] = useState(null);
  const [liveBooking, setLiveBooking] = useState(null);

  const unread = items.filter((item) => !item.is_read).length;

  const refresh = async () => {
    if (!token) {
      setItems([]);
      return;
    }
    const { data } = await api.get("/notifications");
    setItems(data);
  };

  useEffect(() => {
    refresh().catch(() => setItems([]));
  }, [token]);

  useEffect(() => {
    if (!user || !token) return undefined;
    let socket;
    let closed = false;
    let retryTimer;

    const connect = () => {
      socket = new WebSocket(websocketUrl(user.id, token));
      socket.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        if (payload.notification) {
          setItems((current) => [payload.notification, ...current.filter((item) => item.id !== payload.notification.id)]);
          setToast(payload.notification);
        }
        if (payload.event === "status_update") {
          setLiveStatus({ bookingId: payload.booking_id, status: payload.status, at: Date.now() });
        }
        if (payload.event === "booking_created") {
          setLiveBooking({ bookingId: payload.booking_id, at: Date.now() });
        }
      };
      socket.onclose = () => {
        if (!closed) {
          retryTimer = setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(retryTimer);
      socket?.close();
    };
  }, [user, token]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setItems((current) => current.map((item) => (item.id === id ? { ...item, is_read: true } : item)));
  };

  const markAllRead = async () => {
    const { data } = await api.post("/notifications/read-all");
    setItems(data);
  };

  const value = useMemo(
    () => ({ items, unread, toast, liveStatus, liveBooking, refresh, markRead, markAllRead, setToast }),
    [items, unread, toast, liveStatus, liveBooking]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  return useContext(NotificationContext);
}
