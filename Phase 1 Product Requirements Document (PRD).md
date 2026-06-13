# Product Requirements Document (PRD)
# OPD-Sim: Healthcare Outpatient Department Workflow Simulation
# Project Phase: Phase 1 (MVP)
# Target: 1-Day Build using Google AntiGravity

---

## 1. Overview & Vision

### 1.1 Problem Statement
Hospital administrators often operate in the dark regarding real-time patient flow. Bottlenecks at registration or labs can cascade into multi-hour delays, yet there is rarely a "live map" of these movements. Existing tools are either too static (Excel) or too complex (Simul8), leaving a gap for a lightweight, real-time visualization tool that can be deployed instantly.

### 1.2 Solution
A **real-time, agent-driven simulation** that acts as a "Digital Twin" of an OPD. It leverages Google AntiGravity's agentic capabilities to orchestrate a Python backend and a React frontend. The system simulates 50 patients, providing a live dashboard that visualizes queues, identifies bottlenecks, and logs individual journeys.

### 1.3 Scope
- **Scale:** Exactly 50 synthetic patients.
- **Departments:** 9 general OPD departments (Gen Med, Gen Surg, Ob/Gyn, Peds, ENT, Ophthal, Dental, Ortho, Derma).
- **Core Workflow:** Registration → Waiting → Consultation → Investigation → Canteen → Checkout.
- **Technical Goal:** 1-day MVP build.
- **Exclusions:** No manual patient entry; no staff scheduling; no insurance processing; no real-world data integration in Phase 1.

---

## 2. Technical Rules & Simulation Logic

### 2.1 Departmental Data (The World Map)
The simulation strictly manages these 9 departments. Each has a unique ID and a capacity threshold for bottleneck alerts.

| Dept ID | Department Name | Wait Threshold (Bottleneck) |
| :--- | :--- | :--- |
| `GEN_MED` | General Medicine | 10 Patients |
| `GEN_SURG` | General Surgery | 8 Patients |
| `OB_GYN` | Obstetrics & Gynaecology | 6 Patients |
| `PEDS` | Pediatrics | 8 Patients |
| `ENT` | Ear, Nose, Throat | 6 Patients |
| `OPHTHAL` | Ophthalmology | 5 Patients |
| `DENTAL` | Dental | 4 Patients |
| `ORTHO` | Orthopaedics | 7 Patients |
| `DERMA` | Dermatology | 6 Patients |

### 2.2 Patient State Machine & Transition Logic
Patients are driven by a stochastic state machine. Every second (real-time) equals one minute (simulated time).

| Current State | Next Possible States | Transition Probability | Duration (Ticks) |
| :--- | :--- | :--- | :--- |
| `REGISTRATION` | `WAITING_CONSULT` | 100% | 2 - 5 |
| `WAITING_CONSULT`| `IN_CONSULTATION` | Based on Queue Position | Variable |
| `IN_CONSULTATION`| `INVESTIGATION`, `CHECKOUT` | 40% Investigate / 60% Checkout | 10 - 20 |
| `INVESTIGATION` | `CANTEEN_BREAK`, `CHECKOUT` | 20% Canteen / 80% Checkout | 15 - 30 |
| `CANTEEN_BREAK` | `CHECKOUT` | 100% | 10 - 15 |
| `CHECKOUT` | `TERMINATED` | 100% | 1 - 2 |

### 2.3 Event Data Schema (JSON)
Every movement generates an event object sent via WebSockets:
```json
{
  "event_id": "uuid-v4",
  "timestamp": "ISO-8601 String",
  "patient_id": "P-042",
  "from_state": "WAITING_CONSULT",
  "to_state": "IN_CONSULTATION",
  "department_id": "DENTAL",
  "meta": {
    "queue_position": 0,
    "wait_time_mins": 14
  }
}
```

---

## 3. Tech Stack (The AntiGravity Engine)

### 3.1 Backend (The Brain)
- **Language:** Python 3.11.
- **Framework:** FastAPI (Async).
- **Simulation:** `asyncio` based event loop.
- **Database:** TiDB (MySQL Compatible) for persistent event logging.
- **Real-time:** `WebSockets` for low-latency broadcasting.

### 3.2 Frontend (The Eyes)
- **Framework:** React 18 (Vite).
- **Styling:** Tailwind CSS (Atomic utility classes).
- **State Management:** React `useContext` for global patient state.
- **Icons:** `lucide-react` for medical iconography.
- **Animations:** `framer-motion` for smooth patient movement transitions.

