/**
 * LiveEventFeed Component - Phase 2
 * Scrolling feed of real-time patient movement events from WebSocket.
 */
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ArrowRight, Clock } from 'lucide-react';
import { useOPD, DEPT_CONFIG } from '../context/OPDContext';

// Friendly state labels
const STATE_LABELS = {
  REGISTRATION: 'Registration',
  WAITING_CONSULT: 'Waiting',
  IN_CONSULTATION: 'In Consult',
  INVESTIGATION: 'Investigation',
  CANTEEN_BREAK: 'Canteen',
  CHECKOUT: 'Checkout',
  TERMINATED: 'Discharged',
};

const STATE_COLORS = {
  REGISTRATION: '#6366f1',
  WAITING_CONSULT: '#f59e0b',
  IN_CONSULTATION: '#10b981',
  INVESTIGATION: '#06b6d4',
  CANTEEN_BREAK: '#f97316',
  CHECKOUT: '#8b5cf6',
  TERMINATED: '#64748b',
};

function LiveEventFeed() {
  const { liveEvents, simStatus } = useOPD();
  const isIdle = simStatus === 'not_initialized' || simStatus === 'ready';

  return (
    <div className="glass-card p-5 flex flex-col" style={{ maxHeight: '480px' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
            <Activity className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Live Event Feed</h3>
            <p className="text-[11px] text-slate-500">Real-time patient movements</p>
          </div>
        </div>
        {liveEvents.length > 0 && (
          <span className="text-xs text-slate-500 tabular-nums">
            {liveEvents.length} events
          </span>
        )}
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
        {isIdle && liveEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-3">
              <Activity className="w-6 h-6 text-slate-600" />
            </div>
            <p className="text-sm text-slate-500 font-medium">No events yet</p>
            <p className="text-xs text-slate-600 mt-1">Start the simulation to see live movements</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {liveEvents.map((event, i) => (
              <EventRow key={event.event_id} event={event} isNew={i === 0} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function EventRow({ event, isNew }) {
  const deptConfig = DEPT_CONFIG[event.department_id] || {};
  const fromLabel = STATE_LABELS[event.from_state] || event.from_state;
  const toLabel = STATE_LABELS[event.to_state] || event.to_state;
  const toColor = STATE_COLORS[event.to_state] || '#6366f1';

  const time = new Date(event.timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <motion.div
      initial={{ opacity: 0, x: -20, height: 0 }}
      animate={{ opacity: 1, x: 0, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg border transition-colors ${
        isNew
          ? 'bg-indigo-500/10 border-indigo-500/20'
          : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'
      }`}
    >
      {/* Patient ID */}
      <span className="text-xs font-mono font-bold text-white w-12 shrink-0">
        {event.patient_id}
      </span>

      {/* State Transition */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        <span className="text-[11px] text-slate-400 truncate">{fromLabel}</span>
        <ArrowRight className="w-3 h-3 text-slate-600 shrink-0" />
        <span
          className="text-[11px] font-semibold truncate"
          style={{ color: toColor }}
        >
          {toLabel}
        </span>
      </div>

      {/* Department */}
      <span
        className="text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
        style={{
          background: `${deptConfig.color || '#6366f1'}15`,
          color: deptConfig.color || '#6366f1',
        }}
      >
        {event.department_id}
      </span>

      {/* Time */}
      <span className="text-[10px] text-slate-600 font-mono tabular-nums shrink-0">
        {time}
      </span>
    </motion.div>
  );
}

export default LiveEventFeed;
