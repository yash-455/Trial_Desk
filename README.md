# TrialDesk

TrialDesk is a full-stack legal case management platform designed for law firms and legal teams to manage clients, cases, hearings, documents, and AI-assisted legal workflows in one modern dashboard.

It combines a React frontend with a FastAPI backend and MongoDB data layer to provide a practical, scalable system for legal operations and workflow tracking.

## Features

- Client management with profile and case history
- Case tracking for legal matters, statuses, and updates
- Hearing scheduling and management
- Document handling for case files and uploads
- Dashboard analytics and recent activity views
- Admin panel for user management and AI configuration
- AI-powered assistant for case-related queries and document-driven support
- JWT-based authentication and protected routes
- Responsive full-stack web app for internal legal workflows

## Tech Stack

### Frontend
- React
- Vite
- Material UI
- React Router
- Axios
- Recharts

### Backend
- Python
- FastAPI
- MongoDB via Motor and PyMongo
- JWT authentication
- Gemini AI integration
- Pydantic models

## Project Structure

```text
Trial-Desk/
├── backend/
│   ├── Controller/
│   ├── DB/
│   ├── Models/
│   ├── Routers/
│   ├── Utils/
│   ├── uploads/
│   ├── main.py
│   ├── requirements.txt
│   ├── .env.example
│   └── ...
├── Frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── ...
├── .gitignore
├── LICENSE
├── README.md
└── ...
```

## Prerequisites

Before running the project, make sure you have:

- Git
- Node.js 18+
- Python 3.10+
- MongoDB Atlas account or local MongoDB instance
- Google Gemini API key

## Quick Start

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd Trial-Desk
```

### 2. Set up the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Update the backend `.env` file with your values:

```env
MONGO_URL=mongodb+srv://<username>:<password>@<cluster-url>/?appName=<app-name>
GEMINI_API_KEY=your_google_gemini_api_key_here
```

You can also use these alternate variable names if your project configuration requires them:

```env
GOOGLE_API_KEY=your_google_gemini_api_key_here
# or
GOOGLE_GENERATIVE_AI_API_KEY=your_google_gemini_api_key_here
```

Start the backend:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:

```text
http://localhost:8000
```

### 3. Set up the frontend

```bash
cd ../Frontend
npm install
cp .env.example .env
```

The frontend default environment file is:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

The UI will be available at:

```text
http://localhost:5173
```

## Environment Notes

- Keep your `.env` files local and never commit real credentials to GitHub.
- MongoDB is required for the app to function correctly.
- Gemini credentials are required for AI features such as chat and document-based queries.
- Authentication is JWT-based, so the API must be running before using the frontend.

## Default Admin

The backend automatically creates a default admin account on startup if one does not already exist.

```text
Email: admin123@gmail.com
Password: Admin@123
```

> Change this after deployment for production use.

## Available Scripts

### Frontend

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

### Backend

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Deployment Notes

This project is structured for local development and can be deployed with a Node frontend and Python backend deployed separately or through a single hosting setup depending on your infrastructure.

Typical deployment requirements:

- MongoDB Atlas or managed MongoDB service
- Backend hosting for FastAPI
- Frontend hosting for the React app
- Secure environment variables for secrets

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## Contributing

Contributions are welcome. Please fork the repository, create a feature branch, and open a pull request with a clear summary of your changes.

## Contact

For questions, feature requests, or collaboration opportunities, please open an issue in the repository or contact the project maintainer.