### 3.3 Infrastructure
- **Platform:** Google AntiGravity.
- **Deployment:** Google Cloud Platform (Cloud Run / GKE).
- **CI/CD:** Automated via AntiGravity's agentic pipeline.

---

## 4. Implementation Roadmap & Phase-Specific Success Criteria

### Phase 1: Core Foundation
- **Tasks:**
    - Scaffold project with `web-db-user`.
    - Create SQL tables: `patients`, `departments`, `events`.
    - Generate 50 mock patient profiles with demographic metadata.
- **AntiGravity Role:** Project scaffolding, schema generation, and initial data seeding.
- **Success Criteria:**
    - Project initializes without errors in the AntiGravity environment.
    - Database schema is successfully applied to TiDB/MySQL.
    - Exactly 50 unique patient records are verifiable in the `patients` table.

### Phase 2: Simulation Engine
- **Tasks:**
    - Build the `OPDSimulator` class in Python.
    - Implement the `asyncio` loop for patient state transitions.
    - Write the WebSocket broadcaster to send live updates.
- **AntiGravity Role:** Core logic generation, state machine implementation, and async optimization.
- **Success Criteria:**
    - The Python simulation engine starts and maintains a stable loop for 50 patients.
    - State transitions correctly follow the defined probabilities and durations.
    - WebSocket server successfully broadcasts mock events to a test client.

### Phase 3: Dashboard & Visualization
- **Tasks:**
    - Build the React dashboard using Tailwind.
    - Implement the 9 department cards and live event feed.
    - Connect the `useWebSocket` hook for real-time updates.
- **AntiGravity Role:** UI component generation, data binding, and animation implementation.
- **Success Criteria:**
    - Dashboard UI renders all 9 department cards correctly on desktop and mobile.
    - Real-time patient counts update instantly upon receiving WebSocket messages.
    - The "Live Event Feed" accurately displays the last 20 movement logs without UI lag.

### Phase 4: Intelligence & Deployment
- **Tasks:**
    - Add bottleneck detection logic and visual triggers.
    - Add individual patient tracking/search.
    - Deploy to GCP using AntiGravity's native pipeline.
- **AntiGravity Role:** Metrics calculation logic and automated deployment orchestration.
- **Success Criteria:**
    - Departments automatically highlight in Red when their waiting threshold is exceeded.
    - Individual patient search correctly highlights the patient's current department.
    - The full stack is accessible via a public URL with all features functional.

---

## 5. User Interface & Experience

### 5.1 Global Design System (Tailwind)
- **Primary:** `indigo-600` (Trust/Professionalism).
- **Status - Waiting:** `amber-500` (Attention).
- **Status - Consulting:** `emerald-500` (Productive).
- **Status - Critical:** `red-600` (Bottleneck).
- **Background:** `bg-slate-50` (Clean, Hospital aesthetic).
- **Typography:** `Inter` (Sans-serif, high readability).

### 5.2 Dashboard Layout
**Screen 1: Live Simulation Dashboard**
- **Header:** Live clock, Total Patients (In-system vs. Checked-out), Active Bottleneck count.
- **Main Grid (3x3):** 9 Department Cards with live counters and congestion progress bars.
- **Right Sidebar:** Real-time scrolling event feed and patient search input.
- **Bottom Bar:** Simulation controls (Start/Pause/Reset/Speed Multiplier).

---

## 6. Edge Cases & Error Handling

| Scenario | Handling Requirement |
| :--- | :--- |
| **WebSocket Disconnect** | Frontend must show a "Reconnecting..." overlay and retry every 2s. On reconnect, it must fetch the full current state from `/api/status`. |
| **Mass Congestion** | If all 50 patients end up in one department, the UI must use a "+X more" badge to prevent overflow. |
| **Simulation Crash** | Backend must have a health check. If the simulation loop stops, the API must report `status: stalled`. |
| **Race Conditions** | Database transactions must be used for event logging to ensure no two events have conflicting states. |

---

## 7. Final Validation

1. **Validation 1:** The dashboard reflects 50 patients within 5 seconds of simulation start.
2. **Validation 2:** A red alert appears when the Dental department has >4 patients waiting.
3. **Validation 3:** Refreshing the browser preserves the current simulation state (fetched from DB).
4. **Validation 4:** The simulation runs for 1 hour without any Python memory leaks or UI lag.

---

## 8. References
[1] [OPD Project Brief PDF](/home/ubuntu/upload/opd_project_brief.pdf)
[2] [TaxRegime Reference PRD Template](/home/ubuntu/upload/PRD.txt)
