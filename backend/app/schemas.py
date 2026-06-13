"""
Pydantic schemas for API request/response validation.
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


# ─── Department Schemas ───────────────────────────────────────────
class DepartmentBase(BaseModel):
    dept_id: str
    name: str
    wait_threshold: int


class DepartmentResponse(DepartmentBase):
    id: int
    created_at: datetime
    patient_count: int = 0

    model_config = {"from_attributes": True}


# ─── Patient Schemas ─────────────────────────────────────────────
class PatientBase(BaseModel):
    patient_id: str
    first_name: str
    last_name: str
    age: int
    gender: str
    phone: Optional[str] = None
    blood_group: Optional[str] = None


class PatientResponse(PatientBase):
    id: int
    current_state: str
    department_id: Optional[str] = None
    arrival_time: datetime
    checkout_time: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class PatientSummary(BaseModel):
    """Lightweight patient info for lists."""
    patient_id: str
    first_name: str
    last_name: str
    age: int
    gender: str
    current_state: str
    department_id: Optional[str] = None


# ─── Event Schemas ───────────────────────────────────────────────
class EventResponse(BaseModel):
    id: int
    event_id: str
    timestamp: datetime
    patient_id: str
    from_state: Optional[str] = None
    to_state: str
    department_id: str
    queue_position: Optional[int] = None
    wait_time_mins: Optional[float] = None

    model_config = {"from_attributes": True}


# ─── Dashboard / Status Schemas ─────────────────────────────────
class SimulationStatus(BaseModel):
    """Overall simulation health check."""
    status: str  # "ready" | "running" | "stalled" | "completed"
    total_patients: int
    patients_in_system: int
    patients_checked_out: int
    departments_count: int
    total_events: int
