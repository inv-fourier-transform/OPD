"""
OPD Simulation Engine - Phase 2
Drives 50 patients through the OPD workflow using an asyncio event loop.
Every tick (1 real second) = 1 simulated minute.
"""

import asyncio
import uuid
import random
import json
from datetime import datetime
from typing import Dict, List, Set, Optional, Callable
from enum import Enum

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import async_session
from app.models import Patient, Event, Department


class PatientState(str, Enum):
    REGISTRATION = "REGISTRATION"
    WAITING_CONSULT = "WAITING_CONSULT"
    IN_CONSULTATION = "IN_CONSULTATION"
    INVESTIGATION = "INVESTIGATION"
    CANTEEN_BREAK = "CANTEEN_BREAK"
    CHECKOUT = "CHECKOUT"
    TERMINATED = "TERMINATED"


# PRD Section 2.2 - Transition rules
TRANSITIONS = {
    PatientState.REGISTRATION: {
        "next": [(PatientState.WAITING_CONSULT, 1.0)],
        "duration": (2, 5),
    },
    PatientState.WAITING_CONSULT: {
        "next": [(PatientState.IN_CONSULTATION, 1.0)],
        "duration": None,  # Queue-based
    },
    PatientState.IN_CONSULTATION: {
        "next": [
            (PatientState.INVESTIGATION, 0.40),
            (PatientState.CHECKOUT, 0.60),
        ],
        "duration": (10, 20),
    },
    PatientState.INVESTIGATION: {
        "next": [
            (PatientState.CANTEEN_BREAK, 0.20),
            (PatientState.CHECKOUT, 0.80),
        ],
        "duration": (15, 30),
    },
    PatientState.CANTEEN_BREAK: {
        "next": [(PatientState.CHECKOUT, 1.0)],
        "duration": (10, 15),
    },
    PatientState.CHECKOUT: {
        "next": [(PatientState.TERMINATED, 1.0)],
        "duration": (1, 2),
    },
}


class SimulatedPatient:
    """In-memory representation of a patient during simulation."""
    __slots__ = (
        "patient_id", "department_id", "state",
        "ticks_remaining", "wait_start_tick", "queue_position",
    )

    def __init__(self, patient_id: str, department_id: str, state: str):
        self.patient_id = patient_id
        self.department_id = department_id
        self.state = PatientState(state) if state != "REGISTERED" else PatientState.REGISTRATION
        self.ticks_remaining: int = 0
        self.wait_start_tick: int = 0
        self.queue_position: int = 0


