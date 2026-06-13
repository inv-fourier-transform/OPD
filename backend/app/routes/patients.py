"""
Patient API routes.
"""

from typing import List, Optional
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import APIRouter, Depends, Query

from app.database import get_db
from app.models import Patient, Event
from app.schemas import PatientResponse, PatientSummary, EventResponse

router = APIRouter(prefix="/api/patients", tags=["Patients"])


@router.get("/", response_model=List[PatientSummary])
async def list_patients(
    department_id: Optional[str] = Query(None, description="Filter by department"),
    state: Optional[str] = Query(None, description="Filter by current state"),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns all patients with optional filters.
    """
    query = select(Patient).order_by(Patient.patient_id)

    if department_id:
        query = query.where(Patient.department_id == department_id.upper())
    if state:
        query = query.where(Patient.current_state == state.upper())

    result = await db.execute(query)
    patients = result.scalars().all()

    return [
        PatientSummary(
            patient_id=p.patient_id,
            first_name=p.first_name,
            last_name=p.last_name,
            age=p.age,
            gender=p.gender,
            current_state=p.current_state,
            department_id=p.department_id,
        )
        for p in patients
    ]


@router.get("/count")
async def patient_counts(db: AsyncSession = Depends(get_db)):
    """
    Returns patient count statistics.
    """
    total = await db.execute(select(func.count(Patient.id)))
    in_system = await db.execute(
        select(func.count(Patient.id)).where(Patient.current_state != "TERMINATED")
    )
    checked_out = await db.execute(
        select(func.count(Patient.id)).where(Patient.current_state == "TERMINATED")
    )

    return {
        "total": total.scalar(),
        "in_system": in_system.scalar(),
        "checked_out": checked_out.scalar(),
    }


@router.get("/{patient_id}", response_model=PatientResponse)
async def get_patient(patient_id: str, db: AsyncSession = Depends(get_db)):
    """
    Returns full details for a single patient.
    """
    result = await db.execute(
        select(Patient).where(Patient.patient_id == patient_id.upper())
    )
    patient = result.scalar_one_or_none()

    if not patient:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail=f"Patient '{patient_id}' not found")

    return patient


@router.get("/{patient_id}/events", response_model=List[EventResponse])
async def get_patient_events(patient_id: str, db: AsyncSession = Depends(get_db)):
    """
    Returns all events for a specific patient (their journey log).
    """
    result = await db.execute(
        select(Event)
        .where(Event.patient_id == patient_id.upper())
        .order_by(Event.timestamp.desc())
    )
    events = result.scalars().all()
    return events
