import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gauge, MapPinned, Sparkles, Timer } from "lucide-react";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

const features = [
  {
    icon: Sparkles,
    title: "AI service advisor",
    text: "Mileage, driving habit, and service history predict urgency, packages, and maintenance alerts.",
  },
  {
    icon: MapPinned,
    title: "Nearby Colombo centers",
    text: "GPS or Colombo City Center sorts Kollupitiya, Nugegoda, Rajagiriya, Dehiwala, and Malabe.",
  },
  {
    icon: Timer,
    title: "Live workshop tracker",
    text: "Follow booked, checked in, in bay, quality, ready, and done as the admin updates status.",
  },
  {
    icon: Gauge,
    title: "Slot-aware booking",
    text: "Hourly capacity stays visible, and a full slot is blocked before the booking is confirmed.",
  },
];

const steps = [
  { n: "01", title: "Add the car", text: "Save mileage, driving habit, and last service details in My Vehicles." },
  { n: "02", title: "Read the AI pulse", text: "Get urgency, recommended packages, and predictive alerts in one card." },
  { n: "03", title: "Book a live slot", text: "Pick a nearby center, confirm an open hour, and track the job to pickup." },
];

export default function Home() {
  const { user } = useAuth();
  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";
  const [centers, setCenters] = useState([]);
  const [packages, setPackages] = useState([]);

  useEffect(() => {
    Promise.all([api.get("/centers"), api.get("/packages")])
      .then(([centerRes, packageRes]) => {
        setCenters(centerRes.data);
        setPackages(packageRes.data);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-line bg-panel/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4 md:gap-4 md:px-8">
          <Logo compact />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link className="btn-primary whitespace-nowrap" to={dashboardPath}>
                Open dashboard
              </Link>
            ) : (
              <>
                <Link className="btn-ghost hidden whitespace-nowrap sm:inline-flex" to="/login">
                  Sign in
                </Link>
                <Link className="btn-primary whitespace-nowrap" to="/register">
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="home-grid">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-20">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-amber">Colombo workshop network</p>
              <h1 className="mt-4 max-w-xl font-display text-5xl leading-tight text-fg md:text-6xl">
                Book the right service before the warning light does.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-8 text-mist">
                AutoPulse AI combines a live garage, hybrid maintenance prediction, nearby center maps, and a
                six-step service tracker for customers and workshop admins.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link className="btn-primary" to={user ? dashboardPath : "/register"}>
                  {user ? "Continue to dashboard" : "Create account"}
                </Link>
                <Link className="btn-ghost" to="/login">
                  Sign in
                </Link>
              </div>
              <div className="mt-8 grid max-w-md grid-cols-2 gap-3">
                {[
                  [centers.length || "—", "Centers"],
                  [packages.length || "—", "Packages"],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-2xl border border-line bg-panel/80 px-4 py-3">
                    <p className="font-display text-3xl text-fg">{value}</p>
                    <p className="text-xs uppercase tracking-wide text-mist">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            <aside className="card p-6">
              <p className="text-xs uppercase tracking-[0.22em] text-amber">Service menu</p>
              <h2 className="mt-3 font-display text-3xl text-fg">Six workshop packages</h2>
              <p className="mt-2 text-sm text-mist">
                From a 40-minute oil change to a full 40,000 km major service.
              </p>
              <div className="mt-6 space-y-3">
                {(packages.length ? packages : Array.from({ length: 4 })).map((pkg, index) => (
                  <article key={pkg?.id || index} className="rounded-2xl border border-line bg-canvas px-4 py-3">
                    <p className="font-semibold text-fg">{pkg?.name || "Loading package"}</p>
                    <p className="mt-1 text-xs uppercase tracking-wide text-amber">{pkg?.category || "service"}</p>
                  </article>
                ))}
              </div>
            </aside>
          </div>
        </section>

        <section className="border-y border-line bg-panel">
          <div className="mx-auto max-w-6xl px-4 py-12 md:px-8">
            <p className="text-xs uppercase tracking-[0.22em] text-amber">Where to book</p>
            <h2 className="mt-2 font-display text-4xl text-fg">Five Colombo-area centers</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              {(centers.length ? centers : Array.from({ length: 5 })).map((center, index) => (
                <article key={center?.id || index} className="rounded-2xl border border-line bg-canvas p-4">
                  <p className="font-semibold text-fg">{center?.name || "Loading center"}</p>
                  <p className="mt-2 text-sm leading-6 text-mist">{center?.address || "Colombo workshop"}</p>
                  <p className="mt-3 text-sm text-amber">★ {center?.rating ?? "—"}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 md:px-8">
          <p className="text-xs uppercase tracking-[0.22em] text-amber">What you can try</p>
          <h2 className="mt-2 font-display text-4xl text-fg">A full service desk in one demo</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="card p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber/15 text-amber">
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-fg">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-mist">{feature.text}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="border-y border-line bg-panel">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 md:grid-cols-3 md:px-8">
            {steps.map((step) => (
              <article key={step.n} className="rounded-2xl border border-line bg-canvas p-6">
                <p className="font-display text-3xl text-amber">{step.n}</p>
                <h3 className="mt-3 font-display text-2xl text-fg">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-mist">{step.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-panel px-4 py-8 text-mist md:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Logo compact />
          <p className="text-sm">Sign in or create an account to book a service.</p>
        </div>
      </footer>
    </div>
  );
}
