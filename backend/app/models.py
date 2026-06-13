"""
SQLAlchemy ORM models for the OPD-Sim database.
Tables: departments, patients, events
"""

import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, DateTime, Text, ForeignKey, JSON, Float
)
from sqlalchemy.orm import relationship
from app.database import Base


def generate_uuid() -> str:
    """Generate a UUID v4 string."""
    return str(uuid.uuid4())


class Department(Base):
    """
    Represents one of the 9 OPD departments.
    Each has a unique dept_id and a configurable bottleneck threshold.
    """
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    dept_id = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    wait_threshold = Column(Integer, nullable=False, comment="Max patients before bottleneck alert")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    patients = relationship("Patient", back_populates="department")
    events = relationship("Event", back_populates="department")

    def __repr__(self):
        return f"<Department(dept_id='{self.dept_id}', name='{self.name}')>"


class Patient(Base):
    """
    Represents a synthetic patient in the OPD simulation.
    Stores demographic metadata and current simulation state.
    """
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(String(10), unique=True, nullable=False, index=True)
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(10), nullable=False)
    phone = Column(String(15), nullable=True)
    blood_group = Column(String(5), nullable=True)
    current_state = Column(
        String(30),
        nullable=False,
        default="REGISTERED",
        comment="Current state in the OPD workflow"
    )
    department_id = Column(String(20), ForeignKey("departments.dept_id"), nullable=True)
    arrival_time = Column(DateTime, default=datetime.utcnow)
    checkout_time = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    department = relationship("Department", back_populates="patients")
    events = relationship("Event", back_populates="patient")

    def __repr__(self):
        return f"<Patient(patient_id='{self.patient_id}', name='{self.first_name} {self.last_name}')>"


class Event(Base):
    """
    Represents a single state transition event in the simulation.
    Every patient movement generates one event, broadcast via WebSocket.
    """
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    event_id = Column(String(36), unique=True, nullable=False, default=generate_uuid, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    patient_id = Column(String(10), ForeignKey("patients.patient_id"), nullable=False)
    from_state = Column(String(30), nullable=True)
    to_state = Column(String(30), nullable=False)
    department_id = Column(String(20), ForeignKey("departments.dept_id"), nullable=False)
    queue_position = Column(Integer, nullable=True)
    wait_time_mins = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    patient = relationship("Patient", back_populates="events")
    department = relationship("Department", back_populates="events")

    def __repr__(self):
        return f"<Event(event_id='{self.event_id}', patient='{self.patient_id}', {self.from_state}->{self.to_state})>"
