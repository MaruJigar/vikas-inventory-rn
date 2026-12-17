'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { DataTable } from '@/components/data-table/DataTable';
import { useDataTable } from '@/hooks/table/useDataTable';
import { useDebounce } from '@/hooks/useDebounce';
import { useAuditLogsQuery } from '@/features/audit-logs/hooks';
import { auditLogsService } from '@/features/audit-logs/services';
import { getAuditLogsColumns } from '@/features/audit-logs/audit-logs-columns';
import { AuditLogDto } from '@/features/audit-logs/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';
import { Download, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

function AuditLogsContent() {
  const {
    queryState,
    isPending,
    setPage,
    setLimit,
    setSearch,
    setFilter,
    toggleSort,
    resetFilters,
  } = useDataTable();

  const [localAction, setLocalAction] = useState((queryState.action as string) || '');
  const [localEntityType, setLocalEntityType] = useState((queryState.entity_type as string) || '');
  const [localIp, setLocalIp] = useState((queryState.ip_address as string) || '');
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);
  const [exporting, setExporting] = useState(false);

  const debouncedAction = useDebounce(localAction, 350);
  const debouncedEntityType = useDebounce(localEntityType, 350);
  const debouncedIp = useDebounce(localIp, 350);

  useEffect(() => {
    setLocalAction((queryState.action as string) || '');
  }, [queryState.action]);

  useEffect(() => {
    setLocalEntityType((queryState.entity_type as string) || '');
  }, [queryState.entity_type]);

  useEffect(() => {
    setLocalIp((queryState.ip_address as string) || '');
  }, [queryState.ip_address]);

  useEffect(() => {
    const next = debouncedAction.trim() || undefined;
    if (next !== (queryState.action as string | undefined)) {
      setFilter('action', next);
    }
  }, [debouncedAction, queryState.action, setFilter]);

  useEffect(() => {
    const next = debouncedEntityType.trim() || undefined;
    if (next !== (queryState.entity_type as string | undefined)) {
      setFilter('entity_type', next);
    }
  }, [debouncedEntityType, queryState.entity_type, setFilter]);

  useEffect(() => {
    const next = debouncedIp.trim() || undefined;
    if (next !== (queryState.ip_address as string | undefined)) {
      setFilter('ip_address', next);
    }
  }, [debouncedIp, queryState.ip_address, setFilter]);

  const apiParams = useMemo(() => {
    const startDate =
      typeof queryState.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(queryState.startDate)
        ? new Date(`${queryState.startDate}T00:00:00.000+05:30`).toISOString()
        : undefined;
    const endDate =
      typeof queryState.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(queryState.endDate)
        ? new Date(`${queryState.endDate}T23:59:59.999+05:30`).toISOString()
        : undefined;

    return {
      page: queryState.page || 1,
      limit: queryState.limit || 10,
      ...(queryState.search ? { search: queryState.search } : {}),
      ...(queryState.action ? { action: String(queryState.action) } : {}),
      ...(queryState.entity_type ? { entity_type: String(queryState.entity_type) } : {}),
      ...(queryState.ip_address ? { ip_address: String(queryState.ip_address) } : {}),
      ...(queryState.sortBy ? { sortBy: queryState.sortBy } : {}),
      ...(queryState.sortOrder ? { sortOrder: queryState.sortOrder.toUpperCase() as 'ASC' | 'DESC' } : {}),
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    };
  }, [queryState]);

  const { data, isLoading, isFetching, isError, error, refetch } = useAuditLogsQuery(apiParams);

  const handleExport = async () => {
    try {
      setExporting(true);
      await auditLogsService.exportCsv(apiParams);
      toast.success('Audit logs exported successfully.');
    } catch {
      toast.error('Failed to export audit logs. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const columns = useMemo(
    () =>
      getAuditLogsColumns({
        onViewDetails: (log) => setSelectedLog(log),
        sortBy: queryState.sortBy || 'created_at',
        sortOrder: queryState.sortOrder || 'desc',
        onSort: (field) => toggleSort(field, field === 'created_at' ? 'desc' : 'asc'),
      }),
    [queryState.sortBy, queryState.sortOrder, toggleSort]
  );

  const hasActiveFilters = Boolean(
    queryState.search ||
      queryState.action ||
      queryState.entity_type ||
      queryState.ip_address ||
      queryState.startDate ||
      queryState.endDate ||
      queryState.sortBy ||
      queryState.sortOrder
  );

  return (
    <AppLayout>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-indigo-600" />
              <h1 className="text-lg font-semibold tracking-tight">
                System Audit &amp; Security Logs
              </h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Report 1.1: Complete tamper-evident log of platform operations and security events.
            </p>
          </div>
          <Button size="sm" className="h-8 text-xs" onClick={handleExport} disabled={exporting || isLoading}>
            <Download className="w-3.5 h-3.5 mr-1.5" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={data as any}
          isLoading={isLoading || isPending}
          isFetching={isFetching}
          isError={isError}
          error={error as Error | null}
          onRetry={refetch}
          onRefresh={refetch}
          searchQuery={queryState.search || ''}
          onSearchChange={setSearch}
          searchPlaceholder="Search action, entity, IP..."
          filters={
            <>
              <Input
                placeholder="Action (e.g. CREATE, LOGIN)"
                value={localAction}
                onChange={(e) => setLocalAction(e.target.value)}
                className="h-8 w-[160px] bg-background text-xs"
                aria-label="Filter by action"
              />
              <Input
                placeholder="Entity type (e.g. Order)"
                value={localEntityType}
                onChange={(e) => setLocalEntityType(e.target.value)}
                className="h-8 w-[160px] bg-background text-xs"
                aria-label="Filter by entity type"
              />
            </>
          }
          moreFilters={
            <>
              <Input
                placeholder="IP address"
                value={localIp}
                onChange={(e) => setLocalIp(e.target.value)}
                className="h-8 w-[140px] bg-background font-mono text-xs"
                aria-label="Filter by IP address"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Date:</span>
                <Input
                  type="date"
                  aria-label="Start Date"
                  value={(queryState.startDate as string) || ''}
                  onChange={(e) => setFilter('startDate', e.target.value || undefined)}
                  className="h-8 w-auto bg-background text-xs"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  aria-label="End Date"
                  value={(queryState.endDate as string) || ''}
                  onChange={(e) => setFilter('endDate', e.target.value || undefined)}
                  className="h-8 w-auto bg-background text-xs"
                />
              </div>
            </>
          }
          moreFiltersCount={
            [queryState.ip_address, queryState.startDate, queryState.endDate].filter(Boolean).length
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={() => {
            setLocalAction('');
            setLocalEntityType('');
            setLocalIp('');
            resetFilters();
          }}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />

        <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
          <DialogContent className="max-w-lg" showCloseButton>
            <DialogHeader>
              <DialogTitle>Audit Event Details</DialogTitle>
              <DialogDescription>
                {selectedLog ? `${selectedLog.action} • ${selectedLog.entity_type}` : ''}
              </DialogDescription>
            </DialogHeader>
            {selectedLog && (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 bg-muted/30">
                  <div>
                    <div className="text-xs text-muted-foreground">Timestamp (IST)</div>
                    <div className="font-mono text-xs mt-0.5">{formatDate(selectedLog.created_at)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Actor Role</div>
                    <div className="font-medium mt-0.5">{selectedLog.actor_role || '—'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Entity ID</div>
                    <div className="font-mono text-xs break-all mt-0.5">{selectedLog.entity_id || '—'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">IP Address</div>
                    <div className="font-mono text-xs mt-0.5">{selectedLog.ip_address || '—'}</div>
                  </div>
                </div>
                {selectedLog.user_agent && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground mb-1">User Agent</div>
                    <div className="text-xs font-mono rounded-md border p-2 bg-muted/20 break-all">
                      {selectedLog.user_agent}
                    </div>
                  </div>
                )}
                {selectedLog.metadata && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground mb-1">Metadata</div>
                    <pre className="text-xs font-mono rounded-md border p-3 bg-muted/20 overflow-x-auto max-h-60">
                      {JSON.stringify(selectedLog.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}

export default function AuditLogsPage() {
  return (
    <RoleGuard allowedRoles={PERMISSIONS.AUDIT_LOGS_VIEW} requiredPermission="audit_logs:view">
      <Suspense
        fallback={
          <AppLayout>
            <div className="space-y-4 p-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-64 w-full rounded-lg" />
            </div>
          </AppLayout>
        }
      >
        <AuditLogsContent />
      </Suspense>
    </RoleGuard>
  );
}
