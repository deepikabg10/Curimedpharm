import { DRUG_CATALOG, DRUG_INTERACTIONS } from '../data/seedData';

export function isExpired(expiryDateStr) {
  if (!expiryDateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  return exp < today;
}

export function daysUntilExpiry(expiryDateStr) {
  if (!expiryDateStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  return Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
}

export function analyzePrescriptionSafety({
  drugName,
  chemical,
  proposedMg,
  dosesPerDay = 1,
  expiryDate,
  patient,
}) {
  const alerts = [];
  const catalogMatch = DRUG_CATALOG.find(
    (d) =>
      d.chemical.toLowerCase() === (chemical || '').toLowerCase() ||
      d.name.toLowerCase() === (drugName || '').toLowerCase()
  );

  const activeChemicals = new Set(
    (patient?.medications || [])
      .filter((m) => !isExpired(m.expiryDate))
      .map((m) => m.chemical.toLowerCase())
  );

  // 1. Expired medication check
  if (isExpired(expiryDate)) {
    alerts.push({
      level: 'CRITICAL',
      category: 'Expired Batch',
      title: 'Expired Capsule / Syrup Batch Detected',
      detail: `Expiry date ${expiryDate} has already passed. Consuming expired medication risks loss of potency or toxic degradation.`,
      recommendation: 'Discard batch immediately and order a fresh doorstep refill.',
    });
  }

  // 2. Two-chemical interaction check
  for (const rule of DRUG_INTERACTIONS) {
    const [a, b] = rule.pair.map((x) => x.toLowerCase());
    const cand = (chemical || '').toLowerCase();
    if (cand === a && activeChemicals.has(b)) {
      alerts.push({
        level: rule.severity,
        category: 'Chemical Interaction',
        title: `${rule.pair[0]} + ${rule.pair[1]}: ${rule.title}`,
        detail: rule.detail,
        recommendation: rule.recommendation,
      });
    } else if (cand === b && activeChemicals.has(a)) {
      alerts.push({
        level: rule.severity,
        category: 'Chemical Interaction',
        title: `${rule.pair[1]} + ${rule.pair[0]}: ${rule.title}`,
        detail: rule.detail,
        recommendation: rule.recommendation,
      });
    }
  }

  // 3. Overdosage / Duplicate chemical check
  const sameChemMeds = (patient?.medications || []).filter(
    (m) => m.chemical.toLowerCase() === (chemical || '').toLowerCase() && !isExpired(m.expiryDate)
  );
  const existingDailyMg = sameChemMeds.reduce(
    (sum, m) => sum + (Number(m.dosageMg) || 0) * Math.max(1, (m.scheduleTimes || []).length),
    0
  );
  const proposedDailyMg = (Number(proposedMg) || 0) * Math.max(1, Number(dosesPerDay) || 1);
  const totalDailyMg = existingDailyMg + proposedDailyMg;
  const maxDaily = catalogMatch?.maxDailyMg || 2000;

  if (sameChemMeds.length > 0) {
    alerts.push({
      level: totalDailyMg > maxDaily ? 'CRITICAL' : 'WARNING',
      category: 'Duplicate Therapy / Overdosage Check',
      title: `Patient already taking ${chemical} (${existingDailyMg} mg/day)`,
      detail: `Adding ${proposedDailyMg} mg/day brings cumulative intake to ${totalDailyMg} mg/day (safe ceiling: ${maxDaily} mg/day).`,
      recommendation:
        totalDailyMg > maxDaily
          ? 'OVERDOSAGE BLOCKED: Do not stack duplicate active ingredients.'
          : 'Verify combined dose is intentional before confirming.',
    });
  } else if (proposedDailyMg > maxDaily) {
    alerts.push({
      level: 'CRITICAL',
      category: 'Overdosage Prevention',
      title: `Proposed ${proposedDailyMg} mg/day exceeds safe daily limit (${maxDaily} mg/day)`,
      detail: 'Single-day cumulative dosage exceeds safe clinical threshold.',
      recommendation: `Reduce dosage to <= ${maxDaily} mg/day.`,
    });
  }

  // 4. Pregnancy safety check
  if (patient?.group === 'Pregnant Women' && catalogMatch && !catalogMatch.pregnancySafe) {
    alerts.push({
      level: 'CRITICAL',
      category: 'Maternal / Fetal Safety',
      title: `${catalogMatch.name} is contraindicated in pregnancy`,
      detail: 'Patient profile indicates 2nd Trimester Pregnancy. This chemical poses maternal/fetal risk.',
      recommendation: 'Select a pregnancy-safe alternative such as Paracetamol or OB-GYN approved therapy.',
    });
  }

  // 5. Allergy check
  for (const allergy of patient?.allergies || []) {
    if (
      allergy.toLowerCase() !== 'none known' &&
      ((drugName || '').toLowerCase().includes(allergy.toLowerCase()) ||
        (chemical || '').toLowerCase().includes(allergy.toLowerCase()))
    ) {
      alerts.push({
        level: 'CRITICAL',
        category: 'Allergy Alert',
        title: `Matches recorded patient allergy: ${allergy}`,
        detail: 'Patient medical record lists an adverse reaction to this class.',
        recommendation: 'Stop prescription and pick a non-cross-reactive medication.',
      });
    }
  }

  const hasCritical = alerts.some((a) => a.level === 'CRITICAL');
  const hasWarning = alerts.some((a) => a.level === 'WARNING');

  return {
    status: hasCritical ? 'CRITICAL_BLOCK' : hasWarning ? 'CAUTION' : 'SAFE',
    alerts,
  };
}
