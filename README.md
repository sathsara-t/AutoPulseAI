# AutoPulse AI — Smart Car Service Booking System

Hybrid ML + LLM car-service booking demo with live workshop status, nearby-center maps, and predictive maintenance alerts.

## Accounts

- Create a customer account from **Create account**, then sign in with that email and password.
- Admin: `admin@autopulse.lk` / `admin123`

On first backend start, `backend/app/seed.py` loads sample vehicles, six service packages, five Colombo-area centers, and sample bookings. Customer accounts created in the app are stored in MongoDB database `autopulse`. If an older `backend/autocare.db` SQLite file is present and MongoDB is empty, those rows are imported once.

## 3-step setup

1. Start MongoDB on `127.0.0.1:27017`, then install backend dependencies and start the API:

```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

2. Install frontend dependencies and start Vite:

```bash
cd frontend
npm install
npm run dev
```

3. Start MongoDB Community Server so it is listening on `127.0.0.1:27017`, then open [http://localhost:5173](http://localhost:5173) for the AutoPulse homepage. The `autopulse` database and collections are created automatically. Copy `backend/.env.example` to `backend/.env` if you want Gemini or Ollama; the default `AI_PROVIDER=fallback` keeps the live demo working offline. `start.bat` also tries to start MongoDB for you.

The first API start trains the scikit-learn model if `ai_engine/artifacts/model.joblib` is missing. On Vercel the project folder is read-only, so training writes to a temporary directory when needed.

## What to try

1. Create an account or sign in, then open the dashboard live tracker.
2. Run AI Advisor on the Aqua (high urgency, brake/hybrid alerts) and the Civic (low/routine).
3. Book a service from the map, using GPS or **Use Colombo City Center**.
4. Sign in as Admin with `admin@autopulse.lk` / `admin123` and change a booking status; the customer dashboard updates over WebSocket without a refresh.

## Hosting

1. Create a free MongoDB Atlas cluster and copy the `mongodb+srv://...` connection string.
2. Deploy the backend from this repo. On Vercel, use the repo root so `api/index.py` and `ai_engine/` are included. Set `MONGO_URL`, `MONGO_DB=autopulse`, `SECRET_KEY`, `AI_PROVIDER=fallback`, and `CORS_ORIGINS` to the frontend URL. In Atlas, allow network access from `0.0.0.0/0`.
3. Deploy the frontend as a second Vercel project. Set **Root Directory** to `frontend`. `frontend/.env.production` already points `VITE_API_URL` at `https://autopulse-api.vercel.app`. You can also set that same value in the frontend project's Environment Variables.
4. Open the frontend URL from the frontend Vercel project, not the backend URL. The backend URL is the API. Sign in after the frontend deploy finishes. The first backend start seeds the Atlas `autopulse` database.
