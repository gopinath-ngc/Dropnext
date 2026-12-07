import { useCallback, useEffect, useState } from 'react';

export interface StorageEstimateState {
  supported: boolean;
  loading: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  availableBytes: number | null;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Queries real browser StorageManager quota when available.
 * Never fabricates disk availability when unsupported by the browser.
 */
export function useStorageEstimate(): StorageEstimateState {
  const supported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.storage) &&
    typeof navigator.storage.estimate === 'function';

  const [loading, setLoading] = useState<boolean>(supported);
  const [usageBytes, setUsageBytes] = useState<number | null>(null);
  const [quotaBytes, setQuotaBytes] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supported) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const estimate = await navigator.storage.estimate();
      setUsageBytes(typeof estimate.usage === 'number' ? estimate.usage : null);
      setQuotaBytes(typeof estimate.quota === 'number' ? estimate.quota : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to query browser storage quota.');
    } finally {
      setLoading(false);
    }
  }, [supported]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const availableBytes =
    quotaBytes !== null && usageBytes !== null ? Math.max(0, quotaBytes - usageBytes) : null;

  return {
    supported,
    loading,
    usageBytes,
    quotaBytes,
    availableBytes,
    error,
    refresh,
  };
}
