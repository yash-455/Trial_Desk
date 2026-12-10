# Steps to Start the Server

## 1. Start the Backend (FastAPI)

```bash
cd backend
../.venv/bin/python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend URL: `http://localhost:8000`

## 2. Start the Frontend (Vite + React)

Open a new terminal tab/window:

```bash
cd Frontend
npm run dev
```

Frontend URL: `http://localhost:5173/`
