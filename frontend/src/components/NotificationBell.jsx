import { Bell, CalendarClock, Sparkles, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNotifications } from "../context/NotificationContext";

const TYPE_META = {
  reminder: { icon: CalendarClock, label: "Reminder" },
  predictive_alert: { icon: Sparkles, label: "AI alert" },
  status_update: { icon: Wrench, label: "Service update" },
};

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

export default function NotificationBell() {
  const { items, unread, markRead, markAllRead, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const toggle = () => {
    setOpen((value) => {
      const next = !value;
      if (next) refresh().catch(() => undefined);
      return next;
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button className="btn-ghost relative px-3" onClick={toggle} aria-label="Notifications">
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-amber px-1.5 text-[10px] font-bold text-carbon">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-3 w-[22.5rem] overflow-hidden rounded-2xl border border-line bg-panel shadow-glow">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-fg">Notifications</p>
              <p className="text-xs text-mist">{unread ? `${unread} unread` : "You are up to date"}</p>
            </div>
            {unread > 0 && (
              <button className="text-xs font-semibold text-amber" type="button" onClick={markAllRead}>
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[24rem] overflow-auto">
            {items.length === 0 && <p className="px-4 py-6 text-sm text-mist">No notifications yet.</p>}
            {items.map((item) => {
              const meta = TYPE_META[item.type] || TYPE_META.status_update;
              const Icon = meta.icon;
              return (
                <article
                  key={item.id}
                  className={`flex gap-3 border-b border-line px-4 py-3 last:border-b-0 ${
                    item.is_read ? "bg-panel" : "bg-amber/10"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      item.is_read ? "bg-track text-mist" : "bg-amber/20 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className={`text-sm ${item.is_read ? "font-medium text-fg" : "font-semibold text-fg"}`}>
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-mist">{formatWhen(item.created_at)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-mist">{item.message}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] uppercase tracking-wide text-mist">{meta.label}</span>
                      {item.is_read ? (
                        <span className="text-[11px] font-medium uppercase tracking-wide text-mist">Read</span>
                      ) : (
                        <button
                          className="text-xs font-semibold text-amber"
                          type="button"
                          onClick={() => markRead(item.id)}
                        >
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
