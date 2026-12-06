import React from 'react';
import {
  AlarmClock,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  PackageCheck,
  Pill,
  RefreshCw,
  ShieldAlert,
  Truck,
  Volume2,
} from 'lucide-react';
import { isExpired } from '../utils/safetyEngine';
import { playDoseChime, playExpiredBuzz, speakReminder } from '../utils/alarmAudio';

const DELIVERY_STEPS = ['Confirmed', 'Packed', 'Out for Delivery', 'Delivered'];

export default function PatientView({
  patient,
  onTakeDose,
  onOrderRefill,
  onAdvanceDelivery,
  onTriggerAlarmModal,
}) {
  const expiredMeds = patient.medications.filter((m) => isExpired(m.expiryDate));
  const pendingMeds = patient.medications.filter((m) => !m.takenToday && !isExpired(m.expiryDate));

  const groupGuidance = {
    'Old-Age Care':
      'Large visual pill cues, voice readout, and remote family notifications keep daily routines effortless.',
    'Pregnant Women':
      'Gentle prenatal capsule & syrup reminders tailored for mood-swing days, plus automatic fetal-safety checks.',
    'Memory Loss Care':
      'Color-coded pill box prompts, high-clarity alarms, and instant caregiver escalation if a dose is missed.',
  };

  return (
    <div className="grid-2">
      <div>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <AlarmClock size={22} color="#0f766e" />
                Today’s Capsule & Syrup Alarms
              </h2>
              <p className="card-subtitle">
                {patient.group} Mode — {groupGuidance[patient.group]}
              </p>
            </div>
            <div className="med-actions">
              <button
                className="btn btn-outline"
                onClick={() => {
                  const firstPending = pendingMeds[0] || patient.medications[0];
                  playDoseChime();
                  speakReminder(
                    `Hello ${patient.name}. Reminder to take ${firstPending?.name}, ${firstPending?.dosageText}. ${firstPending?.instructions}`
                  );
                  onTriggerAlarmModal({
                    type: 'DOSE',
                    med: firstPending,
                  });
                }}
              >
                <BellRing size={16} /> Test Dose Alarm
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  const expired = expiredMeds[0] || patient.medications[patient.medications.length - 1];
                  playExpiredBuzz();
                  speakReminder(
                    `Warning! ${expired?.name} is expired. Do not take this medicine. Please order a fresh replacement.`
                  );
                  onTriggerAlarmModal({
                    type: 'EXPIRED',
                    med: expired,
                  });
                }}
              >
                <ShieldAlert size={16} /> Test Expired Buzz
              </button>
            </div>
          </div>

          <div className="med-list">
            {patient.medications.map((med) => {
              const expired = isExpired(med.expiryDate);
              return (
                <div
                  key={med.id}
                  className={`med-item ${expired ? 'expired' : med.takenToday ? 'taken' : ''}`}
                >
                  <div style={{ flex: '1 1 300px' }}>
                    <div className="med-title-row">
                      <Pill size={18} color={expired ? '#dc2626' : '#0f766e'} />
                      <span className="med-name">{med.name}</span>
                      <span className={`badge ${med.form === 'Syrup' ? 'purple' : 'teal'}`}>
                        {med.form}
                      </span>
                      {expired ? (
                        <span className="badge red">
                          <AlertTriangle size={12} /> Expired {med.expiryDate}
                        </span>
                      ) : med.takenToday ? (
                        <span className="badge green">
                          <CheckCircle2 size={12} /> Taken Today
                        </span>
                      ) : (
                        <span className="badge amber">Due {med.nextTime}</span>
                      )}
                    </div>

                    <div className="med-meta">
                      <span>
                        <strong>Dose:</strong> {med.dosageText}
                      </span>
                      <span>
                        <strong>Visual Cue:</strong> {med.colorCue}
                      </span>
                      <span>
                        <strong>Stock:</strong> {med.remainingLabel}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: 6 }}>
                      {med.instructions}
                    </div>
                  </div>

                  <div className="med-actions">
                    <button
                      className="btn btn-outline"
                      title="Read instructions aloud"
                      onClick={() =>
                        speakReminder(
                          `${med.name}. ${med.dosageText}. ${med.instructions}`
                        )
                      }
                    >
                      <Volume2 size={16} /> Speak
                    </button>

                    {expired ? (
                      <button
                        className="btn btn-danger"
                        onClick={() => onOrderRefill(med, 'Patient replaced expired batch')}
                      >
                        <RefreshCw size={16} /> Replace Expired
                      </button>
                    ) : (
                      <button
                        className="btn btn-primary"
                        disabled={med.takenToday}
                        onClick={() => onTakeDose(med)}
                      >
                        <CheckCircle2 size={16} />
                        {med.takenToday ? 'Logged' : 'Mark Taken'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Doorstep Delivery & Refill */}
      <div>
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Truck size={22} color="#0f766e" />
                Doorstep Medicine Delivery
              </h2>
              <p className="card-subtitle">
                Zero-delay fulfillment to {patient.location}
              </p>
            </div>
          </div>

          {patient.deliveries.length === 0 ? (
            <div
              style={{
                padding: '18px',
                borderRadius: 12,
                background: '#f8fafc',
                border: '1px dashed #cbd5e1',
                textAlign: 'center',
                color: '#475569',
                fontSize: '0.88rem',
              }}
            >
              No active deliveries right now. Click “Order Refill” on any low-stock or expired medicine below.
            </div>
          ) : (
            patient.deliveries.map((del) => (
              <div key={del.id} className="delivery-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{del.medicine}</div>
                    <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>
                      {del.pharmacy} • {del.orderedBy}
                    </div>
                  </div>
                  <span className="badge teal">{del.eta}</span>
                </div>

                <div className="stepper">
                  {DELIVERY_STEPS.map((label, idx) => (
                    <div
                      key={label}
                      className={`step-node ${idx + 1 <= del.step ? 'done' : ''}`}
                    >
                      <div className="step-bar" />
                      {label}
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                    Order {del.id} • {del.timestamp}
                  </span>
                  {del.step < 4 && (
                    <button
                      className="btn btn-outline"
                      style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                      onClick={() => onAdvanceDelivery(del.id)}
                    >
                      <PackageCheck size={14} /> Advance Live Status
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          <div style={{ marginTop: 16 }}>
            <h3 style={{ fontSize: '0.92rem', marginBottom: 10 }}>
              Low-Stock & Expired Quick Refill
            </h3>
            <div className="med-list">
              {patient.medications
                .filter((m) => m.lowStock || isExpired(m.expiryDate))
                .map((med) => (
                  <div
                    key={med.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: isExpired(med.expiryDate) ? '#fef2f2' : '#fffbeb',
                      border: `1px solid ${isExpired(med.expiryDate) ? '#fecaca' : '#fde68a'}`,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{med.name}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        {med.remainingLabel}
                      </div>
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                      onClick={() => onOrderRefill(med, 'Instant Patient Doorstep Refill')}
                    >
                      Order Refill
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
