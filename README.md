# OPD-Sim: Healthcare Outpatient Department Workflow Simulation

OPD-Sim is a real-time, agent-driven "Digital Twin" simulation of a hospital Outpatient Department. Built with a Python FastAPI backend and a React/Tailwind frontend, it visualizes the live flow of 50 synthetic patients across 9 departments to help administrators identify bottlenecks, manage queues, and track individual patient journeys.

## Project Structure
- `backend/`: FastAPI application handling the asynchronous simulation engine, database, and WebSocket broadcasts.
- `frontend/`: React + Vite dashboard displaying live metrics, an interactive department grid, and a real-time event feed.

## Quick Start (Docker)
Ensure you have Docker and Docker Compose installed.
1. Clone the repository.
2. Run `docker-compose up --build`
3. Access the dashboard at `http://localhost`

## Manual Local Setup

**Backend:**
```bash
cd backend
python -m venv venv
# On Windows: .\venv\Scripts\activate
# On Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
*(Access via `http://localhost:5173`)*

---

## 📑 Completion Reports (Important for Testers)
The project was built in structured, consecutive phases. **Testers and contributors are strongly advised to look into the individual phase reports located in the root directory.** These reports detail the architectural decisions, features implemented, and the specific success criteria required to validate each layer of the application.

Please review the following documents:
- 📄 `Phase_1_Completion_Report.md`: Core Foundation & Database Schema
- 📄 `Phase_2_Completion_Report.md`: Simulation Engine & WebSockets
- 📄 `Phase_3_Completion_Report.md`: Dashboard & UI Visualization
- 📄 `Phase_4_Completion_Report.md`: Intelligence (Bottleneck Alerts) & Tracking
- 📄 `Final_Validation_and_Deployment_Report.md`: Containerization & E2E Validation Tests
