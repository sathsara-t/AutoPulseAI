export default function NotificationBody({ item, compact = false }) {
  if (item.details) {
    const dateValue = item.details.time ? `${item.details.date} · ${item.details.time}` : item.details.date;
    const rows = [
      ["Customer", item.details.customer],
      ["Vehicle", item.details.vehicle],
      ["Plate No", item.details.plate],
      ["Service", item.details.service],
      ["Date", dateValue],
    ];

    return (
      <dl className={`${compact ? "mt-1.5" : "mt-2"} space-y-1`}>
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[4.75rem_1fr] gap-2 text-xs leading-5">
            <dt className="text-mist">{label}</dt>
            <dd className="font-medium text-fg">{value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return <p className={`${compact ? "mt-1" : "mt-1"} line-clamp-2 text-xs leading-5 text-mist`}>{item.message}</p>;
}
