"""
OPD-Sim Backend - FastAPI Application Entry Point
Phase 2: Simulation Engine
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, func

from app.database import init_db, async_session
from app.models import Department, Patient, Event
from app.routes.departments import router as dept_router
from app.routes.patients import router as patient_router
from app.routes.simulation import router as sim_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    On startup: initialize DB tables and seed data.
    """
    print("[OPD-Sim] Backend Starting...")

    # Initialize database tables
    await init_db()
    print("[OK] Database tables created.")

    # Seed data
    from app.seed import seed_all
    async with async_session() as session:
        result = await seed_all(session)
        print(f"[OK] Seed complete: {result}")

    print("[READY] OPD-Sim Backend Ready!")
    yield
    print("[SHUTDOWN] OPD-Sim Backend Shutting Down...")


# ─── FastAPI App ──────────────────────────────────────────────────
app = FastAPI(
    title="OPD-Sim API",
    description="Healthcare Outpatient Department Workflow Simulation",
    version="0.3.0",
    lifespan=lifespan,
)

# ─── CORS Middleware ──────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Register Routers ────────────────────────────────────────────
app.include_router(dept_router)
app.include_router(patient_router)
app.include_router(sim_router)


# ─── Root & Health Endpoints ─────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    """Root health check endpoint."""
    return {
        "service": "OPD-Sim API",
        "version": "0.3.0",
        "phase": "Phase 2 - Simulation Engine",
        "status": "healthy",
    }


@app.get("/api/status", tags=["Health"])
async def simulation_status():
    """
    Returns the overall simulation status.
    Used by the frontend for health checks and state recovery.
    """
    async with async_session() as session:
        total = await session.execute(select(func.count(Patient.id)))
        in_system = await session.execute(
            select(func.count(Patient.id)).where(Patient.current_state != "TERMINATED")
        )
        checked_out = await session.execute(
            select(func.count(Patient.id)).where(Patient.current_state == "TERMINATED")
        )
        dept_count = await session.execute(select(func.count(Department.id)))
        event_count = await session.execute(select(func.count(Event.id)))

        return {
            "status": "ready",
            "total_patients": total.scalar(),
            "patients_in_system": in_system.scalar(),
            "patients_checked_out": checked_out.scalar(),
            "departments_count": dept_count.scalar(),
            "total_events": event_count.scalar(),
        }
