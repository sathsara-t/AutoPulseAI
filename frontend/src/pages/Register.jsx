import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import PasswordInput from "../components/PasswordInput";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../utils/booking";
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
  const [phoneError, setPhoneError] = useState("");
  const [loading, setLoading] = useState(false);

  const onPhoneChange = (event) => {
    const raw = event.target.value;
    const enteredDigits = raw.replace(/\D/g, "");
    const digits = enteredDigits.slice(0, 10);
    if (raw !== enteredDigits) {
      setPhoneError("Phone number must contain only numbers.");
    } else {
      setPhoneError("");
    }
    setForm((current) => ({ ...current, phone: digits }));
  };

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
    const phone = form.phone.trim();
    if (phone.length !== 10 || phoneError) {
      setPhoneError("Phone number must be exactly 10 digits.");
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
      setError(apiErrorMessage(err, "Unable to create account"));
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
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
            aria-invalid={Boolean(phoneError)}
            aria-describedby={phoneError ? "phone-error" : undefined}
            placeholder="10-digit phone number"
            value={form.phone}
            onChange={onPhoneChange}
            required
          />
          {phoneError && (
            <p id="phone-error" className="mt-1 text-sm text-rose-600">
              {phoneError}
            </p>
          )}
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
