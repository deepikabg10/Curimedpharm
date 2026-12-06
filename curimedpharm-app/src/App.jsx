import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlarmClock,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  Truck,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { INITIAL_PATIENTS } from './data/seedData';
import { isExpired } from './utils/safetyEngine';
import { playDoseChime, playExpiredBuzz } from './utils/alarmAudio';
import PatientView from './components/PatientView';
import CaretakerView from './components/CaretakerView';
import DoctorView from './components/DoctorView';

const STORAGE_KEY = 'curimedpharm_hackathon_v1';

export default function App() {
  const [patients, setPatients] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to seed data
    }
    return INITIAL_PATIENTS;
  });

  const [selectedPatientId, setSelectedPatientId] = useState('pankaj');
  const [activeRole, setActiveRole] = useState('patient'); // 'patient' | 'caretaker' | 'doctor'
  const [seniorMode, setSeniorMode] = useState(false);
  const [isOfflineSim, setIsOfflineSim] = useState(!navigator.onLine);
  const [alarmModal, setAlarmModal] = useState(null); // { type: 'DOSE'|'EXPIRED', med }
  const [reportModal, setReportModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [hospitalSession, setHospitalSession] = useState(null);
  const [hospitalAuditLog, setHospitalAuditLog] = useState([
    {
      id: 'AUD-101',
      hospitalName: 'Med Plus Hospital, M G Road, Bangalore',
      hospitalId: 'HOSP-KA-0322',
      doctorName: 'Dr. Deepika (MBBS, MD)',
      reason: 'Scheduled Jaundice Follow-up',
      patientId: 'pankaj',
      timestamp: '14-10-2026, 10:15 AM IST',
    },
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    } catch {
      // Ignore storage quota issues
    }
  }, [patients]);

  useEffect(() => {
    const goOnline = () => setIsOfflineSim(false);
    const goOffline = () => setIsOfflineSim(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  }

  const currentPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || patients[0],
    [patients, selectedPatientId]
  );

  const expiredCount = currentPatient.medications.filter((m) => isExpired(m.expiryDate)).length;
  const dueCount = currentPatient.medications.filter(
    (m) => !m.takenToday && !isExpired(m.expiryDate)
  ).length;

  function updateCurrentPatient(updater) {
    setPatients((prev) =>
      prev.map((p) => (p.id === currentPatient.id ? updater(p) : p))
    );
  }

  function handleTakeDose(med) {
    if (isExpired(med.expiryDate)) {
      playExpiredBuzz();
      setAlarmModal({ type: 'EXPIRED', med });
      return;
    }
    playDoseChime();
    updateCurrentPatient((p) => ({
      ...p,
      adherenceScore: Math.min(100, p.adherenceScore + 2),
      medications: p.medications.map((m) => {
        if (m.id !== med.id) return m;
        const newRemaining = Math.max(0, (m.remainingMg || 0) - (m.dosageMg || 0));
        return {
          ...m,
          takenToday: true,
          remainingMg: newRemaining,
          remainingLabel: `${newRemaining} mg remaining`,
          lowStock: newRemaining <= (m.dosageMg || 50) * 4,
        };
      }),
    }));
    setAlarmModal(null);
    showToast(`Logged ${med.name} (${med.dosageText}). Caretaker dashboard synced.`);
  }

  function handleOrderRefill(med, orderedBy) {
    const orderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const isExp = isExpired(med.expiryDate);
    updateCurrentPatient((p) => ({
      ...p,
      deliveries: [
        {
          id: orderId,
          medicine: `${med.name.replace(' (EXPIRED)', '')} — Fresh Pack`,
          pharmacy: 'Curimedpharm Hub — Express Doorstep Dispatch',
          eta: 'Arriving in 25 mins',
          step: 1,
          orderedBy,
          timestamp: 'Just now',
        },
        ...p.deliveries,
      ],
      medications: isExp
        ? p.medications.map((m) =>
            m.id === med.id
              ? {
                  ...m,
                  expiryDate: '2028-01-31',
                  remainingMg: 1500,
                  remainingLabel: 'Fresh pack ordered (arriving soon)',
                  lowStock: false,
                  instructions: 'Replacement batch ordered via Curimedpharm doorstep delivery.',
                }
              : m
          )
        : p.medications,
    }));
    setAlarmModal(null);
    showToast(`Doorstep order ${orderId} confirmed for ${med.name}!`);
  }

  function handleAdvanceDelivery(orderId) {
    const etaByStep = {
      1: 'Order Confirmed',
      2: 'Packed & Quality Verified',
      3: 'Out for Doorstep Delivery (8 mins)',
      4: 'Delivered to Doorstep',
    };
    updateCurrentPatient((p) => ({
      ...p,
      deliveries: p.deliveries.map((d) => {
        if (d.id !== orderId) return d;
        const nextStep = Math.min(4, d.step + 1);
        return {
          ...d,
          step: nextStep,
          eta: etaByStep[nextStep],
        };
      }),
    }));
  }

  function handleAddReport({ doctorName, hospitalName, medicalReport, diagnosis, reportSummary }) {
    const today = new Date();
    const formattedDate = `${String(today.getDate()).padStart(2, '0')}-${String(
      today.getMonth() + 1
    ).padStart(2, '0')}-${today.getFullYear()}`;

    updateCurrentPatient((p) => ({
      ...p,
      history: [
        ...p.history,
        {
          slNo: p.history.length + 1,
          startDate: formattedDate,
          doctorName,
          medicalReport,
          hospitalName,
          medicationDosage: 'As advised',
          remainingMedication: 'Report Only',
          appointmentDateTime: `${formattedDate}, 10:00 AM`,
          endDate: formattedDate,
          chemical: 'Diagnostic Upload',
          diagnosis,
          reportSummary,
        },
      ],
    }));
    showToast(`Uploaded ${medicalReport} to ${currentPatient.name}'s medical history.`);
  }

  function handlePrescribe({
    drugEntry,
    proposedMg,
    dosesPerDay,
    expiryDate,
    doctorName,
    hospitalName,
    medicalReport,
  }) {
    const today = new Date();
    const fmt = (d) =>
      `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}-${d.getFullYear()}`;
    const end = new Date(today);
    end.setDate(end.getDate() + 10);

    const newMedId = `med-${Date.now()}`;
    const totalMg = proposedMg * dosesPerDay * 10;

    updateCurrentPatient((p) => ({
      ...p,
      medications: [
        {
          id: newMedId,
          name: drugEntry.name,
          chemical: drugEntry.chemical,
          form: drugEntry.form,
          dosageText: `${proposedMg} mg (${dosesPerDay}x daily)`,
          dosageMg: proposedMg,
          scheduleTimes: dosesPerDay > 1 ? ['09:00 AM', '09:00 PM'] : ['09:00 AM'],
          nextTime: '09:00 AM',
          remainingMg: totalMg,
          totalMg,
          remainingLabel: `${totalMg} mg (10-day supply)`,
          lowStock: false,
          expiryDate,
          takenToday: false,
          colorCue: drugEntry.color,
          instructions: drugEntry.notes,
        },
        ...p.medications,
      ],
      history: [
        ...p.history,
        {
          slNo: p.history.length + 1,
          startDate: fmt(today),
          doctorName,
          medicalReport,
          hospitalName,
          medicationDosage: `${proposedMg} mg`,
          remainingMedication: `${totalMg} mg`,
          appointmentDateTime: `${fmt(end)}, 10:30 AM`,
          endDate: fmt(end),
          chemical: drugEntry.chemical,
          diagnosis: `New Prescription (${drugEntry.name})`,
          reportSummary: `Cleared by CURIMEDPHARM Safety Engine. No chemical interactions or overdosage detected.`,
        },
      ],
    }));
    showToast(`Prescribed ${drugEntry.name} and updated Patient Schedule & History.`);
  }

  function handleHospitalLogin({ hospitalName, hospitalId, doctorName, reason }) {
    const session = {
      hospitalName: hospitalName.trim(),
      hospitalId: hospitalId.trim().toUpperCase(),
      doctorName: doctorName.trim(),
      reason: reason.trim(),
      loggedInAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setHospitalSession(session);
    setHospitalAuditLog((prev) => [
      {
        id: `AUD-${Math.floor(100 + Math.random() * 900)}`,
        ...session,
        patientId: currentPatient.id,
        timestamp: `Today, ${session.loggedInAt}`,
      },
      ...prev,
    ]);
    showToast(`Hospital verified: ${session.hospitalName} unlocked emergency medical history.`);
  }

  function handleHospitalLogout() {
    setHospitalSession(null);
    showToast('Hospital session locked. Old medical history is now encrypted.');
  }

  function handleResetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    setPatients(INITIAL_PATIENTS);
    setAlarmModal(null);
    setReportModal(null);
    setHospitalSession(null);
    showToast('Demo data reset to original hackathon state.');
  }

  return (
    <div className={`app-shell ${seniorMode ? 'senior-mode' : ''}`}>
      {/* Header */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-mark" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <path
                  d="M16 3L27 7.5V15.5C27 22.4 22.3 27.6 16 29.5C9.7 27.6 5 22.4 5 15.5V7.5L16 3Z"
                  fill="url(#cmpShieldGrad)"
                  fillOpacity="0.22"
                  stroke="#5eead4"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 16H12.5L14.5 11.5L17.5 20.5L19.5 16H23"
                  stroke="#a78bfa"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="16" cy="8.2" r="1.4" fill="#5eead4" />
                <defs>
                  <linearGradient id="cmpShieldGrad" x1="5" y1="3" x2="27" y2="29.5" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#2dd4bf" />
                    <stop offset="1" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div>
              <div className="brand-title">
                CURIMEDPHARM
                <span className="brand-pill">Offline-Ready Prototype</span>
              </div>
              <div className="brand-sub">
                By Deepika B G (B.Tech) • Old-Age, Pregnancy &amp; Memory-Loss Care
              </div>
            </div>
          </div>

          <div className="topbar-controls">
            <select
              aria-label="Select Patient Profile"
              className="patient-select"
              value={currentPatient.id}
              onChange={(e) => setSelectedPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.group})
                </option>
              ))}
            </select>

            <button
              className={`status-chip ${seniorMode ? 'active' : ''}`}
              onClick={() => setSeniorMode((v) => !v)}
              title="Toggle large accessible text for seniors"
            >
              <Eye size={14} /> {seniorMode ? 'Senior Text: ON' : 'Senior Text'}
            </button>

            <button
              className={`status-chip ${isOfflineSim ? 'active' : ''}`}
              onClick={() => setIsOfflineSim((v) => !v)}
              title="Simulate offline mode (local alarms & history continue working)"
            >
              <WifiOff size={14} /> {isOfflineSim ? 'Offline Mode Active' : 'Online Sync'}
            </button>
          </div>
        </div>
      </header>

      {/* Role Switcher */}
      <nav className="role-bar">
        <div className="role-bar-inner">
          <div className="role-tabs">
            <button
              className={`role-tab ${activeRole === 'patient' ? 'active' : ''}`}
              onClick={() => setActiveRole('patient')}
            >
              <AlarmClock size={17} /> Patient Portal (Alarms & Delivery)
            </button>
            <button
              className={`role-tab ${activeRole === 'caretaker' ? 'active' : ''}`}
              onClick={() => setActiveRole('caretaker')}
            >
              <Globe size={17} /> Remote Caretaker (Abroad)
            </button>
            <button
              className={`role-tab ${activeRole === 'doctor' ? 'active' : ''}`}
              onClick={() => setActiveRole('doctor')}
            >
              <Stethoscope size={17} /> Doctor & Emergency History
            </button>
          </div>

          <div className="quick-actions">
            <button className="btn btn-outline" onClick={handleResetDemo}>
              <RotateCcw size={15} /> Reset Demo
            </button>
          </div>
        </div>
      </nav>

      {/* Main Dashboard */}
      <main className="main-content">
        {/* KPI Strip */}
        <section className="hero-strip">
          <div className="stat-card">
            <div>
              <div className="stat-label">Active Patient</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                {currentPatient.name}, {currentPatient.age}
              </div>
              <div className="stat-sub">
                {currentPatient.group} • {currentPatient.location}
              </div>
            </div>
            <div className="icon-badge teal">
              <UserCheck size={20} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Remote Caretaker</div>
              <div className="stat-value" style={{ fontSize: '1.18rem' }}>
                {currentPatient.caretakerName}
              </div>
              <div className="stat-sub">{currentPatient.caretakerLocation}</div>
            </div>
            <div className="icon-badge purple">
              <Globe size={20} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <div className="stat-label">Pending Doses Today</div>
              <div className="stat-value">{dueCount}</div>
              <div className="stat-sub">Adherence Score: {currentPatient.adherenceScore}%</div>
            </div>
            <div className="icon-badge amber">
              <Activity size={20} />
            </div>
          </div>

          <div className={`stat-card ${expiredCount > 0 ? 'danger-border' : ''}`}>
            <div>
              <div className="stat-label">Expired Capsule Alerts</div>
              <div className="stat-value" style={{ color: expiredCount > 0 ? '#dc2626' : '#059669' }}>
                {expiredCount}
              </div>
              <div className="stat-sub">
                {expiredCount > 0
                  ? 'Buzz alarm blocks expired consumption'
                  : 'All active batches verified fresh'}
              </div>
            </div>
            <div className={`icon-badge ${expiredCount > 0 ? 'red pulse-ring' : 'green'}`}>
              {expiredCount > 0 ? <ShieldAlert size={20} /> : <CheckCircle2 size={20} />}
            </div>
          </div>
        </section>

        {activeRole === 'patient' && (
          <PatientView
            patient={currentPatient}
            onTakeDose={handleTakeDose}
            onOrderRefill={handleOrderRefill}
            onAdvanceDelivery={handleAdvanceDelivery}
            onTriggerAlarmModal={setAlarmModal}
          />
        )}

        {activeRole === 'caretaker' && (
          <CaretakerView
            patient={currentPatient}
            onOrderRefill={handleOrderRefill}
            onViewReport={setReportModal}
            onAddReport={handleAddReport}
          />
        )}

        {activeRole === 'doctor' && (
          <DoctorView
            patient={currentPatient}
            hospitalSession={hospitalSession}
            hospitalAuditLog={hospitalAuditLog.filter((a) => a.patientId === currentPatient.id)}
            onHospitalLogin={handleHospitalLogin}
            onHospitalLogout={handleHospitalLogout}
            onPrescribe={handlePrescribe}
            onViewReport={setReportModal}
          />
        )}
      </main>

      <footer className="footer">
        <strong>CURIMEDPHARM</strong> Hackathon Prototype — Built for Old-Age People, Pregnant Women &amp; Memory-Loss Patients • Deepika B G (B.Tech)
      </footer>

      {/* Dose / Expired Buzz Alarm Modal */}
      {alarmModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className={`modal-card ${alarmModal.type === 'EXPIRED' ? 'hazard' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`badge ${alarmModal.type === 'EXPIRED' ? 'red' : 'teal'}`}>
                {alarmModal.type === 'EXPIRED' ? 'EXPIRED CAPSULE BUZZ ALARM' : 'CAPSULE / SYRUP ALARM'}
              </span>
              <button
                className="btn btn-outline"
                style={{ padding: 6 }}
                onClick={() => setAlarmModal(null)}
                aria-label="Close alarm modal"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 16 }}>
              <div
                className={`icon-badge ${alarmModal.type === 'EXPIRED' ? 'red pulse-ring' : 'teal'}`}
                style={{ width: 54, height: 54 }}
              >
                {alarmModal.type === 'EXPIRED' ? (
                  <AlertTriangle size={28} />
                ) : (
                  <AlarmClock size={28} />
                )}
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>{alarmModal.med?.name}</h3>
                <div style={{ fontSize: '0.88rem', color: '#475569' }}>
                  {alarmModal.med?.dosageText} • {alarmModal.med?.colorCue}
                </div>
              </div>
            </div>

            <p style={{ marginTop: 14, fontSize: '0.92rem', color: '#334155' }}>
              {alarmModal.type === 'EXPIRED'
                ? `BUZZ WARNING: This batch expired on ${alarmModal.med?.expiryDate}. Taking expired capsules can cause reduced efficacy or toxicity. CURIMEDPHARM blocked this dose and alerted ${currentPatient.caretakerName}.`
                : `Time for ${currentPatient.name} to take ${alarmModal.med?.form.toLowerCase()}. ${alarmModal.med?.instructions}`}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              {alarmModal.type === 'EXPIRED' ? (
                <button
                  className="btn btn-danger"
                  onClick={() =>
                    handleOrderRefill(alarmModal.med, 'Emergency Expired Replacement Order')
                  }
                >
                  <Truck size={16} /> Order Fresh Doorstep Replacement
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={() => handleTakeDose(alarmModal.med)}
                >
                  <CheckCircle2 size={16} /> Confirm Dose Taken
                </button>
              )}
              <button className="btn btn-outline" onClick={() => setAlarmModal(null)}>
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Medical Report Viewer Modal */}
      {reportModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge teal">
                <FileText size={13} /> Clinical Medical Report
              </span>
              <button
                className="btn btn-outline"
                style={{ padding: 6 }}
                onClick={() => setReportModal(null)}
                aria-label="Close report modal"
              >
                <X size={16} />
              </button>
            </div>

            <h3 style={{ marginTop: 14, fontSize: '1.15rem' }}>{reportModal.medicalReport}</h3>
            <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>
              <strong>Patient:</strong> {currentPatient.name} • <strong>Visit Date:</strong>{' '}
              {reportModal.startDate}
            </div>

            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 12,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: '0.88rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div>
                <strong>Prescribed Doctor:</strong> {reportModal.doctorName}
              </div>
              <div>
                <strong>Hospital:</strong> {reportModal.hospitalName}
              </div>
              <div>
                <strong>Diagnosis / Focus:</strong> {reportModal.diagnosis || 'General Consultation'}
              </div>
              <div>
                <strong>Dosage &amp; Remaining:</strong> {reportModal.medicationDosage} (Remaining:{' '}
                {reportModal.remainingMedication})
              </div>
              <div>
                <strong>Clinical Summary:</strong> {reportModal.reportSummary}
              </div>
            </div>

            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={() => setReportModal(null)}>
                Done Reading
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} color="#5eead4" />
          {toast}
        </div>
      )}
    </div>
  );
}
