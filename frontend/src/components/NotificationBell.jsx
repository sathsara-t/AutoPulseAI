import { Bell } from "lucide-react";
import { useState } from "react";
import { useNotifications } from "../context/NotificationContext";

export default function NotificationBell() {
  const { items, unread, markRead, markAllRead, refresh } = useNotifications();
  const [open, setOpen] = useState(false);

  const toggle = () => {
    setOpen((value) => {
      const next = !value;
      if (next) refresh().catch(() => undefined);
      return next;
    });
  };

  return (
    <div className="relative">
      <button className="btn-ghost relative px-3" onClick={toggle} aria-label="Notifications">
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-amber px-1.5 text-[10px] font-bold text-carbon">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 rounded-2xl border border-line bg-white p-3 shadow-glow">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Notifications</p>
            <button className="text-xs text-amber" onClick={markAllRead}>
              Mark all read
            </button>
          </div>
          <div className="max-h-80 space-y-2 overflow-auto">
            {items.length === 0 && <p className="text-sm text-mist">No notifications yet.</p>}
            {items.map((item) => (
              <button
                key={item.id}
                className={`w-full rounded-xl border px-3 py-2 text-left ${
                  item.is_read ? "border-line text-mist" : "border-amber/40 bg-amber/10"
                }`}
                onClick={() => markRead(item.id)}
              >
                <p className="text-sm font-medium text-carbon">{item.title}</p>
                <p className="text-xs text-mist">{item.message}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
