import { useState, useEffect, useCallback } from 'react';
import { getCachedRiskStatus, saveRiskStatus } 
  from '@/db/patientDb';
import { useAuthStore } from '@/store/authStore';
import { RiskStatus } from '@/types';

interface RiskStatusState {
  riskStatus: RiskStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export const useRiskStatus = (): RiskStatusState => {
  const { user, token } = useAuthStore();
  const [riskStatus, setRiskStatus] =
    useState<RiskStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const patientId = user?.id ?? '';
  const BASE_URL = process.env.EXPO_PUBLIC_API_URL
    ?? 'http://localhost:8000/api/v1';

  const fetchRisk = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError(null);

    try {
      // Try API first
      const response = await fetch(
        `${BASE_URL}/patient/risk/current`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        await saveRiskStatus(patientId, data);
        setRiskStatus({
          level: data.level,
          summary: data.summary,
          factors: data.factors ?? [],
          timestamp: data.timestamp,
          lastUpdated: data.last_updated,
        });
      } else {
        throw new Error('API error');
      }
    } catch {
      // Fall back to SQLite cache
      const cached = await getCachedRiskStatus(patientId);
      if (cached) {
        setRiskStatus(cached);
      } else {
        setError('Unable to load risk status');
      }
    } finally {
      setLoading(false);
    }
  }, [patientId, token, BASE_URL]);

  useEffect(() => {
    fetchRisk();
  }, [fetchRisk]);

  return { riskStatus, loading, error, refresh: fetchRisk };
};
