import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import PasswordInput from "../components/PasswordInput";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { missingFieldMessage } from "../utils/forms";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const missing = missingFieldMessage([
      { label: "email", value: email },
      { label: "password", value: password },
    ]);
    if (missing) {
      setError(missing);
      return;
    }
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <form className="card w-full max-w-md p-8" onSubmit={onSubmit} noValidate>
        <Logo compact />
        <p className="mt-6 text-xs uppercase tracking-[0.25em] text-amber">Welcome back</p>
        <h1 className="mt-2 font-display text-4xl text-fg">Sign in</h1>
        <p className="mt-2 text-sm text-mist">Enter the email and password for your AutoPulse account.</p>
        <label className="mt-6 block text-sm">Email</label>
        <input
          className="input mt-1"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <label className="mt-4 block text-sm">Password</label>
        <PasswordInput
          className="mt-1"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <button className="btn-primary mt-6 w-full" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <p className="mt-4 text-sm text-mist">
          New here? <Link className="text-amber" to="/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
