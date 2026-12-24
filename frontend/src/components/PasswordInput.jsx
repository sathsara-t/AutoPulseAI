import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function PasswordInput({ className = "", ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <input className="input pr-11" type={visible ? "text" : "password"} {...props} />
      <button
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-mist hover:bg-track hover:text-fg"
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
