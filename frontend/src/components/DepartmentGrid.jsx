/**
 * DepartmentGrid Component - Phase 2
 * Renders the 3x3 grid of department cards.
 * Merges REST department data with real-time WebSocket snapshots.
 */
import { useMemo } from 'react';
import { useOPD } from '../context/OPDContext';
import DepartmentCard from './DepartmentCard';

function DepartmentGrid() {
  const { departments, loading, deptSnapshot, simStatus } = useOPD();

  // Merge REST departments with live snapshot data
  const mergedDepts = useMemo(() => {
    if (!deptSnapshot || deptSnapshot.length === 0) return departments;

    const snapshotMap = {};
    deptSnapshot.forEach((snap) => {
      snapshotMap[snap.dept_id] = snap;
    });

    return departments.map((dept) => {
      const snap = snapshotMap[dept.dept_id];
      if (!snap) return dept;

      return {
        ...dept,
        patient_count: snap.total_active,
        waiting: snap.waiting,
        consulting: snap.consulting,
        by_state: snap.by_state,
      };
    });
  }, [departments, deptSnapshot]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="skeleton h-44 rounded-2xl" />
        ))}
      </div>
    );
  }

  const totalActive = mergedDepts.reduce((a, d) => a + (d.patient_count || 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500" />
          Department Overview
          {(simStatus === 'running') && (
            <span className="ml-2 text-xs font-normal text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          )}
        </h2>
        <span className="text-xs text-slate-400 font-medium">
          {mergedDepts.length} departments • {totalActive} active patients
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mergedDepts.map((dept, index) => (
          <DepartmentCard
            key={dept.dept_id}
            department={dept}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}

export default DepartmentGrid;
