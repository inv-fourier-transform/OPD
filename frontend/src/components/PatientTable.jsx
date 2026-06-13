/**
 * PatientTable Component
 * Displays the list of all 50 patients with their status and department.
 */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, User, Filter } from 'lucide-react';
import { useOPD, DEPT_CONFIG } from '../context/OPDContext';

const STATE_COLORS = {
  REGISTERED: { bg: 'bg-indigo-500/15', text: 'text-indigo-400', dot: 'bg-indigo-400' },
  REGISTRATION: { bg: 'bg-indigo-500/15', text: 'text-indigo-400', dot: 'bg-indigo-400' },
  WAITING_CONSULT: { bg: 'bg-amber-500/15', text: 'text-amber-400', dot: 'bg-amber-400' },
  IN_CONSULTATION: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', dot: 'bg-emerald-400' },
  INVESTIGATION: { bg: 'bg-purple-500/15', text: 'text-purple-400', dot: 'bg-purple-400' },
  CANTEEN_BREAK: { bg: 'bg-cyan-500/15', text: 'text-cyan-400', dot: 'bg-cyan-400' },
  CHECKOUT: { bg: 'bg-slate-500/15', text: 'text-slate-400', dot: 'bg-slate-400' },
  TERMINATED: { bg: 'bg-slate-700/15', text: 'text-slate-500', dot: 'bg-slate-500' },
};

function PatientTable() {
  const { patients, loading, trackedPatientId, setTrackedPatientId } = useOPD();
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');

  const filteredPatients = patients.filter((p) => {
    const matchesSearch =
      searchQuery === '' ||
      p.patient_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesState = stateFilter === 'ALL' || p.current_state === stateFilter;

    return matchesSearch && matchesState;
  });

  const uniqueStates = [...new Set(patients.map((p) => p.current_state))];

  if (loading) {
    return (
      <div className="glass-card p-5 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton h-12 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-500" />
            Patient Registry
          </h2>
          <span className="text-xs text-slate-400 font-mono">
            {filteredPatients.length} of {patients.length}
          </span>
        </div>

        {/* Search & Filter Row */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="pl-8 pr-8 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white appearance-none cursor-pointer focus:outline-none focus:border-indigo-500/50 transition-all"
            >
              <option value="ALL">All States</option>
              {uniqueStates.map((state) => (
                <option key={state} value={state}>
                  {state.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Patient List */}
      <div className="max-h-[500px] overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {filteredPatients.map((patient, index) => {
            const stateStyle = STATE_COLORS[patient.current_state] || STATE_COLORS.REGISTERED;
            const deptConfig = DEPT_CONFIG[patient.department_id] || {};

            const isTracked = trackedPatientId === patient.patient_id;

            return (
              <motion.div
                key={patient.patient_id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2, delay: index * 0.02 }}
                onClick={() => setTrackedPatientId(isTracked ? null : patient.patient_id)}
                className={`flex items-center gap-4 px-5 py-3 border-b border-white/5 hover:bg-white/10 transition-colors cursor-pointer ${
                  isTracked ? 'bg-indigo-500/10 border-l-2 border-l-indigo-500' : ''
                }`}
              >
                {/* Avatar */}
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500/30 to-purple-500/30 flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-indigo-300" />
                </div>

                {/* Patient Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white text-sm truncate">
                      {patient.first_name} {patient.last_name}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono flex-shrink-0">
                      {patient.patient_id}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-slate-400">
                      {patient.age}y • {patient.gender}
                    </span>
                    {patient.department_id && (
                      <>
                        <span className="text-slate-600">•</span>
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: deptConfig.color || '#94a3b8' }}
                        >
                          {deptConfig.label || patient.department_id}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* State Badge */}
                <div className={`status-badge ${stateStyle.bg} ${stateStyle.text}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${stateStyle.dot}`} />
                  {patient.current_state.replace(/_/g, ' ')}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredPatients.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No patients match your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default PatientTable;
