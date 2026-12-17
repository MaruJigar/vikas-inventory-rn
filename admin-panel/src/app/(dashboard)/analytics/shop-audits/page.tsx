'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import {
  useDuplicateAuditQuery,
  useVerificationAuditQuery,
} from '@/hooks/analytics/useReportQueries';
import {
  ArrowLeft,
  Store,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  MapPin,
  Hash,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ReportExportButton } from '@/components/reporting/ReportExportButton';
import { DataTable } from '@/components/data-table/DataTable';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { DataTableError } from '@/components/data-table/DataTableError';
import { formatDate } from '@/lib/utils';

interface GstClusterShop {
  name: string;
  ownerName?: string;
}

interface GstClusterRow {
  gstNumber: string;
  duplicateCount: number;
  shops?: GstClusterShop[];
}

interface GpsClusterRow {
  shop1Name: string;
  shop2Name: string;
  distanceMeters?: number;
}

interface VerificationShopRow {
  name: string;
  ownerName?: string;
  phone?: string;
  hasPhoto?: boolean;
  hasGps?: boolean;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
}

export default function ShopAuditsPage() {
  const [tab, setTab] = useState<'duplicates' | 'verification'>('duplicates');
  const [photoFilter, setPhotoFilter] = useState<'ALL' | 'UPLOADED' | 'MISSING'>('ALL');

  const duplicatesQuery = useDuplicateAuditQuery({ enabled: tab === 'duplicates' });
  const verificationQuery = useVerificationAuditQuery({ enabled: tab === 'verification' });

  const activeQuery = tab === 'duplicates' ? duplicatesQuery : verificationQuery;
  const dupData = duplicatesQuery.data;
  const verData = verificationQuery.data;

  const gstColumns = useMemo<ColumnDef<GstClusterRow>[]>(
    () => [
      {
        accessorKey: 'gstNumber',
        header: ({ column }) => <DataTableColumnHeader title="GST Number" column={column} />,
        cell: ({ row }) => (
          <span className="font-mono font-semibold text-xs">{row.original.gstNumber || '—'}</span>
        ),
      },
      {
        accessorKey: 'duplicateCount',
        header: ({ column }) => <DataTableColumnHeader title="Cluster Count" column={column} align="right" />,
        cell: ({ row }) => (
          <div className="text-right font-semibold text-rose-600">
            {row.original.duplicateCount || 0} shops
          </div>
        ),
      },
      {
        id: 'shops',
        accessorFn: (row) =>
          row.shops?.map((s) => `${s.name} (${s.ownerName || ''})`).join(', ') || '',
        header: 'Shops in Cluster',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.shops?.map((s) => `${s.name} (${s.ownerName || '—'})`).join(' · ') || '—'}
          </span>
        ),
      },
    ],
    []
  );

  const gpsColumns = useMemo<ColumnDef<GpsClusterRow>[]>(
    () => [
      {
        accessorKey: 'shop1Name',
        header: ({ column }) => <DataTableColumnHeader title="Reference Shop" column={column} />,
        cell: ({ row }) => <span className="font-medium">{row.original.shop1Name || '—'}</span>,
      },
      {
        accessorKey: 'shop2Name',
        header: ({ column }) => <DataTableColumnHeader title="Conflicting Nearby Shop" column={column} />,
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.shop2Name || '—'}</span>,
      },
      {
        accessorKey: 'distanceMeters',
        header: ({ column }) => (
          <DataTableColumnHeader title="Distance (m)" column={column} align="right" />
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-xs font-semibold text-rose-600">
            {row.original.distanceMeters ?? 0}m
          </div>
        ),
      },
    ],
    []
  );

  const verColumns = useMemo<ColumnDef<VerificationShopRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => <DataTableColumnHeader title="Shop Name" column={column} />,
        cell: ({ row }) => <span className="font-medium">{row.original.name || '—'}</span>,
      },
      {
        accessorKey: 'ownerName',
        header: ({ column }) => <DataTableColumnHeader title="Owner" column={column} />,
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.ownerName || '—'}</span>,
      },
      {
        accessorKey: 'phone',
        header: 'Phone',
        cell: ({ row }) => (
          <span className="text-xs font-mono text-muted-foreground">{row.original.phone || '—'}</span>
        ),
      },
      {
        accessorKey: 'hasPhoto',
        header: ({ column }) => <DataTableColumnHeader title="Visiting Card Photo" column={column} />,
        cell: ({ row }) =>
          row.original.hasPhoto ? (
            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1">
              <CheckCircle className="w-3 h-3" /> Uploaded
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 gap-1">
              <AlertTriangle className="w-3 h-3" /> Missing
            </Badge>
          ),
      },
      {
        id: 'gps',
        accessorFn: (row) => (row.hasGps ? 'Yes' : 'No'),
        header: ({ column }) => <DataTableColumnHeader title="GPS Captured" column={column} />,
        cell: ({ row }) =>
          row.original.hasGps ? (
            <span className="text-xs text-blue-600 font-mono">
              {row.original.latitude?.toFixed(4)}, {row.original.longitude?.toFixed(4)}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: 'createdAt',
        header: ({ column }) => <DataTableColumnHeader title="Created On (IST)" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDate(row.original.createdAt)}
          </span>
        ),
      },
    ],
    []
  );

  const filteredVerShops = useMemo<VerificationShopRow[]>(() => {
    const shops: VerificationShopRow[] = Array.isArray(verData?.shops) ? verData.shops : [];
    if (photoFilter === 'UPLOADED') return shops.filter((s) => Boolean(s.hasPhoto));
    if (photoFilter === 'MISSING') return shops.filter((s) => !s.hasPhoto);
    return shops;
  }, [verData, photoFilter]);

  return (
    <RoleGuard allowedRoles={PERMISSIONS.MANUFACTURERS_VIEW} requiredPermission="analytics:view">
      <AppLayout>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
            <div className="flex items-center space-x-4">
              <Link href="/analytics" className="text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <Store className="w-6 h-6 text-amber-600" />
                  <h1 className="text-lg font-semibold tracking-tight">
                    Shop Duplicate &amp; Verification Audit
                  </h1>
                </div>
                <p className="text-xs text-muted-foreground">
                  Report 1.4: GST number matches, GPS proximity clusters, and visiting-card photo verification audit.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => activeQuery.refetch()}
                disabled={activeQuery.isFetching}
              >
                <RefreshCw className={`w-4 h-4 mr-1.5 ${activeQuery.isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              {tab === 'duplicates' ? (
                <ReportExportButton
                  data={(dupData?.gstClusters || []) as GstClusterRow[]}
                  columns={[
                    { header: 'GST Number', accessor: (r: GstClusterRow) => r.gstNumber },
                    { header: 'Duplicate Count', accessor: (r: GstClusterRow) => r.duplicateCount },
                    {
                      header: 'Shops in Cluster',
                      accessor: (r: GstClusterRow) => r.shops?.map((s) => s.name).join('; ') || '',
                    },
                  ]}
                  filename={'shop-duplicate-gst-clusters-' + new Date().toISOString().split('T')[0]}
                  disabled={duplicatesQuery.isLoading || !dupData?.gstClusters?.length}
                  label="Export GST Duplicates CSV"
                />
              ) : (
                <ReportExportButton
                  data={(verData?.shops || []) as VerificationShopRow[]}
                  columns={[
                    { header: 'Shop Name', accessor: (r: VerificationShopRow) => r.name },
                    { header: 'Owner Name', accessor: (r: VerificationShopRow) => r.ownerName ?? '' },
                    { header: 'Phone', accessor: (r: VerificationShopRow) => r.phone ?? '' },
                    { header: 'Has Visiting Card Photo', accessor: (r: VerificationShopRow) => (r.hasPhoto ? 'YES' : 'NO') },
                    { header: 'Has GPS', accessor: (r: VerificationShopRow) => (r.hasGps ? 'YES' : 'NO') },
                    { header: 'Latitude', accessor: (r: VerificationShopRow) => r.latitude ?? '' },
                    { header: 'Longitude', accessor: (r: VerificationShopRow) => r.longitude ?? '' },
                    { header: 'Created At (IST)', accessor: (r: VerificationShopRow) => formatDate(r.createdAt) },
                  ]}
                  filename={'shop-verification-audit-' + new Date().toISOString().split('T')[0]}
                  disabled={verificationQuery.isLoading || !verData?.shops?.length}
                  label="Export KYC Audit CSV"
                />
              )}
            </div>
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab((v as typeof tab) || 'duplicates')}>
            <TabsList>
              <TabsTrigger value="duplicates">Duplicate Clusters (GST &amp; GPS)</TabsTrigger>
              <TabsTrigger value="verification">Photo &amp; KYC Verification Audit</TabsTrigger>
            </TabsList>

            <TabsContent value="duplicates" className="space-y-6 mt-4">
              {duplicatesQuery.isError ? (
                <DataTableError
                  error={duplicatesQuery.error as Error}
                  onRetry={() => duplicatesQuery.refetch()}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        GST Duplicate Clusters
                      </div>
                      <div className="text-2xl font-bold mt-1">
                        {dupData?.summary?.gstDuplicateClusters || 0}
                      </div>
                      <div className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                        <Hash className="w-3.5 h-3.5" /> Identical tax IDs across shops
                      </div>
                    </div>

                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        GPS Proximity Clusters
                      </div>
                      <div className="text-2xl font-bold mt-1">
                        {dupData?.summary?.gpsProximityClusters || 0}
                      </div>
                      <div className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> Within 100 meters of another shop
                      </div>
                    </div>

                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        Total Flagged Shops
                      </div>
                      <div className="text-2xl font-bold text-rose-600 mt-1">
                        {dupData?.summary?.totalFlaggedShops || 0}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">Requires supervisor review</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> GST Duplicate Clusters
                    </h2>
                    <DataTable
                      columns={gstColumns}
                      data={dupData?.gstClusters || []}
                      clientSide
                      isLoading={duplicatesQuery.isLoading}
                      isFetching={duplicatesQuery.isFetching}
                      searchPlaceholder="Search GST number or shop..."
                      emptyMessage="Zero GST duplicates found."
                    />
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-600" /> GPS Radius Proximity Clusters (&le; 100m)
                    </h2>
                    <DataTable
                      columns={gpsColumns}
                      data={dupData?.gpsClusters || []}
                      clientSide
                      isLoading={duplicatesQuery.isLoading}
                      isFetching={duplicatesQuery.isFetching}
                      searchPlaceholder="Search conflicting shops..."
                      emptyMessage="Zero geographic clusters detected within 100 meters."
                    />
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="verification" className="space-y-6 mt-4">
              {verificationQuery.isError ? (
                <DataTableError
                  error={verificationQuery.error as Error}
                  onRetry={() => verificationQuery.refetch()}
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        Total Shops Audited
                      </div>
                      <div className="text-2xl font-bold mt-1">
                        {verData?.summary?.totalShops || 0}
                      </div>
                    </div>

                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        With Visiting Card
                      </div>
                      <div className="text-2xl font-bold text-emerald-600 mt-1">
                        {verData?.summary?.withPhoto || 0}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {verData?.summary?.photoCompliancePercentage || 0}% compliance
                      </div>
                    </div>

                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        Missing Photo
                      </div>
                      <div className="text-2xl font-bold text-rose-600 mt-1">
                        {verData?.summary?.missingPhoto || 0}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Unverified visiting cards
                      </div>
                    </div>

                    <div className="p-4 bg-card border rounded-lg shadow-xs">
                      <div className="text-xs text-muted-foreground font-medium uppercase">
                        GPS Verified
                      </div>
                      <div className="text-2xl font-bold text-blue-600 mt-1">
                        {verData?.summary?.withGps || 0}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">Coordinates locked</div>
                    </div>
                  </div>

                  <DataTable
                    columns={verColumns}
                    data={filteredVerShops}
                    clientSide
                    isLoading={verificationQuery.isLoading}
                    isFetching={verificationQuery.isFetching}
                    searchPlaceholder="Search shop, owner, phone..."
                    filters={
                      <Select
                        value={photoFilter}
                        onValueChange={(val) =>
                          setPhotoFilter((val as typeof photoFilter) || 'ALL')
                        }
                      >
                        <SelectTrigger className="h-9 w-[170px] bg-background">
                          <SelectValue placeholder="All Photo Status">
                            {photoFilter === 'UPLOADED'
                              ? 'Photo: Uploaded'
                              : photoFilter === 'MISSING'
                                ? 'Photo: Missing'
                                : 'Photo: All'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Photo: All</SelectItem>
                          <SelectItem value="UPLOADED">Photo: Uploaded</SelectItem>
                          <SelectItem value="MISSING">Photo: Missing</SelectItem>
                        </SelectContent>
                      </Select>
                    }
                    hasActiveFilters={photoFilter !== 'ALL'}
                    onResetFilters={() => setPhotoFilter('ALL')}
                    emptyMessage="No shops found."
                  />
                </>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </AppLayout>
    </RoleGuard>
  );
}
