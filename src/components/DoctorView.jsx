import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  KeyRound,
  Lock,
  LogOut,
  QrCode,
  Search,
  ShieldCheck,
  Stethoscope,
  Unlock,
} from 'lucide-react';
import { DRUG_CATALOG } from '../data/seedData';
import { analyzePrescriptionSafety } from '../utils/safetyEngine';

const DEMO_HOSPITALS = [
  {
    hospitalName: 'Apollo Emergency ER, Bannerghatta Road, Bangalore',
    hospitalId: 'HOSP-KA-8810',
    doctorName: 'Dr. Vikram Shetty (MD, Emergency Medicine)',
    reason: 'Emergency Trauma Admission (Break-Glass Access)',
  },
  {
    hospitalName: 'Manipal Hospital, Indiranagar, Bangalore',
    hospitalId: 'HOSP-KA-9042',
    doctorName: 'Dr. Kavitha Rao (MD, Internal Medicine)',
    reason: 'New Specialist Consultation',
  },
  {
    hospitalName: 'KC General Hospital, Maleshwaram, Bangalore',
    hospitalId: 'HOSP-KA-0562',
    doctorName: 'Dr. Harish (MBBS, MD)',
    reason: 'Emergency Referral Verification',
  },
];

export default function DoctorView({
  patient,
  hospitalSession,
  hospitalAuditLog = [],
  onHospitalLogin,
  onHospitalLogout,
  onPrescribe,
  onViewReport,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDrug, setSelectedDrug] = useState('Ibuprofen 400mg');
  const [proposedMg, setProposedMg] = useState(400);
  const [dosesPerDay, setDosesPerDay] = useState(2);
  const [expiryDate, setExpiryDate] = useState('2027-10-15');
  const [prescribingDoctor, setPrescribingDoctor] = useState(
    'Dr. Vikram Shetty (MBBS, MD) License no-904'
  );
  const [hospital, setHospital] = useState('Manipal Hospital, Bangalore, Karnataka, India');
  const [reportName, setReportName] = useState('New_Consultation_Rx_Dec2026.pdf');

  // Hospital Emergency Login form state
  const [loginHospitalName, setLoginHospitalName] = useState(DEMO_HOSPITALS[0].hospitalName);
  const [loginHospitalId, setLoginHospitalId] = useState(DEMO_HOSPITALS[0].hospitalId);
  const [loginDoctorName, setLoginDoctorName] = useState(DEMO_HOSPITALS[0].doctorName);
  const [loginReason, setLoginReason] = useState(DEMO_HOSPITALS[0].reason);
  const [loginPin, setLoginPin] = useState(patient.shareCode);
  const [loginError, setLoginError] = useState('');

  const drugEntry = useMemo(
    () => DRUG_CATALOG.find((d) => d.name === selectedDrug) || DRUG_CATALOG[0],
    [selectedDrug]
  );

  const safetyResult = useMemo(
    () =>
      analyzePrescriptionSafety({
        drugName: drugEntry.name,
        chemical: drugEntry.chemical,
        proposedMg,
        dosesPerDay,
        expiryDate,
        patient,
      }),
    [drugEntry, proposedMg, dosesPerDay, expiryDate, patient]
  );

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patient.history;
    return patient.history.filter(
      (h) =>
        h.doctorName.toLowerCase().includes(q) ||
        h.hospitalName.toLowerCase().includes(q) ||
        h.medicalReport.toLowerCase().includes(q) ||
        (h.diagnosis || '').toLowerCase().includes(q) ||
        (h.chemical || '').toLowerCase().includes(q)
    );
  }, [patient.history, searchQuery]);

  function handleSelectDrug(name) {
    setSelectedDrug(name);
    const found = DRUG_CATALOG.find((d) => d.name === name);
    if (found) {
      setProposedMg(found.defaultDosageMg);
    }
  }

  function handlePrescribeSubmit(e) {
    e.preventDefault();
    if (safetyResult.status === 'CRITICAL_BLOCK') return;
    onPrescribe({
      drugEntry,
      proposedMg: Number(proposedMg),
      dosesPerDay: Number(dosesPerDay),
      expiryDate,
      doctorName: hospitalSession?.doctorName || prescribingDoctor,
      hospitalName: hospitalSession?.hospitalName || hospital,
      medicalReport: reportName,
    });
  }

  function applyHospitalPreset(preset) {
    setLoginHospitalName(preset.hospitalName);
    setLoginHospitalId(preset.hospitalId);
    setLoginDoctorName(preset.doctorName);
    setLoginReason(preset.reason);
    setLoginPin(patient.shareCode);
    setLoginError('');
  }

  function handleHospitalAuthSubmit(e) {
    e.preventDefault();
    if (!loginHospitalName.trim() || !loginHospitalId.trim() || !loginDoctorName.trim()) {
      setLoginError('Please enter Hospital Name, Registration ID, and Attending Doctor.');
      return;
    }
    setLoginError('');
    onHospitalLogin({
      hospitalName: loginHospitalName,
      hospitalId: loginHospitalId,
      doctorName: loginDoctorName,
      reason: loginReason || 'Emergency Medical History Access',
    });
  }

  return (
    <div>
      {/* Emergency / Newly Consulted Doctor Summary Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Stethoscope size={22} color="#1e40af" />
              Hospital Emergency &amp; Clinical Brief
            </h2>
            <p className="card-subtitle">
              Vitals, allergies &amp; active chemicals are visible immediately for emergencies; full old medical history requires verified hospital login.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge teal">
              <QrCode size={13} /> Emergency ID: {patient.shareCode}
            </span>
            <span className="badge red">Blood Group: {patient.bloodGroup}</span>
            {hospitalSession ? (
              <span className="badge green">
                <Unlock size={12} /> Hospital Unlocked
              </span>
            ) : (
              <span className="badge amber">
                <Lock size={12} /> History Locked (Hospital Only)
              </span>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 14,
          }}
        >
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div className="stat-label">Active Conditions</div>
            <div style={{ marginTop: 6, fontWeight: 600, fontSize: '0.9rem' }}>
              {patient.conditions.join(' • ')}
            </div>
          </div>
          <div style={{ background: '#fef2f2', padding: 14, borderRadius: 12, border: '1px solid #fecaca' }}>
            <div className="stat-label" style={{ color: '#991b1b' }}>Recorded Allergies</div>
            <div style={{ marginTop: 6, fontWeight: 700, fontSize: '0.9rem', color: '#dc2626' }}>
              {patient.allergies.join(', ')}
            </div>
          </div>
          <div style={{ background: '#f0fdfa', padding: 14, borderRadius: 12, border: '1px solid #99f6e4' }}>
            <div className="stat-label" style={{ color: '#0f766e' }}>Active Chemicals</div>
            <div style={{ marginTop: 6, fontWeight: 600, fontSize: '0.9rem' }}>
              {patient.medications.map((m) => `${m.chemical} (${m.dosageMg}mg)`).join(', ')}
            </div>
          </div>
        </div>
      </div>

      {/* Hospital-Only Old Medical History Access Gate OR Unlocked Ledger */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ClipboardList size={22} color="#1e40af" />
              Complete Patient Medication History Ledger (Hospital-Only Access)
            </h2>
            <p className="card-subtitle">
              Protected by Hospital Emergency Verification — any authorized hospital can log in during emergencies to avoid redundant lab tests.
            </p>
          </div>

          {hospitalSession && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', minWidth: 230 }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#64748b',
                  }}
                />
                <input
                  type="text"
                  placeholder="Search doctor, hospital, report..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 34px',
                    borderRadius: 10,
                    border: '1.5px solid #e2e8f0',
                    fontSize: '0.86rem',
                  }}
                />
              </div>
              <button className="btn btn-outline" onClick={onHospitalLogout}>
                <LogOut size={15} /> Lock &amp; Logout Hospital
              </button>
            </div>
          )}
        </div>

        {!hospitalSession ? (
          <div
            style={{
              border: '1.5px dashed #93c5fd',
              background: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 100%)',
              borderRadius: 16,
              padding: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
              <div className="icon-badge purple">
                <Lock size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.05rem', color: '#0f172a' }}>
                  Old Medical History Locked — Verified Hospital Login Required
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: '#475569' }}>
                  For patient privacy, previous prescriptions, lab docs, and hospital records are hidden until <strong>any registered hospital</strong> logs in below (with audit logging). Pick a quick demo hospital or enter any hospital credentials:
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {DEMO_HOSPITALS.map((preset) => (
                <button
                  key={preset.hospitalId}
                  type="button"
                  className="btn btn-outline"
                  style={{ fontSize: '0.8rem', padding: '7px 12px' }}
                  onClick={() => applyHospitalPreset(preset)}
                >
                  <Building2 size={14} /> {preset.hospitalName.split(',')[0]} ({preset.hospitalId})
                </button>
              ))}
            </div>

            <form onSubmit={handleHospitalAuthSubmit}>
              <div className="form-grid">
                <div className="field">
                  <label>Hospital Name (Any Verified Hospital)</label>
                  <input
                    type="text"
                    value={loginHospitalName}
                    onChange={(e) => setLoginHospitalName(e.target.value)}
                    placeholder="e.g. St. John's Medical College Hospital"
                    required
                  />
                </div>
                <div className="field">
                  <label>Hospital Reg / License ID</label>
                  <input
                    type="text"
                    value={loginHospitalId}
                    onChange={(e) => setLoginHospitalId(e.target.value)}
                    placeholder="e.g. HOSP-KA-8810"
                    required
                  />
                </div>
                <div className="field">
                  <label>Attending Doctor Name</label>
                  <input
                    type="text"
                    value={loginDoctorName}
                    onChange={(e) => setLoginDoctorName(e.target.value)}
                    placeholder="e.g. Dr. Meera Nair (MD)"
                    required
                  />
                </div>
                <div className="field">
                  <label>Patient Emergency Code / Override</label>
                  <input
                    type="text"
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value)}
                    placeholder={patient.shareCode}
                  />
                </div>
                <div className="field">
                  <label>Access Reason</label>
                  <input
                    type="text"
                    value={loginReason}
                    onChange={(e) => setLoginReason(e.target.value)}
                    placeholder="Emergency ER / Consultation"
                  />
                </div>
              </div>

              {loginError && (
                <div style={{ color: '#dc2626', fontSize: '0.85rem', marginTop: 8, fontWeight: 600 }}>
                  {loginError}
                </div>
              )}

              <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary">
                  <KeyRound size={16} /> Verify Hospital &amp; Unlock Old Medical History
                </button>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {patient.history.length} encrypted historical records waiting • All access is logged in the audit trail.
                </span>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <div
              style={{
                background: '#ecfdf5',
                border: '1.5px solid #34d399',
                borderRadius: 12,
                padding: '12px 16px',
                marginBottom: 14,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                fontSize: '0.86rem',
                color: '#065f46',
              }}
            >
              <div>
                <strong>Active Hospital Session:</strong> {hospitalSession.hospitalName} (
                <code>{hospitalSession.hospitalId}</code>) • <strong>Attending:</strong>{' '}
                {hospitalSession.doctorName}
              </div>
              <span className="badge green">Reason: {hospitalSession.reason}</span>
            </div>

            <div className="table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>SL NO.</th>
                    <th>START DATE</th>
                    <th>PRESCRIBED DOCTOR'S NAME</th>
                    <th>MEDICAL REPORT</th>
                    <th>HOSPITAL NAME</th>
                    <th>MEDICATION DOSAGE</th>
                    <th>REMAINING MEDICATION</th>
                    <th>APPOINTMENT DATE &amp; TIME</th>
                    <th>END DATE</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((row) => (
                    <tr key={row.slNo}>
                      <td><strong>{row.slNo}.</strong></td>
                      <td>{row.startDate}</td>
                      <td>{row.doctorName}</td>
                      <td>
                        <button className="report-link" onClick={() => onViewReport(row)}>
                          <FileText size={14} /> {row.medicalReport}
                        </button>
                      </td>
                      <td>{row.hospitalName}</td>
                      <td><strong>{row.medicationDosage}</strong></td>
                      <td>{row.remainingMedication}</td>
                      <td>{row.appointmentDateTime}</td>
                      <td>{row.endDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Hospital Emergency Access Audit Trail */}
        <div style={{ marginTop: 18 }}>
          <h3 style={{ fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
            <History size={16} color="#1e40af" /> Hospital Access Audit Log (Patient Transparency)
          </h3>
          <div className="med-list">
            {hospitalAuditLog.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                No hospital emergency lookups logged yet for {patient.name}.
              </div>
            ) : (
              hospitalAuditLog.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <strong>{entry.hospitalName}</strong> ({entry.hospitalId}) • {entry.doctorName}
                    <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                      Reason: {entry.reason}
                    </div>
                  </div>
                  <span className="badge slate">{entry.timestamp}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ML / Clinical Interaction & Overdosage Safety Checker */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ShieldCheck size={22} color="#0f766e" />
              New Prescription Safety Engine (Chemical Interaction &amp; Overdosage Guard)
            </h2>
            <p className="card-subtitle">
              Test prescribing a new drug (try <strong>Ibuprofen 400mg</strong> or <strong>Metformin HCl 500mg</strong> or <strong>Ciprofloxacin 500mg</strong>) to see real-time conflict prevention.
            </p>
          </div>
        </div>

        <form onSubmit={handlePrescribeSubmit}>
          <div className="form-grid">
            <div className="field">
              <label>Select Medication</label>
              <select value={selectedDrug} onChange={(e) => handleSelectDrug(e.target.value)}>
                {DRUG_CATALOG.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.chemical} — {d.form})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Single Dose (mg)</label>
              <input
                type="number"
                min={1}
                value={proposedMg}
                onChange={(e) => setProposedMg(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label>Doses / Day</label>
              <input
                type="number"
                min={1}
                max={6}
                value={dosesPerDay}
                onChange={(e) => setDosesPerDay(Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label>Batch Expiry Date</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Prescribing Doctor &amp; License</label>
              <input
                type="text"
                value={hospitalSession?.doctorName || prescribingDoctor}
                onChange={(e) => setPrescribingDoctor(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Hospital / Clinic</label>
              <input
                type="text"
                value={hospitalSession?.hospitalName || hospital}
                onChange={(e) => setHospital(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Attached Medical Report</label>
              <input
                type="text"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
              />
            </div>
          </div>

          <div className={`safety-box ${safetyResult.status}`}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                {safetyResult.status === 'SAFE' && <CheckCircle2 size={20} />}
                {safetyResult.status === 'CAUTION' && <AlertTriangle size={20} />}
                {safetyResult.status === 'CRITICAL_BLOCK' && <AlertOctagon size={20} />}
                {safetyResult.status === 'SAFE'
                  ? 'SAFE TO PRESCRIBE — No chemical interaction, overdosage, or pregnancy conflict detected'
                  : safetyResult.status === 'CAUTION'
                  ? 'CAUTION — Potential interaction or duplicate therapy detected'
                  : 'PRESCRIPTION BLOCKED — Critical chemical interaction, overdosage, or contraindication'}
              </div>

              <button
                type="submit"
                className={`btn ${
                  safetyResult.status === 'CRITICAL_BLOCK' ? 'btn-danger' : 'btn-primary'
                }`}
                disabled={safetyResult.status === 'CRITICAL_BLOCK'}
              >
                {safetyResult.status === 'CRITICAL_BLOCK'
                  ? 'Blocked by Safety Guard'
                  : 'Approve & Add to Patient Schedule'}
              </button>
            </div>

            {safetyResult.alerts.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {safetyResult.alerts.map((al, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'rgba(255,255,255,0.72)',
                      padding: '10px 12px',
                      borderRadius: 10,
                      fontSize: '0.85rem',
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>
                      [{al.category}] {al.title}
                    </div>
                    <div style={{ marginTop: 2 }}>{al.detail}</div>
                    <div style={{ marginTop: 4, fontWeight: 600 }}>
                      Recommendation: {al.recommendation}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
