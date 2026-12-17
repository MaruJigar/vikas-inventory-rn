import { Suspense } from 'react';
import { InventoryList } from '@/features/inventory/components/InventoryList';
import { InventorySettings } from '@/features/inventory/components/InventorySettings';
import { Metadata } from 'next';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Inventory | Vikas Inventory',
  description: 'Manage your product inventory',
};

export default function InventoryPage() {
  return (
    <AppLayout>
      <RoleGuard allowedRoles={['SUPER_ADMIN', 'MANUFACTURER_ADMIN', 'DISTRIBUTOR_ADMIN']} requiredPermission="inventory:view">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Inventory</h1>
              <p className="text-xs text-muted-foreground">
                View and manage your product stock levels.
              </p>
            </div>
          </div>

          <Tabs defaultValue="stock" className="space-y-6">
            <TabsList>
              <TabsTrigger value="stock">Stock</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="stock" className="space-y-6">
              <Suspense fallback={<Skeleton className="h-72 w-full rounded-lg" />}>
                <InventoryList />
              </Suspense>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <InventorySettings />
            </TabsContent>
          </Tabs>
        </div>
      </RoleGuard>
    </AppLayout>
  );
}
