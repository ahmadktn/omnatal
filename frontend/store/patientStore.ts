// store/patientStore.ts

import { create } from 'zustand';
import { RiskStatus, BPScanResult, AnemiaScanResult, CheckIn, TimelineEvent } from '@/types';

interface PatientState {
  riskStatus: RiskStatus | null;
  bpHistory: BPScanResult[];
  anemiaHistory: AnemiaScanResult[];
  checkIns: CheckIn[];
  timelineEvents: TimelineEvent[];
  unreadNotifications: number;

  // Actions
  setRiskStatus: (status: RiskStatus) => void;
  addBPResult: (result: BPScanResult) => void;
  addAnemiaResult: (result: AnemiaScanResult) => void;
  addCheckIn: (checkIn: CheckIn) => void;
  setTimelineEvents: (events: TimelineEvent[]) => void;
  setUnreadNotifications: (count: number) => void;
}

export const usePatientStore = create<PatientState>((set) => ({
  riskStatus: null,
  bpHistory: [],
  anemiaHistory: [],
  checkIns: [],
  timelineEvents: [],
  unreadNotifications: 2,

  setRiskStatus: (status) => set({ riskStatus: status }),

  addBPResult: (result) =>
    set((state) => ({ bpHistory: [result, ...state.bpHistory] })),

  addAnemiaResult: (result) =>
    set((state) => ({ anemiaHistory: [result, ...state.anemiaHistory] })),

  addCheckIn: (checkIn) =>
    set((state) => ({ checkIns: [checkIn, ...state.checkIns] })),

  setTimelineEvents: (events) => set({ timelineEvents: events }),

  setUnreadNotifications: (count) => set({ unreadNotifications: count }),
}));