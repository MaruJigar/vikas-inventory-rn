import { EntityFormDrawer } from '@/components/shared/EntityFormDrawer';
import { DistributorDto } from '@/types/api/distributor.types';
import { formatDate } from '@/lib/utils';
import { MapPin, Phone, Mail, FileText, User, Building2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { DistributorStatusBadge } from './DistributorStatusBadge';

interface DistributorDetailsDrawerProps {
  distributor: DistributorDto | null;
  isOpen: boolean;
  onClose: () => void;
}

export function DistributorDetailsDrawer({ distributor, isOpen, onClose }: DistributorDetailsDrawerProps) {
  if (!distributor) return null;

  return (
    <EntityFormDrawer
      title="Distributor Details"
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width="md"
    >
      <div className="space-y-8 pb-10 pt-2">
        {/* Header Info */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-2">
            <h2 className="text-lg font-semibold text-foreground leading-tight">
              {distributor.business_name}
            </h2>
            <div className="shrink-0 mt-0.5">
              <DistributorStatusBadge isActive={distributor.is_active} />
            </div>
          </div>
          <div className="flex items-center text-sm text-muted-foreground">
            <span>Added {formatDate(distributor.created_at)}</span>
          </div>
        </div>

        {/* Contact Information */}
        <div className="space-y-4">
          <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wider border-b pb-2">
            Contact Information
          </h3>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Owner Name</p>
                <p className="text-sm text-muted-foreground">{distributor.owner_name || '-'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Phone</p>
                <p className="text-sm text-muted-foreground">{distributor.phone || '-'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Email</p>
                <p className="text-sm text-muted-foreground">{distributor.email || '-'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Business Details */}
        <div className="space-y-4">
          <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wider border-b pb-2">
            Business Details
          </h3>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">Is Internal Distributor</p>
                <div className="mt-1">
                  {distributor.is_internal_distributor ? (
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                      Yes
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-muted/50 text-muted-foreground border-border">
                      No
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">GST Number</p>
                <p className="text-sm text-muted-foreground">{distributor.gst_number || '-'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">Address</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {[
                    distributor.address,
                    distributor.city,
                    distributor.state,
                    distributor.country,
                    distributor.pincode
                  ].filter(Boolean).join(', ') || '-'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </EntityFormDrawer>
  );
}
