import React, { useState } from 'react';
import {
  Bell,
  FileText,
  Globe,
  HeartPulse,
  MapPin,
  PlusCircle,
  ShieldAlert,
  Truck,
  Upload,
} from 'lucide-react';
import { isExpired } from '../utils/safetyEngine';

export default function CaretakerView({
  patient,
  onOrderRefill,
  onViewReport,
  onAddReport,
}) {
  const [reportFileName, setReportFileName] = useState('');
  const [doctorName, setDoctorName] = useState('Dr. Anitha Hegde (MD) License no-745');
  const [hospitalName, setHospitalName] = useState('Apollo Specialty Hospital, Bangalore, India');
  const [diagnosis, setDiagnosis] = useState('Routine Follow-up Checkup');
  const [reportSummary, setReportSummary] = useState(
    'Vitals stable. Uploaded remotely by caretaker for doctor review.'
  );

  const expiredMeds = patient.medications.filter((m) => isExpired(m.expiryDate));
  const pendingMeds = patient.medications.filter((m) => !m.takenToday && !isExpired(m.expiryDate));
  const lowStockMeds = patient.medications.filter((m) => m.lowStock || isExpired(m.expiryDate));

  function handleFilePick(e) {
    const file = e.target.files?.[0];
    if (file) {
      setReportFileName(file.name);
    }
  }

  function handleSubmitReport(e) {
    e.preventDefault();
    const finalName = reportFileName.trim() || `${patient.name.split(' ')[0]}_Checkup_Report.pdf`;
    onAddReport({
      doctorName,
      hospitalName,
      medicalReport: finalName,
      diagnosis,
      reportSummary,
    });
    setReportFileName('');
  }

  return (
    <div className="grid-2">
      <div>
        {/* Remote Caregiver Overview */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Globe size={22} color="#6d28d9" />
                Remote Caretaker Command Center
              </h2>
              <p className="card-subtitle">
                Logged in as <strong>{patient.caretakerName}</strong> ({patient.caretakerLocation})
              </p>
            </div>
            <span className="badge purple">
              <MapPin size={12} /> Monitoring {patient.location}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div className="stat-card" style={{ padding: 14 }}>
              <div>
                <div className="stat-label">Adherence Rate</div>
                <div className="stat-value" style={{ color: '#0f766e' }}>
                  {patient.adherenceScore}%
                </div>
              </div>
              <HeartPulse size={22} color="#0f766e" />
            </div>

            <div className="stat-card" style={{ padding: 14 }}>
              <div>
                <div className="stat-label">Pending Today</div>
                <div className="stat-value" style={{ color: '#d97706' }}>
                  {pendingMeds.length}
                </div>
              </div>
              <Bell size={22} color="#d97706" />
            </div>

            <div className="stat-card danger-border" style={{ padding: 14 }}>
              <div>
                <div className="stat-label">Safety Alerts</div>
                <div className="stat-value" style={{ color: '#dc2626' }}>
                  {expiredMeds.length}
                </div>
              </div>
              <ShieldAlert size={22} color="#dc2626" />
            </div>
          </div>

          <h3 style={{ fontSize: '0.96rem', marginBottom: 10 }}>
            Live Medication & Safety Feed from India
          </h3>
          <div className="med-list">
            {expiredMeds.map((med) => (
              <div key={med.id} className="med-item expired" style={{ padding: 13 }}>
                <div>
                  <div className="med-title-row">
                    <span className="badge red">Expired Hazard</span>
                    <span style={{ fontWeight: 700 }}>{med.name}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#7f1d1d', marginTop: 4 }}>
                    Patient buzzer prevented intake of batch expired on {med.expiryDate}. Dispatch fresh pack to {patient.location}.
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={() =>
                    onOrderRefill(med, `Remote Order by ${patient.caretakerName}`)
                  }
                >
                  <Truck size={15} /> Dispatch Replacement
                </button>
              </div>
            ))}

            {lowStockMeds
              .filter((m) => !isExpired(m.expiryDate))
              .map((med) => (
                <div
                  key={med.id}
                  className="med-item"
                  style={{ padding: 13, borderColor: '#fcd34d', background: '#fffbeb' }}
                >
                  <div>
                    <div className="med-title-row">
                      <span className="badge amber">Low Stock</span>
                      <span style={{ fontWeight: 700 }}>{med.name}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#78350f', marginTop: 4 }}>
                      Remaining: {med.remainingLabel}. Schedule doorstep delivery before supply runs out.
                    </div>
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={() =>
                      onOrderRefill(med, `Remote Order by ${patient.caretakerName}`)
                    }
                  >
                    <Truck size={15} /> Send Doorstep Refill
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* Remote Medical Reports Vault */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <FileText size={21} color="#1d4ed8" />
                Patient Medical Reports Vault ({patient.history.length})
              </h2>
              <p className="card-subtitle">
                Access lab reports, prescriptions, and discharge docs from anywhere in the world.
              </p>
            </div>
          </div>

          <div className="med-list">
            {patient.history.map((rec) => (
              <div key={rec.slNo} className="med-item" style={{ padding: 13 }}>
                <div style={{ flex: '1 1 280px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                    {rec.medicalReport}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 3 }}>
                    {rec.doctorName} • {rec.hospitalName}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 3 }}>
                    Visit: {rec.startDate} • Dosage: {rec.medicationDosage} ({rec.remainingMedication} remaining)
                  </div>
                </div>
                <button className="report-link" onClick={() => onViewReport(rec)}>
                  <FileText size={14} /> Open Report
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Upload Report Remotely */}
      <div>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Upload size={20} color="#6d28d9" />
                Upload / Sync Medical Report
              </h2>
              <p className="card-subtitle">
                Add a scan or lab `.doc`/`.pdf` so newly consulted doctors see it instantly.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>Choose Report File (.pdf / .doc / image)</label>
              <input type="file" onChange={handleFilePick} />
            </div>

            <div className="field">
              <label>Report Filename</label>
              <input
                type="text"
                placeholder="e.g. Pankaj_BP_Followup_Dec2026.pdf"
                value={reportFileName}
                onChange={(e) => setReportFileName(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Consulting Doctor & License No.</label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Hospital / Clinic Address</label>
              <input
                type="text"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Diagnosis / Purpose</label>
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Clinical Notes / Findings</label>
              <textarea
                rows={3}
                value={reportSummary}
                onChange={(e) => setReportSummary(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-purple">
              <PlusCircle size={16} /> Sync Report to Patient Record
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
