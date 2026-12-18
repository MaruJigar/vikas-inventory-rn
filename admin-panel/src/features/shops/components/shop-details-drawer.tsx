import { ShopDto } from '@/types/api/shop.types';
import { formatDate } from '@/lib/utils';
import { getImageUrl } from '@/lib/utils/image';
import { ShopStatusBadge } from './shop-status-badge';
import Image from 'next/image';
import { EntityFormDrawer } from '@/components/shared/EntityFormDrawer';

type ShopWithRelations = ShopDto & {
  distributor?: { business_name: string };
  created_by_salesman?: { full_name: string };
  created_by_user?: { full_name: string };
};

interface ShopDetailsDrawerProps {
  shop: ShopDto | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ShopDetailsDrawer({ shop, isOpen, onClose }: ShopDetailsDrawerProps) {
  if (!shop) return null;

  const cityName = typeof shop.city === 'object' && shop.city ? (shop.city as any).name : shop.city;
  const stateName = typeof shop.state === 'object' && shop.state ? (shop.state as any).name : shop.state;

  return (
    <EntityFormDrawer
      title="Shop Details"
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width="md"
    >
      <div className="space-y-8 mt-4">
        {/* Verification Status */}
        <div>
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4 border-b pb-2">Verification</h3>
          <div className="flex items-start gap-4">
            <div className="relative h-24 w-24 overflow-hidden rounded-lg border bg-muted flex-shrink-0">
              {shop.verification_photo_url ? (
                <Image
                  src={getImageUrl(shop.verification_photo_url)}
                  alt={shop.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">No Image</div>
              )}
            </div>
            <div className="space-y-2 pt-2">
              <div>
                <div className="text-sm font-medium text-muted-foreground">Status</div>
                <ShopStatusBadge status={shop.verification_status} className="mt-1" />
              </div>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div>
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4 border-b pb-2">Basic Information</h3>
          <div className="grid grid-cols-2 gap-y-4 gap-x-6">
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Shop Name</div>
              <div className="text-sm text-foreground font-medium">{shop.name}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Owner Name</div>
              <div className="text-sm text-foreground">{shop.owner_name || '-'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Mobile</div>
              <div className="text-sm text-foreground">{shop.phone}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">GST Number</div>
              <div className="text-sm text-foreground">{shop.gst_number || '-'}</div>
            </div>
            <div className="col-span-2">
              <div className="text-sm font-medium text-muted-foreground mb-1">Address</div>
              <div className="text-sm text-foreground">
                {[shop.address, cityName, stateName].filter(Boolean).join(', ') || '-'}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-sm font-medium text-muted-foreground mb-1">Location</div>
              <div className="text-sm text-foreground">
                {shop.maps_link ? (
                  <a href={shop.maps_link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    View Map
                  </a>
                ) : (
                  '-'
                )}
              </div>
            </div>
          </div>
        </div>



        {/* Ownership */}
        <div>
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4 border-b pb-2">Ownership</h3>
          <div className="grid grid-cols-2 gap-y-4 gap-x-6">
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Distributor</div>
              <div className="text-sm text-foreground break-all">{(shop as ShopWithRelations).distributor?.business_name || shop.distributor_id || '-'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">
                {(shop as ShopWithRelations).created_by_salesman?.full_name ? 'Created By Salesman' : 'Created By Admin'}
              </div>
              <div className="text-sm text-foreground break-all">
                {(shop as ShopWithRelations).created_by_salesman?.full_name || (shop as ShopWithRelations).created_by_user?.full_name || 'Admin'}
              </div>
            </div>
          </div>
        </div>

        {/* Audit */}
        <div>
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4 border-b pb-2">Audit</h3>
          <div className="grid grid-cols-2 gap-y-4 gap-x-6">
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Created At</div>
              <div className="text-sm text-foreground">{shop.created_at ? formatDate(shop.created_at) : '-'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">Updated At</div>
              <div className="text-sm text-foreground">{shop.updated_at ? formatDate(shop.updated_at) : '-'}</div>
            </div>
          </div>
        </div>
      </div>
    </EntityFormDrawer>
  );
}
