import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import PasswordInput from "../components/PasswordInput";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { missingFieldMessage } from "../utils/forms";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const missing = missingFieldMessage([
      { label: "full name", value: form.name },
      { label: "email", value: form.email },
      { label: "password", value: form.password },
      { label: "confirm password", value: form.confirmPassword },
    ]);
    if (missing) {
      setError(missing);
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        password: form.password,
      });
      navigate("/dashboard");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Unable to create account");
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
        <h1 className="mt-6 font-display text-4xl text-fg">Create account</h1>
        <p className="mt-2 text-sm text-mist">Register to save vehicles, book services, and track workshop progress.</p>
        <label className="mt-4 block text-sm">
          Full name
          <input
            className="input mt-1"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            minLength={2}
          />
        </label>
        <label className="mt-4 block text-sm">
          Email
          <input
            className="input mt-1"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
        </label>
        <label className="mt-4 block text-sm">
          Phone
          <input
            className="input mt-1"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </label>
        <label className="mt-4 block text-sm">
          Password
          <PasswordInput
            className="mt-1"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            minLength={6}
          />
        </label>
        <label className="mt-4 block text-sm">
          Confirm password
          <PasswordInput
            className="mt-1"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
            minLength={6}
          />
        </label>
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <button className="btn-primary mt-6 w-full" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
        <p className="mt-4 text-sm text-mist">
          Already registered? <Link className="text-amber" to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
