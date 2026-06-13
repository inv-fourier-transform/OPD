"""
Department API routes.
"""

from typing import List
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import APIRouter, Depends

from app.database import get_db
from app.models import Department, Patient
from app.schemas import DepartmentResponse

router = APIRouter(prefix="/api/departments", tags=["Departments"])


@router.get("/", response_model=List[DepartmentResponse])
async def list_departments(db: AsyncSession = Depends(get_db)):
    """
    Returns all 9 OPD departments with their current patient counts.
    """
    # Query departments with patient counts
    result = await db.execute(
        select(
            Department,
            func.count(Patient.id).label("patient_count")
        )
        .outerjoin(Patient, Department.dept_id == Patient.department_id)
        .group_by(Department.id)
        .order_by(Department.id)
    )

    departments = []
    for row in result.all():
        dept = row[0]
        count = row[1]
        dept_resp = DepartmentResponse(
            id=dept.id,
            dept_id=dept.dept_id,
            name=dept.name,
            wait_threshold=dept.wait_threshold,
            created_at=dept.created_at,
            patient_count=count,
        )
        departments.append(dept_resp)

    return departments


@router.get("/{dept_id}", response_model=DepartmentResponse)
async def get_department(dept_id: str, db: AsyncSession = Depends(get_db)):
    """
    Returns a single department by its dept_id.
    """
    result = await db.execute(
        select(
            Department,
            func.count(Patient.id).label("patient_count")
        )
        .outerjoin(Patient, Department.dept_id == Patient.department_id)
        .where(Department.dept_id == dept_id.upper())
        .group_by(Department.id)
    )

    row = result.first()
    if not row:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail=f"Department '{dept_id}' not found")

    dept = row[0]
    count = row[1]
    return DepartmentResponse(
        id=dept.id,
        dept_id=dept.dept_id,
        name=dept.name,
        wait_threshold=dept.wait_threshold,
        created_at=dept.created_at,
        patient_count=count,
    )
