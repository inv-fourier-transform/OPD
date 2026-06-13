/**
 * DepartmentCard Component
 * Displays a single OPD department with patient count, 
 * congestion bar, and bottleneck alert state.
 */
import { motion } from 'framer-motion';
import {
  Stethoscope, Syringe, Baby, Ear, Eye,
  SmilePlus, Bone, Sparkles, Activity
} from 'lucide-react';
import { useOPD, DEPT_CONFIG } from '../context/OPDContext';

// Icon mapping
const ICON_MAP = {
  Stethoscope, Syringe, Baby, Ear, Eye,
  SmilePlus, Bone, Sparkles, Activity,
};

function DepartmentCard({ department, index }) {
  const { patients, trackedPatientId } = useOPD();
  const config = DEPT_CONFIG[department.dept_id] || {};
  const IconComponent = ICON_MAP[config.icon] || Activity;
  const accentColor = config.color || '#6366f1';

  const congestionPercent = Math.min(
    (department.patient_count / department.wait_threshold) * 100,
    100
  );
  const isBottleneck = department.patient_count > department.wait_threshold;
  const isWarning = congestionPercent >= 70 && !isBottleneck;

  const hasTrackedPatient = trackedPatientId && patients.some(
    p => p.patient_id === trackedPatientId && p.department_id === department.dept_id
  );

  // Determine congestion bar color
  const getBarColor = () => {
    if (isBottleneck) return '#dc2626';
    if (isWarning) return '#f59e0b';
    return accentColor;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4, ease: 'easeOut' }}
      className={`glass-card p-5 relative overflow-hidden group transition-all duration-300 ${
        isBottleneck ? 'bottleneck-alert' : ''
      } ${
        hasTrackedPatient ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-slate-900 shadow-[0_0_20px_rgba(99,102,241,0.5)] scale-[1.02] z-10' : ''
      }`}
    >
      {/* Accent Gradient Overlay */}
      <div
        className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
        style={{ background: `linear-gradient(90deg, ${accentColor}, ${accentColor}80)` }}
      />

      {/* Background Glow on Hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${accentColor}10, transparent 70%)`,
        }}
      />

      <div className="relative z-10">
        {/* Header Row */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
              style={{ background: `${accentColor}20` }}
            >
              <IconComponent
                className="w-5 h-5"
                style={{ color: accentColor }}
              />
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm leading-tight">
                {department.name}
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                {department.dept_id}
              </span>
            </div>
          </div>

          {/* Bottleneck Alert Badge */}
          {isBottleneck && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-wider border border-red-500/30"
            >
              Alert
            </motion.span>
          )}
        </div>

        {/* Patient Count */}
        <div className="flex items-end justify-between mb-3">
          <div>
            <span className="text-3xl font-bold text-white tabular-nums">
              {department.patient_count}
            </span>
            <span className="text-sm text-slate-400 ml-1">
              / {department.wait_threshold}
            </span>
          </div>
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-md"
            style={{
              background: `${getBarColor()}20`,
              color: getBarColor(),
            }}
          >
            {Math.round(congestionPercent)}%
          </span>
        </div>

        {/* Congestion Progress Bar */}
        <div className="congestion-bar">
          <motion.div
            className="congestion-fill"
            initial={{ width: 0 }}
            animate={{ width: `${congestionPercent}%` }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: index * 0.05 + 0.3 }}
            style={{ backgroundColor: getBarColor() }}
          />
        </div>

        {/* Footer Label */}
        <p className="mt-2 text-[11px] text-slate-500">
          {isBottleneck
            ? '⚠ Exceeds capacity threshold'
            : isWarning
            ? '⚡ Approaching threshold'
            : '✓ Normal operations'}
        </p>
      </div>
    </motion.div>
  );
}

export default DepartmentCard;
