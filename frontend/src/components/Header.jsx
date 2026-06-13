/**
 * Header Component
 * Displays the OPD-Sim branding, live clock, and high-level stats.
 */
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Users, UserCheck, AlertTriangle, RefreshCw } from 'lucide-react';
import { useOPD } from '../context/OPDContext';

function Header() {
  const { patientCounts, departments, status, loading, refreshData, lastUpdated, connectionState, simStatus } = useOPD();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Count bottlenecks (departments where patient_count > wait_threshold)
  const bottleneckCount = departments.filter(
    (d) => d.patient_count > d.wait_threshold
  ).length;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshData();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <header className="relative border-b border-white/5">
      {/* Gradient Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500" />

      <div className="max-w-[1600px] mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left: Branding */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Activity className="w-5 h-5 text-white" />
              </div>
              {/* Live Pulse */}
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full pulse-live border-2 border-slate-900" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                <span className="gradient-text">OPD-Sim</span>
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                Healthcare Digital Twin • Phase 2
              </p>
            </div>
          </div>

          {/* Center: Live Clock */}
          <div className="hidden md:flex flex-col items-center">
            <span className="text-2xl font-bold tabular-nums tracking-wider text-white">
              {formatTime(currentTime)}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {formatDate(currentTime)}
            </span>
          </div>

          {/* Right: Stats Cards */}
          <div className="flex items-center gap-3">
            <StatChip
              icon={<Users className="w-4 h-4" />}
              label="Total"
              value={patientCounts.total}
              color="indigo"
            />
            <StatChip
              icon={<Activity className="w-4 h-4" />}
              label="Active"
              value={patientCounts.in_system}
              color="emerald"
            />
            <StatChip
              icon={<UserCheck className="w-4 h-4" />}
              label="Done"
              value={patientCounts.checked_out}
              color="slate"
            />
            {bottleneckCount > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <StatChip
                  icon={<AlertTriangle className="w-4 h-4" />}
                  label="Alerts"
                  value={bottleneckCount}
                  color="red"
                  alert
                />
              </motion.div>
            )}

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/5 hover:border-indigo-500/30"
              title="Refresh data"
            >
              <RefreshCw
                className={`w-4 h-4 text-slate-400 ${isRefreshing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

function StatChip({ icon, label, value, color, alert = false }) {
  const colorMap = {
    indigo: 'from-indigo-500/20 to-indigo-500/5 text-indigo-300 border-indigo-500/20',
    emerald: 'from-emerald-500/20 to-emerald-500/5 text-emerald-300 border-emerald-500/20',
    slate: 'from-slate-500/20 to-slate-500/5 text-slate-300 border-slate-500/20',
    red: 'from-red-500/20 to-red-500/5 text-red-300 border-red-500/20',
  };

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r border ${colorMap[color]} ${
        alert ? 'bottleneck-alert' : ''
      }`}
    >
      {icon}
      <div className="flex flex-col leading-none">
        <span className="text-[10px] uppercase tracking-wider opacity-70 font-medium">
          {label}
        </span>
        <span className="text-lg font-bold tabular-nums">{value}</span>
      </div>
    </div>
  );
}

export default Header;
