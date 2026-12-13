'use client';

import React from 'react';
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export interface ExtraRowAction {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  variant?: 'default' | 'destructive';
  disabled?: boolean;
}

interface DataTableRowActionsProps {
  onView?: () => void;
  viewLabel?: string;
  onEdit?: () => void;
  editLabel?: string;
  onDelete?: () => void;
  deleteLabel?: string;
  extraActions?: ExtraRowAction[];
  /** Custom primary inline action buttons rendered before the standard icons */
  inlineActions?: React.ReactNode;
}

/**
 * Standardized row-level actions with icon buttons + tooltips and optional overflow menu.
 * Renders only actions permitted/passed by the calling module.
 */
export function DataTableRowActions({
  onView,
  viewLabel = 'View details',
  onEdit,
  editLabel = 'Edit',
  onDelete,
  deleteLabel = 'Delete',
  extraActions = [],
  inlineActions,
}: DataTableRowActionsProps) {
  const hasVisibleAction = Boolean(onView || onEdit || onDelete || extraActions.length > 0 || inlineActions);
  if (!hasVisibleAction) return null;

  return (
    <div className="flex items-center justify-end gap-1">
      {inlineActions}

      {onView && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onView}
                aria-label={viewLabel}
              />
            }
          >
            <Eye className="h-4 w-4 text-muted-foreground" />
          </TooltipTrigger>
          <TooltipContent>{viewLabel}</TooltipContent>
        </Tooltip>
      )}

      {onEdit && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onEdit}
                aria-label={editLabel}
              />
            }
          >
            <Pencil className="h-4 w-4 text-muted-foreground" />
          </TooltipTrigger>
          <TooltipContent>{editLabel}</TooltipContent>
        </Tooltip>
      )}

      {onDelete && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onDelete}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                aria-label={deleteLabel}
              />
            }
          >
            <Trash2 className="h-4 w-4" />
          </TooltipTrigger>
          <TooltipContent>{deleteLabel}</TooltipContent>
        </Tooltip>
      )}

      {extraActions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="More actions"
              />
            }
          >
            <MoreHorizontal className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {extraActions.map((act, idx) => (
                <DropdownMenuItem
                  key={idx}
                  onClick={act.onClick}
                  disabled={act.disabled}
                  variant={act.variant}
                  className={cn('cursor-pointer', act.variant === 'destructive' && 'text-destructive')}
                >
                  {act.icon && <span className="mr-2 inline-flex">{act.icon}</span>}
                  {act.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
