/** QXL Diagnostics medical team, as used in review bylines and schema. */
import raw from '../../data/doctors.json';

export type DoctorId = 'muruda' | 'rout' | 'pillai' | 'naveen' | 'suhas';

export interface Doctor {
  id: DoctorId;
  name: string;
  credentials: string;
  role: string;
  path: string;
  specialty: string;
  knowsAbout: string[];
  departments: string[];
}

const data = raw as { approver: DoctorId; doctors: Record<DoctorId, Doctor> };

export const DOCTORS: Record<DoctorId, Doctor> = data.doctors;
export const APPROVER_ID: DoctorId = data.approver;

export function isDoctorId(value: string): value is DoctorId {
  return Object.prototype.hasOwnProperty.call(DOCTORS, value);
}

export function doctor(id: DoctorId): Doctor {
  const d = DOCTORS[id];
  if (!d) throw new Error(`Unknown doctor id: ${id}`);
  return d;
}

/** "Dr. Ajitha Pillai, MD (Microbiology), Senior Consultant Microbiologist" */
export function doctorLine(d: Doctor): string {
  return `${d.name}, ${d.credentials}, ${d.role}`;
}

/**
 * Split "MD (Pathology), PDF (Neuropathology, NIMHANS)" into separate qualifications,
 * ignoring commas inside brackets.
 */
export function splitCredentials(credentials: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of credentials) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}
