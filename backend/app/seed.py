"""
Data seeding script for Phase 1.
Seeds 9 departments and 50 synthetic patients into the database.
"""

import random
from datetime import datetime, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import Department, Patient

# ─── Department Seed Data (from PRD §2.1) ─────────────────────────
DEPARTMENTS = [
    {"dept_id": "GEN_MED",   "name": "General Medicine",            "wait_threshold": 10},
    {"dept_id": "GEN_SURG",  "name": "General Surgery",             "wait_threshold": 8},
    {"dept_id": "OB_GYN",    "name": "Obstetrics & Gynaecology",    "wait_threshold": 6},
    {"dept_id": "PEDS",      "name": "Pediatrics",                  "wait_threshold": 8},
    {"dept_id": "ENT",       "name": "Ear, Nose, Throat",           "wait_threshold": 6},
    {"dept_id": "OPHTHAL",   "name": "Ophthalmology",               "wait_threshold": 5},
    {"dept_id": "DENTAL",    "name": "Dental",                      "wait_threshold": 4},
    {"dept_id": "ORTHO",     "name": "Orthopaedics",                "wait_threshold": 7},
    {"dept_id": "DERMA",     "name": "Dermatology",                 "wait_threshold": 6},
]

# ─── Realistic Indian Patient Name Pools ──────────────────────────
MALE_FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh",
    "Ayaan", "Krishna", "Ishaan", "Shaurya", "Atharv", "Advik", "Pranav",
    "Advaith", "Dhruv", "Kabir", "Ritvik", "Aarush", "Kian", "Darsh",
    "Rudra", "Viraj", "Mohit", "Rahul", "Nikhil", "Rohan", "Kunal",
]

FEMALE_FIRST_NAMES = [
    "Aanya", "Diya", "Saanvi", "Anaya", "Myra", "Aadhya", "Ira",
    "Sara", "Navya", "Anika", "Kiara", "Prisha", "Riya", "Anvi",
    "Pari", "Kavya", "Meera", "Tara", "Nisha", "Pooja", "Sneha",
    "Divya", "Anjali", "Neha", "Sanya", "Zara", "Palak", "Ishita",
]

LAST_NAMES = [
    "Sharma", "Patel", "Singh", "Kumar", "Reddy", "Gupta", "Mehta",
    "Joshi", "Deshmukh", "Iyer", "Nair", "Bose", "Chatterjee", "Pillai",
    "Malhotra", "Kapoor", "Verma", "Tiwari", "Rao", "Mishra", "Banerjee",
    "Saxena", "Agarwal", "Das", "Thakur", "Pandey", "Yadav", "Shetty",
    "Kulkarni", "Patil",
]

BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]


def _generate_phone() -> str:
    """Generate a realistic Indian mobile number."""
    prefixes = ["98", "97", "96", "95", "94", "93", "91", "90", "88", "87", "86", "85"]
    return f"+91{random.choice(prefixes)}{random.randint(10000000, 99999999)}"


def _generate_patient_data(index: int) -> dict:
    """Generate a single synthetic patient profile."""
    gender = random.choice(["Male", "Female"])

    if gender == "Male":
        first_name = random.choice(MALE_FIRST_NAMES)
    else:
        first_name = random.choice(FEMALE_FIRST_NAMES)

    last_name = random.choice(LAST_NAMES)

    # Age distribution: weighted towards working adults
    age_ranges = [
        (1, 12, 0.10),    # Children
        (13, 25, 0.15),   # Youth
        (26, 45, 0.35),   # Working Adults
        (46, 65, 0.25),   # Middle-Aged
        (66, 90, 0.15),   # Elderly
    ]
    range_choice = random.choices(age_ranges, weights=[r[2] for r in age_ranges])[0]
    age = random.randint(range_choice[0], range_choice[1])

    # Assign a random department
    dept = random.choice(DEPARTMENTS)

    # Stagger arrival times within the last hour
    arrival_offset = timedelta(minutes=random.randint(0, 60))
    arrival_time = datetime.utcnow() - arrival_offset

    return {
        "patient_id": f"P-{str(index).zfill(3)}",
        "first_name": first_name,
        "last_name": last_name,
        "age": age,
        "gender": gender,
        "phone": _generate_phone(),
        "blood_group": random.choice(BLOOD_GROUPS),
        "current_state": "REGISTERED",
        "department_id": dept["dept_id"],
        "arrival_time": arrival_time,
    }


async def seed_departments(session: AsyncSession) -> int:
    """
    Seed the 9 OPD departments.
    Returns the number of departments created.
    """
    # Check if departments already exist
    result = await session.execute(select(func.count(Department.id)))
    existing_count = result.scalar()

    if existing_count >= 9:
        print(f"[OK] Departments already seeded ({existing_count} found). Skipping.")
        return existing_count

    for dept_data in DEPARTMENTS:
        dept = Department(**dept_data)
        session.add(dept)

    await session.commit()
    print(f"[OK] Seeded {len(DEPARTMENTS)} departments successfully.")
    return len(DEPARTMENTS)


async def seed_patients(session: AsyncSession, count: int = 50) -> int:
    """
    Seed synthetic patient profiles.
    Returns the number of patients created.
    """
    # Check if patients already exist
    result = await session.execute(select(func.count(Patient.id)))
    existing_count = result.scalar()

    if existing_count >= count:
        print(f"[OK] Patients already seeded ({existing_count} found). Skipping.")
        return existing_count

    patients_created = 0
    for i in range(1, count + 1):
        patient_data = _generate_patient_data(i)
        patient = Patient(**patient_data)
        session.add(patient)
        patients_created += 1

    await session.commit()
    print(f"[OK] Seeded {patients_created} patients successfully.")
    return patients_created


async def seed_all(session: AsyncSession) -> dict:
    """
    Run all seed operations.
    Returns a summary dict of what was seeded.
    """
    dept_count = await seed_departments(session)
    patient_count = await seed_patients(session)

    return {
        "departments_seeded": dept_count,
        "patients_seeded": patient_count,
    }
