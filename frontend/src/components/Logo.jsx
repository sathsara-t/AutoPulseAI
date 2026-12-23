import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

export default function Logo({ to = "/", light = false, compact = false, stacked = false }) {
  const { isDark } = useTheme();
  const onDark = light || isDark;
  const title = onDark ? "text-white" : "text-fg";
  const subtitle = onDark ? "text-slate-400" : "text-mist";

  return (
    <Link to={to} className={stacked ? "flex flex-col items-start gap-3" : "inline-flex items-center gap-3"}>
      <img
        src={onDark ? "/logo-dark.png" : "/logo-light.png"}
        alt=""
        className={compact ? "h-8 w-auto" : stacked ? "h-10 w-auto" : "h-9 w-auto"}
      />
      <span>
        <span className={`block whitespace-nowrap font-display leading-none ${compact ? "text-lg sm:text-xl" : "text-2xl"} ${title}`}>
          AutoPulse <span className="text-amber">AI</span>
        </span>
        {!compact && <span className={`mt-1 block text-xs ${subtitle}`}>Smart car service booking</span>}
      </span>
    </Link>
  );
}
