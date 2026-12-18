'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { PERMISSIONS } from '@/config/permissions';
import { useProductQuery } from '@/hooks/products/useProductQuery';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Package, Calendar, Truck, Factory, FileText } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { getImageUrl } from '@/lib/utils/image';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProductDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { data: productData, isLoading, isError } = useProductQuery(id);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (isLoading) {
    return (
      <RoleGuard allowedRoles={PERMISSIONS.PRODUCTS_VIEW} requiredPermission="products:view">
        <AppLayout>
          <div className="p-6 space-y-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-10 w-10 rounded-md" />
              <div>
                <Skeleton className="h-6 w-48 mb-2" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Skeleton className="h-96 rounded-xl" />
              <div className="md:col-span-2 space-y-6">
                <Skeleton className="h-48 rounded-xl" />
                <Skeleton className="h-48 rounded-xl" />
              </div>
            </div>
          </div>
        </AppLayout>
      </RoleGuard>
    );
  }

  if (isError || !productData) {
    return (
      <RoleGuard allowedRoles={PERMISSIONS.PRODUCTS_VIEW} requiredPermission="products:view">
        <AppLayout>
          <div className="p-6">
            <Button variant="ghost" onClick={() => router.push('/products')} className="mb-4">
              <ChevronLeft className="mr-2 h-4 w-4" /> Back to Products
            </Button>
            <Card className="bg-red-50/50 border-red-100">
              <CardContent className="flex flex-col items-center justify-center p-12">
                <Package className="h-12 w-12 text-red-200 mb-4" />
                <p className="text-red-600 font-medium">Product not found or unavailable</p>
                <p className="text-sm text-red-500/80 mt-1">The product may have been deleted or you don&apos;t have permission to view it.</p>
              </CardContent>
            </Card>
          </div>
        </AppLayout>
      </RoleGuard>
    );
  }

  const product = productData as typeof productData & {
    category?: { name?: string };
    created_at?: string;
    updated_at?: string;
  };

  // Extract images safely from legacy comma-separated strings or arrays
  const images: string[] = [];
  if (product.product_image_url) {
    if (Array.isArray(product.product_image_url)) {
      images.push(...product.product_image_url);
    } else {
      images.push(...product.product_image_url.split(',').map(u => u.trim()).filter(Boolean));
    }
  }

  const activeImage = selectedImage || images[0];
  const imageVersion = (product as { updated_at?: string }).updated_at;

  return (
    <RoleGuard allowedRoles={PERMISSIONS.PRODUCTS_VIEW} requiredPermission="products:view">
      <AppLayout>
        <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{product.name}</h1>
            <p className="text-sm text-muted-foreground">
              SKU: {product.sku || 'N/A'} • HSN: {product.hsn_code || '-'} • {product.category?.name || 'Uncategorized'}
            </p>
          </div>
        </div>
        <Badge variant={product.is_active ? 'default' : 'secondary'} className={product.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}>
          {product.is_active ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Images */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardContent className="p-4">
              <div className="relative aspect-square rounded-lg overflow-hidden bg-muted border">
                {activeImage ? (
                  <Image
                    key={getImageUrl(activeImage, imageVersion)}
                    src={getImageUrl(activeImage, imageVersion)}
                    alt={product.name}
                    fill
                    className="object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-2">
                    <Package className="h-12 w-12 opacity-20" />
                    <span className="text-sm font-medium">No Image Available</span>
                  </div>
                )}
              </div>
              
              {/* Thumbnail Gallery */}
              {images.length > 1 && (
                <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(img)}
                      className={`relative w-16 h-16 rounded-md overflow-hidden border-2 transition-all ${activeImage === img ? 'border-primary ring-2 ring-primary/20' : 'border-transparent hover:border-border'}`}
                    >
                      <Image
                        key={getImageUrl(img, imageVersion)}
                        src={getImageUrl(img, imageVersion)}
                        alt={`Thumbnail ${idx + 1}`}
                        fill
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Description Card */}
          {product.description && (
            <Card>
              <CardHeader className="py-4">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground/90">
                  <FileText className="h-4 w-4" /> Description
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-sm text-muted-foreground whitespace-pre-wrap">
                {product.description}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Pricing & Units */}
          <Card>
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-sm font-medium text-foreground/90">Pricing & Inventory Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 p-6">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Selling Price</p>
                <p className="text-lg font-semibold text-foreground">₹{Number(product.mrp).toFixed(2)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">GST</p>
                <p className="text-lg font-semibold text-foreground">{product.gst_percent ?? 0}%</p>
              </div>
              
              <div className="col-span-2 border-t border-border my-2" />
              
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Unit</p>
                <p className="font-medium text-foreground">{product.unit || '—'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">GST %</p>
                <p className="font-medium text-foreground">{product.gst_percent ?? 0}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">SKU</p>
                <p className="font-medium text-foreground">{product.sku || '—'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">HSN Code</p>
                <p className="font-medium text-foreground">{product.hsn_code || '-'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Ownership & Origin */}
          <Card>
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-sm font-medium text-foreground/90">Origin & Ownership</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                      <Factory className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Manufacturer</p>
                      <p className="text-xs text-muted-foreground">
                        {/* @ts-ignore - nested fields from custom query */}
                        {product.manufacturer?.company_name || product.external_manufacturer_name || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                      <Truck className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Distributor</p>
                      <p className="text-xs text-muted-foreground">
                        {/* @ts-ignore */}
                        {product.distributor?.business_name || 'Direct / All'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* System Info */}
          <div className="flex flex-col sm:flex-row gap-4 text-xs text-muted-foreground px-1">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> Created: {formatDate(product.created_at)}
            </div>
            <div className="hidden sm:block text-slate-300">•</div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> Updated: {formatDate(product.updated_at)}
            </div>
          </div>
        </div>
      </div>
        </div>
      </AppLayout>
    </RoleGuard>
  );
}
