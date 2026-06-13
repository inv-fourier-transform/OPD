import { OPDProvider } from './context/OPDContext';
import Header from './components/Header';
import DepartmentGrid from './components/DepartmentGrid';
import PatientTable from './components/PatientTable';
import LiveEventFeed from './components/LiveEventFeed';
import SimControls from './components/SimControls';
import StatusBar from './components/StatusBar';
import ErrorOverlay from './components/ErrorOverlay';

function App() {
  return (
    <OPDProvider>
      <div className="min-h-screen bg-grid pb-28">
        <ErrorOverlay />
        <Header />
        <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-6">
          <DepartmentGrid />
          {/* Two-column layout: Patient Table + Live Feed */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <PatientTable />
            </div>
            <div className="lg:col-span-1">
              <LiveEventFeed />
            </div>
          </div>
        </main>
        <SimControls />
        <StatusBar />
      </div>
    </OPDProvider>
  );
}

export default App;
