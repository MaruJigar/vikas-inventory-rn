import { ColumnDef } from '@tanstack/react-table';
import { ManufacturerCatalogueItemDto } from '@/types/api/catalogue.types';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Upload, RefreshCw, Trash2, FileText } from 'lucide-react';
import { DataTableColumnHeader } from '@/components/data-table/DataTableColumnHeader';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface CataloguesColumnsProps {
  onDownload: (item: ManufacturerCatalogueItemDto) => void;
  onUpload: (item: ManufacturerCatalogueItemDto) => void;
  onReplace: (item: ManufacturerCatalogueItemDto) => void;
  onDelete: (item: ManufacturerCatalogueItemDto) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
}

export const getCataloguesColumns = ({
  onDownload,
  onUpload,
  onReplace,
  onDelete,
  canCreate = false,
  canUpdate = false,
  canDelete = false,
}: CataloguesColumnsProps): ColumnDef<ManufacturerCatalogueItemDto>[] => [
  {
    accessorKey: 'company_name',
    header: ({ column }) => <DataTableColumnHeader title="Manufacturer" column={column} />,
    cell: ({ row }) => (
      <div>
        <div className="font-medium text-foreground">{row.original.company_name}</div>
        {(row.original.city || row.original.state) && (
          <div className="text-xs text-muted-foreground">
            {[row.original.city, row.original.state].filter(Boolean).join(', ')}
          </div>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'contact_person',
    header: ({ column }) => <DataTableColumnHeader title="Contact" column={column} />,
    cell: ({ row }) => (
      <div>
        <div className="text-foreground">{row.original.contact_person || '—'}</div>
        {row.original.email && (
          <div className="text-xs text-muted-foreground">{row.original.email}</div>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'phone',
    header: 'Phone',
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.original.phone || '—'}
      </span>
    ),
  },
  {
    accessorKey: 'has_catalogue',
    header: ({ column }) => <DataTableColumnHeader title="Catalogue Status" column={column} />,
    cell: ({ row }) => {
      const hasCat = row.original.has_catalogue;
      return (
        <Badge
          variant="outline"
          className={
            hasCat
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-muted text-muted-foreground'
          }
        >
          {hasCat ? 'Uploaded' : 'Not Uploaded'}
        </Badge>
      );
    },
  },
  {
    id: 'file_details',
    accessorFn: (row) => row.catalogue?.original_filename ?? '',
    header: ({ column }) => <DataTableColumnHeader title="PDF Document" column={column} />,
    cell: ({ row }) => {
      const cat = row.original.catalogue;
      if (!cat) return <span className="text-muted-foreground">—</span>;

      const sizeMB = (cat.file_size_bytes / (1024 * 1024)).toFixed(2);
      return (
        <div className="flex items-center gap-2 max-w-[220px]">
          <FileText className="w-4 h-4 text-red-500 flex-shrink-0" />
          <div className="truncate">
            <div className="text-sm font-medium text-foreground truncate" title={cat.original_filename}>
              {cat.original_filename}
            </div>
            <div className="text-xs text-muted-foreground">{sizeMB} MB</div>
          </div>
        </div>
      );
    },
  },
  {
    id: 'last_updated',
    accessorFn: (row) => row.catalogue?.updated_at ?? '',
    header: ({ column }) => <DataTableColumnHeader title="Last Updated" column={column} />,
    cell: ({ row }) => {
      const cat = row.original.catalogue;
      if (!cat) return <span className="text-muted-foreground">—</span>;
      return (
        <span className="text-muted-foreground text-sm whitespace-nowrap">
          {formatDate(cat.updated_at)}
        </span>
      );
    },
  },
  {
    id: 'actions',
    enableHiding: false,
    header: () => <div className="text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">Actions</div>,
    cell: ({ row }) => {
      const item = row.original;
      const hasCat = item.has_catalogue;

      return (
        <div className="flex justify-end gap-1 items-center">
          {hasCat ? (
            <>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDownload(item)}
                      aria-label="Download Catalogue"
                    />
                  }
                >
                  <Download className="w-4 h-4 text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent>Download PDF</TooltipContent>
              </Tooltip>

              {(canUpdate || canDelete) && (
                <>
                  {canUpdate && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onReplace(item)}
                            aria-label="Replace Catalogue"
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          />
                        }
                      >
                        <RefreshCw className="w-4 h-4" />
                      </TooltipTrigger>
                      <TooltipContent>Replace PDF</TooltipContent>
                    </Tooltip>
                  )}

                  {canDelete && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onDelete(item)}
                            aria-label="Delete Catalogue"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          />
                        }
                      >
                        <Trash2 className="w-4 h-4" />
                      </TooltipTrigger>
                      <TooltipContent>Delete PDF</TooltipContent>
                    </Tooltip>
                  )}
                </>
              )}
            </>
          ) : (
            canCreate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onUpload(item)}
                className="h-8 gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload PDF
              </Button>
            )
          )}
        </div>
      );
    },
  },
];
