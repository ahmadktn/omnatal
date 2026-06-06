// store/chwStore.ts

import { create } from 'zustand';
import { PatientSummary, ClinicalReading } from '@/types';

interface CHWState {
  patients: PatientSummary[];
  selectedPatientId: string | null;
  alerts: number;

  // Actions
  setPatients: (patients: PatientSummary[]) => void;
  setSelectedPatient: (id: string) => void;
  addClinicalReading: (reading: ClinicalReading) => void;
  setAlerts: (count: number) => void;
}

export const useCHWStore = create<CHWState>((set) => ({
  patients: [],
  selectedPatientId: null,
  alerts: 3,

  setPatients: (patients) => set({ patients }),
  setSelectedPatient: (id) => set({ selectedPatientId: id }),
  addClinicalReading: (_reading) => set((state) => state),
  setAlerts: (count) => set({ alerts: count }),
}));