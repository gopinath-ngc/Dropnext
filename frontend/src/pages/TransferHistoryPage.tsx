import React, { useMemo, useState } from 'react';
import { History, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useTransferContext } from '@/context/TransferContext';
import { formatBytes, formatDateTime, formatDurationSeconds, formatSpeedBps } from '@/utils/format';

type HistoryFilter = 'all' | 'sent' | 'received' | 'completed' | 'failed' | 'cancelled';

const FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sent', label: 'Sent' },
  { id: 'received', label: 'Received' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export const TransferHistoryPage: React.FC = () => {
  const { history, clearHistory } = useTransferContext();
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'sent' || filter === 'received') return item.role === filter;
      return item.status === filter;
    });
  }, [filter, history]);

  return (
    <AppLayout
      title="Transfer History"
      subtitle="Stored strictly locally on this device. Never uploaded to any cloud service."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filter === f.id
                    ? 'border-dn-blue bg-dn-blue text-white'
                    : 'border-dn-border bg-white text-dn-ink hover:bg-dn-bg'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {history.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5 text-dn-error" />}
              onClick={clearHistory}
            >
              Clear Local History
            </Button>
          )}
        </div>

        {filtered.length === 0 ? (
          <Card padding="lg" className="text-center">
            <History className="mx-auto h-10 w-10 text-dn-muted/60" />
            <h2 className="mt-3 font-heading text-base font-bold text-dn-navy">
              No transfers in this view
            </h2>
            <p className="mt-1 text-sm text-dn-muted">
              Completed, failed, and cancelled transfers appear here automatically.
            </p>
          </Card>
        ) : (
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-dn-border/70">
              {filtered.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        entry.role === 'sent'
                          ? 'bg-dn-blue/10 text-dn-blue'
                          : 'bg-dn-purple/10 text-dn-purple'
                      }`}
                    >
                      {entry.role === 'sent' ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dn-navy">
                        {entry.files.length === 1
                          ? entry.files[0].name
                          : `${entry.files[0]?.name ?? 'Files'} (+${entry.files.length - 1} more)`}
                      </p>
                      <p className="mt-0.5 text-xs text-dn-muted">
                        {entry.role === 'sent' ? 'To' : 'From'} {entry.peerDeviceName} ·{' '}
                        {formatDateTime(entry.timestamp)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-semibold text-dn-navy">
                      {formatBytes(entry.totalBytes)}
                    </span>
                    {entry.durationSeconds > 0 && (
                      <span className="text-dn-muted">
                        {formatDurationSeconds(entry.durationSeconds)} ·{' '}
                        {formatSpeedBps(entry.averageSpeedBps)}
                      </span>
                    )}
                    <Badge
                      tone={
                        entry.status === 'completed'
                          ? 'success'
                          : entry.status === 'cancelled'
                            ? 'warning'
                            : 'error'
                      }
                      className="capitalize"
                    >
                      {entry.status}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </AppLayout>
  );
};