class OPDSimulator:
    """
    Core simulation engine. Manages the asyncio loop that drives
    patient state transitions and broadcasts events via WebSocket.
    """

    def __init__(self):
        self.patients: Dict[str, SimulatedPatient] = {}
        self.dept_queues: Dict[str, List[str]] = {}  # dept_id -> [patient_ids waiting]
        self.dept_consulting: Dict[str, Optional[str]] = {}  # dept_id -> patient_id or None
        self.tick: int = 0
        self.speed: float = 1.0  # 1x = 1 tick/sec
        self.running: bool = False
        self.paused: bool = False
        self._task: Optional[asyncio.Task] = None
        self._broadcast: Optional[Callable] = None
        self._initialized: bool = False

    def set_broadcast(self, fn: Callable):
        """Set the WebSocket broadcast callback."""
        self._broadcast = fn

    async def initialize(self):
        """Load patients and departments from DB into memory."""
        async with async_session() as session:
            # Reset all patients to REGISTRATION
            await session.execute(
                update(Patient).values(
                    current_state="REGISTRATION",
                    checkout_time=None,
                )
            )
            await session.commit()

            # Load patients
            result = await session.execute(select(Patient))
            db_patients = result.scalars().all()

            # Load departments
            dept_result = await session.execute(select(Department))
            departments = dept_result.scalars().all()

            # Initialize queues
            for dept in departments:
                self.dept_queues[dept.dept_id] = []
                self.dept_consulting[dept.dept_id] = None

            # Initialize patients
            for p in db_patients:
                sp = SimulatedPatient(p.patient_id, p.department_id, "REGISTERED")
                sp.ticks_remaining = random.randint(2, 5)  # Registration duration
                self.patients[p.patient_id] = sp

        self.tick = 0
        self._initialized = True
        print(f"[SIM] Initialized {len(self.patients)} patients across {len(self.dept_queues)} departments")

    async def start(self):
        """Start the simulation loop."""
        if not self._initialized:
            await self.initialize()

        self.running = True
        self.paused = False
        self._task = asyncio.create_task(self._loop())
        print("[SIM] Simulation started")

    async def pause(self):
        """Pause the simulation."""
        self.paused = True
        print("[SIM] Simulation paused")

    async def resume(self):
        """Resume a paused simulation."""
        self.paused = False
        print("[SIM] Simulation resumed")

    async def stop(self):
        """Stop the simulation."""
        self.running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        print("[SIM] Simulation stopped")

    async def reset(self):
        """Reset simulation to initial state."""
        await self.stop()
        self.patients.clear()
        self.dept_queues.clear()
        self.dept_consulting.clear()
        self.tick = 0
        self._initialized = False
        await self.initialize()

        # Broadcast full reset
        if self._broadcast:
            await self._broadcast({
                "type": "sim_reset",
                "tick": 0,
                "timestamp": datetime.utcnow().isoformat(),
            })
        print("[SIM] Simulation reset")

    def set_speed(self, multiplier: float):
        """Set simulation speed (1x, 2x, 5x, 10x)."""
        self.speed = max(0.25, min(multiplier, 10.0))
        print(f"[SIM] Speed set to {self.speed}x")

    def get_status(self) -> dict:
        """Get current simulation status."""
        if not self._initialized:
            return {"status": "not_initialized", "tick": 0}

        states = {}
        for p in self.patients.values():
            states[p.state.value] = states.get(p.state.value, 0) + 1

        terminated = states.get("TERMINATED", 0)
        total = len(self.patients)

        status = "completed" if terminated == total else (
            "paused" if self.paused else (
                "running" if self.running else "ready"
            )
        )

        return {
            "status": status,
            "tick": self.tick,
            "sim_time_mins": self.tick,
            "speed": self.speed,
            "total_patients": total,
            "patients_in_system": total - terminated,
            "patients_checked_out": terminated,
            "state_breakdown": states,
        }

    async def _loop(self):
        """Main simulation loop. Each iteration = 1 tick = 1 simulated minute."""
        try:
            while self.running:
                if self.paused:
                    await asyncio.sleep(0.1)
                    continue

                self.tick += 1
                events = await self._process_tick()

                # Broadcast tick summary
                if self._broadcast:
                    # Send individual events
                    for event in events:
                        await self._broadcast(event)

                    # Send periodic status update every 5 ticks (and on tick 1)
                    if self.tick % 5 == 0 or self.tick == 1:
                        await self._broadcast({
                            "type": "status_update",
                            **self.get_status(),
                            "departments": self._get_dept_snapshot(),
                        })

                # Check if simulation is complete
                all_terminated = all(
                    p.state == PatientState.TERMINATED
                    for p in self.patients.values()
                )
                if all_terminated:
                    self.running = False
                    if self._broadcast:
                        await self._broadcast({
                            "type": "sim_complete",
                            **self.get_status(),
                        })
                    print(f"[SIM] All patients terminated at tick {self.tick}")
                    break

                # Wait based on speed multiplier
                await asyncio.sleep(1.0 / self.speed)

        except asyncio.CancelledError:
            pass

    async def _process_tick(self) -> List[dict]:
        """Process one tick of simulation. Returns list of events generated."""
        events = []

        for patient in list(self.patients.values()):
            if patient.state == PatientState.TERMINATED:
                continue

            event = await self._process_patient(patient)
            if event:
                events.append(event)

        # Process waiting queues - advance queue positions
        for dept_id, queue in self.dept_queues.items():
            if queue and self.dept_consulting[dept_id] is None:
                # Move first in queue to consultation
                next_pid = queue.pop(0)
                if next_pid in self.patients:
                    p = self.patients[next_pid]
                    if p.state == PatientState.WAITING_CONSULT:
                        event = await self._transition_patient(
                            p, PatientState.IN_CONSULTATION
                        )
                        if event:
                            self.dept_consulting[dept_id] = next_pid
                            events.append(event)

        return events

    async def _process_patient(self, patient: SimulatedPatient) -> Optional[dict]:
        """Process a single patient for one tick."""
        if patient.state == PatientState.WAITING_CONSULT:
            # Queue-based: handled in queue processing
            return None

        if patient.ticks_remaining > 0:
            patient.ticks_remaining -= 1
            return None

        # Time's up - transition to next state
        rule = TRANSITIONS.get(patient.state)
        if not rule:
            return None

        # Pick next state based on probabilities
        choices = rule["next"]
        states = [c[0] for c in choices]
        weights = [c[1] for c in choices]
        next_state = random.choices(states, weights=weights, k=1)[0]

        return await self._transition_patient(patient, next_state)

    async def _transition_patient(
        self, patient: SimulatedPatient, new_state: PatientState
    ) -> Optional[dict]:
        """Transition a patient to a new state and generate an event."""
        old_state = patient.state
        patient.state = new_state

        # Set duration for new state
        rule = TRANSITIONS.get(new_state)
        if rule and rule["duration"]:
            patient.ticks_remaining = random.randint(*rule["duration"])
        else:
            patient.ticks_remaining = 0

        # Handle state-specific logic
        if new_state == PatientState.WAITING_CONSULT:
            self.dept_queues[patient.department_id].append(patient.patient_id)
            patient.wait_start_tick = self.tick
            patient.queue_position = len(self.dept_queues[patient.department_id])

        elif new_state == PatientState.IN_CONSULTATION:
            wait_time = self.tick - patient.wait_start_tick if patient.wait_start_tick else 0
            patient.queue_position = 0

        elif new_state == PatientState.TERMINATED:
            # Free up consultation slot
            if self.dept_consulting.get(patient.department_id) == patient.patient_id:
                self.dept_consulting[patient.department_id] = None

        elif old_state == PatientState.IN_CONSULTATION:
            # Leaving consultation - free the slot
            if self.dept_consulting.get(patient.department_id) == patient.patient_id:
                self.dept_consulting[patient.department_id] = None

        # Calculate wait time for meta
        wait_time = 0
        if old_state == PatientState.WAITING_CONSULT:
            wait_time = self.tick - patient.wait_start_tick

        # Build event
        event_data = {
            "type": "patient_event",
            "event_id": str(uuid.uuid4()),
            "timestamp": datetime.utcnow().isoformat(),
            "patient_id": patient.patient_id,
            "from_state": old_state.value,
            "to_state": new_state.value,
            "department_id": patient.department_id,
            "tick": self.tick,
            "meta": {
                "queue_position": patient.queue_position,
                "wait_time_mins": wait_time,
            },
        }

        # Persist event and update patient state in DB (fire and forget)
        asyncio.create_task(self._persist_event(event_data))

        return event_data

    async def _persist_event(self, event_data: dict):
        """Persist an event to the database."""
        try:
            async with async_session() as session:
                # Save event
                event = Event(
                    event_id=event_data["event_id"],
                    timestamp=datetime.fromisoformat(event_data["timestamp"]),
                    patient_id=event_data["patient_id"],
                    from_state=event_data["from_state"],
                    to_state=event_data["to_state"],
                    department_id=event_data["department_id"],
                    queue_position=event_data["meta"]["queue_position"],
                    wait_time_mins=event_data["meta"]["wait_time_mins"],
                )
                session.add(event)

                # Update patient current_state
                await session.execute(
                    update(Patient)
                    .where(Patient.patient_id == event_data["patient_id"])
                    .values(
                        current_state=event_data["to_state"],
                        checkout_time=(
                            datetime.utcnow()
                            if event_data["to_state"] == "TERMINATED"
                            else None
                        ),
                    )
                )
                await session.commit()
        except Exception as e:
            print(f"[SIM] DB persist error: {e}")

    def _get_dept_snapshot(self) -> list:
        """Get current department queue counts."""
        snapshot = []
        for dept_id in self.dept_queues:
            waiting = len(self.dept_queues[dept_id])
            consulting = 1 if self.dept_consulting.get(dept_id) else 0
            # Count all patients in this dept by state
            dept_patients = {s.value: 0 for s in PatientState}
            for p in self.patients.values():
                if p.department_id == dept_id:
                    dept_patients[p.state.value] += 1

            total_active = sum(v for k, v in dept_patients.items() if k != "TERMINATED")
            snapshot.append({
                "dept_id": dept_id,
                "waiting": waiting,
                "consulting": consulting,
                "total_active": total_active,
                "by_state": dept_patients,
            })
        return snapshot


# Singleton simulator instance
simulator = OPDSimulator()
