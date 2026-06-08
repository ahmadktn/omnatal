import { useState, useEffect, useCallback } from 'react';
import { getCachedRiskStatus } from '@/db/patientDb';
import { useAuthStore } from '@/store/authStore';
import { RiskStatus } from '@/types';
import { getLatestRisk } from '@/services/riskService';

interface RiskStatusState {
  riskStatus: RiskStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export const useRiskStatus = (): RiskStatusState => {
  const { user } = useAuthStore();
  const [riskStatus, setRiskStatus] =
    useState<RiskStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const patientId = user?.id ?? '';

  const fetchRisk = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError(null);

    try {
      const data = await getLatestRisk();
      if (data) {
        setRiskStatus({
          level: data.level,
          summary: data.explanation || data.summary,
          factors: data.trigger_sources || data.factors || [],
          timestamp: data.created_at || data.timestamp || new Date().toISOString(),
          lastUpdated: data.created_at || data.last_updated || data.lastUpdated || 'Just now',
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
  }, [patientId]);

  useEffect(() => {
    fetchRisk();
  }, [fetchRisk]);

  return { riskStatus, loading, error, refresh: fetchRisk };
};
