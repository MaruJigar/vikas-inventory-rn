'use client';

import { useEffect, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleGuard } from '@/components/auth/RoleGuard';
import { ROLES } from '@/config/permissions';
import { ADMIN_MODULES, ALL_MODULE_ACTIONS, PermissionAction } from '@/config/moduleRegistry';
import {
  useAssignAdminRolesMutation,
  useCreateAdminMutation,
  useCreateRoleMutation,
  useDeleteRoleMutation,
  useRbacAdminsQuery,
  useRbacPermissionsQuery,
  useRbacRolesQuery,
  useUpdateAdminStatusMutation,
  useUpdateRolePermissionsMutation,
} from '@/hooks/rbac/useRbac';
import { RbacAdminUser, RbacRole } from '@/services/rbac.service';
import { DataTable } from '@/components/data-table/DataTable';
import { ColumnDef } from '@tanstack/react-table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import {
  KeyRound,
  Lock,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserX,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

function AdminAccessContent() {
  const {
    data: admins = [],
    isLoading: adminsLoading,
    isFetching: adminsFetching,
    isError: adminsError,
    error: adminsErrObj,
    refetch: refetchAdmins,
  } = useRbacAdminsQuery();

  const { data: roles = [], isLoading: rolesLoading } = useRbacRolesQuery();
  const { data: permsData } = useRbacPermissionsQuery();

  const createAdminMut = useCreateAdminMutation();
  const updateStatusMut = useUpdateAdminStatusMutation();
  const assignRolesMut = useAssignAdminRolesMutation();
  const createRoleMut = useCreateRoleMutation();
  const deleteRoleMut = useDeleteRoleMutation();
  const savePermsMut = useUpdateRolePermissionsMutation();

  const [activeTab, setActiveTab] = useState<'admins' | 'matrix'>('admins');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Create Admin Dialog
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    roleIds: [] as string[],
  });

  // Assign Roles Dialog
  const [editingRolesAdmin, setEditingRolesAdmin] = useState<RbacAdminUser | null>(null);
  const [selectedAdminRoleIds, setSelectedAdminRoleIds] = useState<string[]>([]);

  // Status Confirmation
  const [statusTarget, setStatusTarget] = useState<{
    admin: RbacAdminUser;
    nextActive: boolean;
  } | null>(null);

  // Matrix Tab State
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [draftPermIds, setDraftPermIds] = useState<Set<string>>(new Set());
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [newRoleForm, setNewRoleForm] = useState({ name: '', description: '' });
  const [deletingRole, setDeletingRole] = useState<RbacRole | null>(null);

  useEffect(() => {
    if (!selectedRoleId && roles.length > 0) {
      const firstCustomOrNonSuper =
        roles.find((r) => r.name !== 'SUPER_ADMIN') || roles[0];
      setSelectedRoleId(firstCustomOrNonSuper.id);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId],
  );

  useEffect(() => {
    if (selectedRole) {
      setDraftPermIds(new Set(selectedRole.permissionIds || []));
    }
  }, [selectedRole]);

  const permissionIdByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of permsData?.permissions || []) {
      map.set(p.key, p.id);
    }
    return map;
  }, [permsData]);

  // Count active SUPER_ADMIN users to guard last Super Admin in UI as well as backend
  const activeSuperAdminCount = useMemo(() => {
    return admins.filter((a) => {
      if (!a.is_active) return false;
      const roleNames =
        a.roles.length > 0 ? a.roles.map((r) => r.name) : [a.role];
      return roleNames.includes('SUPER_ADMIN');
    }).length;
  }, [admins]);

  const isLastActiveSuperAdmin = (admin: RbacAdminUser) => {
    if (!admin.is_active) return false;
    const roleNames =
      admin.roles.length > 0 ? admin.roles.map((r) => r.name) : [admin.role];
    return roleNames.includes('SUPER_ADMIN') && activeSuperAdminCount <= 1;
  };

  const filteredAdmins = useMemo(() => {
    if (statusFilter === 'ALL') return admins;
    const wantActive = statusFilter === 'ACTIVE';
    return admins.filter((a) => a.is_active === wantActive);
  }, [admins, statusFilter]);

  const adminColumns: ColumnDef<RbacAdminUser>[] = useMemo(
    () => [
      {
        accessorKey: 'full_name',
        header: 'Admin User',
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="min-w-0">
              <div className="font-medium text-sm text-foreground truncate">
                {u.full_name}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {u.email} • {u.phone}
              </div>
            </div>
          );
        },
      },
      {
        id: 'roles',
        header: 'Assigned Role(s)',
        cell: ({ row }) => {
          const u = row.original;
          const assigned =
            u.roles && u.roles.length > 0
              ? u.roles.map((r) => r.name)
              : u.role
                ? [u.role]
                : [];
          if (assigned.length === 0 || (assigned.length === 1 && assigned[0] === 'NONE')) {
            return <span className="text-xs text-muted-foreground">No role</span>;
          }
          return (
            <div className="flex flex-wrap gap-1">
              {assigned.map((name) => (
                <Badge
                  key={name}
                  variant="outline"
                  className={cn(
                    'text-[11px] font-medium',
                    name === 'SUPER_ADMIN'
                      ? 'bg-[#0099ff]/10 text-[#0099ff] border-[#0099ff]/30'
                      : 'bg-muted/50',
                  )}
                >
                  {name}
                </Badge>
              ))}
            </div>
          );
        },
      },
      {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) =>
          row.original.is_active ? (
            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]">
              Active
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-[11px]">
              Revoked
            </Badge>
          ),
      },
      {
        accessorKey: 'token_version',
        header: 'Token Ver.',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums text-xs text-muted-foreground">
            v{row.original.token_version ?? 0}
          </span>
        ),
      },
      {
        accessorKey: 'last_login_at',
        header: 'Last Login',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.last_login_at ? formatDate(row.original.last_login_at) : '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const admin = row.original;
          const protectedSuper = isLastActiveSuperAdmin(admin);
          return (
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        setEditingRolesAdmin(admin);
                        setSelectedAdminRoleIds(admin.roles.map((r) => r.id));
                      }}
                    >
                      <UserCog className="h-4 w-4 text-slate-600" />
                    </Button>
                  }
                />
                <TooltipContent>Assign / edit roles</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={protectedSuper}
                      onClick={() =>
                        setStatusTarget({ admin, nextActive: !admin.is_active })
                      }
                    >
                      {admin.is_active ? (
                        <UserX className="h-4 w-4 text-red-600" />
                      ) : (
                        <UserCheck className="h-4 w-4 text-emerald-600" />
                      )}
                    </Button>
                  }
                />
                <TooltipContent>
                  {protectedSuper
                    ? 'Cannot revoke the last active SUPER_ADMIN'
                    : admin.is_active
                      ? 'Revoke access immediately'
                      : 'Restore access'}
                </TooltipContent>
              </Tooltip>
            </div>
          );
        },
      },
    ],
    [activeSuperAdminCount],
  );

  const togglePermission = (permId: string, checked: boolean) => {
    setDraftPermIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(permId);
      else next.delete(permId);
      return next;
    });
  };

  const toggleModuleAll = (modKey: string, actions: readonly PermissionAction[], checked: boolean) => {
    setDraftPermIds((prev) => {
      const next = new Set(prev);
      for (const action of actions) {
        const pid = permissionIdByKey.get(`${modKey}:${action}`);
        if (!pid) continue;
        if (checked) next.add(pid);
        else next.delete(pid);
      }
      return next;
    });
  };

  const handleSaveMatrix = () => {
    if (!selectedRole) return;
    savePermsMut.mutate({
      roleId: selectedRole.id,
      permissionIds: Array.from(draftPermIds),
    });
  };

  const handleCreateAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminForm.roleIds.length) return;
    createAdminMut.mutate(newAdminForm, {
      onSuccess: () => {
        setCreateAdminOpen(false);
        setNewAdminForm({
          full_name: '',
          email: '',
          phone: '',
          password: '',
          roleIds: [],
        });
      },
    });
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    createRoleMut.mutate(
      {
        name: newRoleForm.name,
        description: newRoleForm.description || undefined,
      },
      {
        onSuccess: (created) => {
          setCreateRoleOpen(false);
          setNewRoleForm({ name: '', description: '' });
          if (created?.id) setSelectedRoleId(created.id);
        },
      },
    );
  };

  const isSuperRoleSelected = selectedRole?.name === 'SUPER_ADMIN';
  const hasUnsavedMatrixChanges = useMemo(() => {
    if (!selectedRole) return false;
    const saved = new Set(selectedRole.permissionIds || []);
    if (saved.size !== draftPermIds.size) return true;
    for (const id of draftPermIds) {
      if (!saved.has(id)) return true;
    }
    return false;
  }, [selectedRole, draftPermIds]);

  return (
    <AppLayout>
      <div className="space-y-3">
        {/* Compact Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div className="flex items-baseline gap-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0099ff]" />
              <h1 className="text-lg font-semibold tracking-tight">
                Admin Access &amp; RBAC
              </h1>
            </div>
            <p className="text-xs text-muted-foreground hidden sm:inline">
              Manage admin accounts, custom roles, and dynamic module permissions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'admins' ? (
              <Button
                size="sm"
                className="h-8 text-xs bg-[#0099ff] hover:bg-[#0088e6] text-white"
                onClick={() => setCreateAdminOpen(true)}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Admin
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-8 text-xs bg-[#0099ff] hover:bg-[#0088e6] text-white"
                onClick={() => setCreateRoleOpen(true)}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                New Role
              </Button>
            )}
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'admins' | 'matrix')}
          className="w-full"
        >
          <TabsList className="h-9 bg-white border">
            <TabsTrigger value="admins" className="text-xs px-3">
              Admin Users ({admins.length})
            </TabsTrigger>
            <TabsTrigger value="matrix" className="text-xs px-3">
              Roles &amp; Permissions Matrix ({roles.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: ADMIN USERS */}
          <TabsContent value="admins" className="mt-3">
            <DataTable
              columns={adminColumns}
              data={filteredAdmins}
              clientSide
              isLoading={adminsLoading}
              isFetching={adminsFetching}
              isError={adminsError}
              error={adminsErrObj as Error | null}
              onRetry={refetchAdmins}
              onRefresh={refetchAdmins}
              searchPlaceholder="Search admin name, email or phone..."
              filters={
                <Select
                  value={statusFilter}
                  onValueChange={(val) => setStatusFilter(val || 'ALL')}
                >
                  <SelectTrigger className="h-8 w-[140px] bg-background text-xs">
                    <SelectValue placeholder="All Statuses">
                      {statusFilter === 'ACTIVE'
                        ? 'Active'
                        : statusFilter === 'REVOKED'
                          ? 'Revoked'
                          : 'All Statuses'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="REVOKED">Revoked</SelectItem>
                  </SelectContent>
                </Select>
              }
              hasActiveFilters={statusFilter !== 'ALL'}
              onResetFilters={() => setStatusFilter('ALL')}
            />
          </TabsContent>

          {/* TAB 2: ROLES & PERMISSIONS MATRIX */}
          <TabsContent value="matrix" className="mt-3">
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-3">
              {/* Role Selector Sidebar */}
              <div className="rounded-lg border bg-white p-2.5 space-y-1.5 h-fit">
                <div className="flex items-center justify-between px-1 pb-1 border-b">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Roles
                  </span>
                  {rolesLoading && (
                    <span className="text-[11px] text-muted-foreground">Loading…</span>
                  )}
                </div>

                {roles.map((role) => {
                  const active = role.id === selectedRoleId;
                  return (
                    <div
                      key={role.id}
                      className={cn(
                        'flex items-center justify-between rounded-md px-2.5 py-2 cursor-pointer transition-colors border',
                        active
                          ? 'bg-[#0099ff]/10 border-[#0099ff]/40 text-foreground'
                          : 'border-transparent hover:bg-muted/50',
                      )}
                      onClick={() => setSelectedRoleId(role.id)}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">
                            {role.name}
                          </span>
                          {role.is_system && (
                            <Lock className="h-3 w-3 text-muted-foreground shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {role.name === 'SUPER_ADMIN'
                            ? 'Full platform access'
                            : `${role.permissionIds?.length || 0} permission(s)`}
                        </div>
                      </div>

                      {!role.is_system && role.name !== 'SUPER_ADMIN' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingRole(role);
                          }}
                          title="Delete custom role"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Permission Matrix */}
              <div className="rounded-lg border bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b bg-[#f8f9fa]">
                  <div>
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#0099ff]" />
                      <h2 className="text-sm font-semibold">
                        {selectedRole ? selectedRole.name : 'Select a Role'}
                      </h2>
                      {isSuperRoleSelected && (
                        <Badge className="bg-[#0099ff] text-white text-[10px]">
                          System Protected
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {isSuperRoleSelected
                        ? 'SUPER_ADMIN automatically holds all permissions for existing and future modules.'
                        : selectedRole?.description ||
                          'Configure granular module access. Saving invalidates active tokens for users with this role.'}
                    </p>
                  </div>

                  {selectedRole && !isSuperRoleSelected && (
                    <Button
                      size="sm"
                      disabled={!hasUnsavedMatrixChanges || savePermsMut.isPending}
                      onClick={handleSaveMatrix}
                      className="h-8 text-xs bg-[#0099ff] hover:bg-[#0088e6] text-white"
                    >
                      <Save className="h-3.5 w-3.5 mr-1.5" />
                      {savePermsMut.isPending ? 'Saving...' : 'Save Changes'}
                    </Button>
                  )}
                </div>

                <div className="overflow-x-auto max-h-[66vh]">
                  <table className="w-full text-sm border-collapse">
                    <thead className="bg-[#f8f9fa] sticky top-0 z-10 border-b">
                      <tr>
                        <th className="h-[34px] px-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Module
                        </th>
                        {ALL_MODULE_ACTIONS.map((action) => (
                          <th
                            key={action}
                            className="h-[34px] px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground w-24"
                          >
                            {action === 'update' ? 'Edit / Update' : action}
                          </th>
                        ))}
                        <th className="h-[34px] px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground w-20">
                          All
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {ADMIN_MODULES.map((mod) => {
                        const availableIds = mod.actions
                          .map((a) => permissionIdByKey.get(`${mod.key}:${a}`))
                          .filter((id): id is string => Boolean(id));
                        const allChecked =
                          isSuperRoleSelected ||
                          (availableIds.length > 0 &&
                            availableIds.every((id) => draftPermIds.has(id)));

                        return (
                          <tr
                            key={mod.key}
                            className="hover:bg-muted/30 transition-colors h-[40px]"
                          >
                            <td className="px-3 py-1.5">
                              <div className="font-medium text-xs text-foreground">
                                {mod.label}
                              </div>
                              <div className="font-mono text-[10px] text-muted-foreground">
                                {mod.path}
                              </div>
                            </td>

                            {ALL_MODULE_ACTIONS.map((action) => {
                              const supported = mod.actions.includes(action);
                              const permId = permissionIdByKey.get(
                                `${mod.key}:${action}`,
                              );
                              if (!supported || !permId) {
                                return (
                                  <td
                                    key={action}
                                    className="px-3 py-1.5 text-center text-muted-foreground/40 text-xs"
                                  >
                                    —
                                  </td>
                                );
                              }
                              const checked =
                                isSuperRoleSelected || draftPermIds.has(permId);
                              return (
                                <td key={action} className="px-3 py-1.5 text-center">
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={checked}
                                      disabled={isSuperRoleSelected}
                                      onCheckedChange={(v) =>
                                        togglePermission(permId, Boolean(v))
                                      }
                                      aria-label={`${mod.label} ${action}`}
                                    />
                                  </div>
                                </td>
                              );
                            })}

                            <td className="px-3 py-1.5 text-center">
                              <div className="flex justify-center">
                                <Checkbox
                                  checked={allChecked}
                                  disabled={
                                    isSuperRoleSelected || availableIds.length === 0
                                  }
                                  onCheckedChange={(v) =>
                                    toggleModuleAll(
                                      mod.key,
                                      mod.actions,
                                      Boolean(v),
                                    )
                                  }
                                  aria-label={`All permissions for ${mod.label}`}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Create Admin Dialog */}
        <Dialog open={createAdminOpen} onOpenChange={setCreateAdminOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Admin User</DialogTitle>
              <DialogDescription>
                Create a new admin account and assign one or more RBAC roles.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateAdmin} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input
                  required
                  value={newAdminForm.full_name}
                  onChange={(e) =>
                    setNewAdminForm((f) => ({ ...f, full_name: e.target.value }))
                  }
                  placeholder="e.g. Priya Sharma"
                  className="h-8 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Email</Label>
                  <Input
                    required
                    type="email"
                    value={newAdminForm.email}
                    onChange={(e) =>
                      setNewAdminForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="priya@avchousehold.com"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Phone</Label>
                  <Input
                    required
                    value={newAdminForm.phone}
                    onChange={(e) =>
                      setNewAdminForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    placeholder="9876543210"
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Password</Label>
                <Input
                  required
                  type="password"
                  minLength={6}
                  value={newAdminForm.password}
                  onChange={(e) =>
                    setNewAdminForm((f) => ({ ...f, password: e.target.value }))
                  }
                  placeholder="Minimum 6 characters"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Assign Role(s)</Label>
                <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto rounded-md border p-2">
                  {roles
                    .filter((r) => r.name !== 'SALESMAN')
                    .map((role) => {
                      const checked = newAdminForm.roleIds.includes(role.id);
                      return (
                        <label
                          key={role.id}
                          className="flex items-center gap-2 text-xs cursor-pointer"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) => {
                              setNewAdminForm((f) => ({
                                ...f,
                                roleIds: v
                                  ? [...f.roleIds, role.id]
                                  : f.roleIds.filter((id) => id !== role.id),
                              }));
                            }}
                          />
                          <span className="font-medium">{role.name}</span>
                        </label>
                      );
                    })}
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateAdminOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    createAdminMut.isPending || newAdminForm.roleIds.length === 0
                  }
                  className="bg-[#0099ff] hover:bg-[#0088e6] text-white"
                >
                  {createAdminMut.isPending ? 'Creating...' : 'Create Admin'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Assign Roles Dialog */}
        <Dialog
          open={Boolean(editingRolesAdmin)}
          onOpenChange={(open) => !open && setEditingRolesAdmin(null)}
        >
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Edit Assigned Roles</DialogTitle>
              <DialogDescription>
                {editingRolesAdmin
                  ? `Updating roles for ${editingRolesAdmin.full_name} invalidates their current session token immediately.`
                  : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 rounded-md border p-2.5 max-h-56 overflow-y-auto">
              {roles
                .filter((r) => r.name !== 'SALESMAN')
                .map((role) => {
                  const checked = selectedAdminRoleIds.includes(role.id);
                  return (
                    <label
                      key={role.id}
                      className="flex items-center justify-between text-xs cursor-pointer py-1"
                    >
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => {
                            setSelectedAdminRoleIds((prev) =>
                              v
                                ? [...prev, role.id]
                                : prev.filter((id) => id !== role.id),
                            );
                          }}
                        />
                        <span className="font-medium">{role.name}</span>
                      </div>
                      {role.is_system && (
                        <Badge variant="outline" className="text-[10px]">
                          System
                        </Badge>
                      )}
                    </label>
                  );
                })}
            </div>
            {editingRolesAdmin &&
              isLastActiveSuperAdmin(editingRolesAdmin) &&
              !roles
                .filter((r) => selectedAdminRoleIds.includes(r.id))
                .some((r) => r.name === 'SUPER_ADMIN') && (
                <div className="flex items-center gap-1.5 text-xs text-red-600">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  Cannot remove SUPER_ADMIN from the last active Super Admin.
                </div>
              )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingRolesAdmin(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={assignRolesMut.isPending}
                className="bg-[#0099ff] hover:bg-[#0088e6] text-white"
                onClick={() => {
                  if (!editingRolesAdmin) return;
                  assignRolesMut.mutate(
                    {
                      id: editingRolesAdmin.id,
                      roleIds: selectedAdminRoleIds,
                    },
                    { onSuccess: () => setEditingRolesAdmin(null) },
                  );
                }}
              >
                {assignRolesMut.isPending ? 'Saving...' : 'Save Roles'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Role Dialog */}
        <Dialog open={createRoleOpen} onOpenChange={setCreateRoleOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Create Custom Role</DialogTitle>
              <DialogDescription>
                Role names are normalized to uppercase underscores (e.g. ORDER_MANAGER).
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateRole} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Role Name</Label>
                <Input
                  required
                  minLength={2}
                  value={newRoleForm.name}
                  onChange={(e) =>
                    setNewRoleForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="e.g. ORDER_AUDITOR"
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Description</Label>
                <Input
                  value={newRoleForm.description}
                  onChange={(e) =>
                    setNewRoleForm((f) => ({
                      ...f,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Read-only access to orders and visits"
                  className="h-8 text-xs"
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateRoleOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={createRoleMut.isPending}
                  className="bg-[#0099ff] hover:bg-[#0088e6] text-white"
                >
                  {createRoleMut.isPending ? 'Creating...' : 'Create Role'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Confirm Activate/Revoke Admin */}
        <ConfirmDialog
          open={Boolean(statusTarget)}
          onOpenChange={(open) => !open && setStatusTarget(null)}
          title={
            statusTarget?.nextActive
              ? 'Restore Admin Access'
              : 'Revoke Admin Access'
          }
          description={
            statusTarget?.nextActive
              ? `Allow "${statusTarget.admin.full_name}" to sign in to the Admin Panel again?`
              : `Immediately revoke access for "${statusTarget?.admin.full_name}" and invalidate all active tokens?`
          }
          confirmLabel={
            statusTarget?.nextActive ? 'Activate' : 'Revoke Access'
          }
          intent={statusTarget?.nextActive ? 'default' : 'destructive'}
          isLoading={updateStatusMut.isPending}
          onConfirm={() => {
            if (!statusTarget) return;
            updateStatusMut.mutate(
              {
                id: statusTarget.admin.id,
                is_active: statusTarget.nextActive,
              },
              { onSuccess: () => setStatusTarget(null) },
            );
          }}
        />

        {/* Confirm Delete Custom Role */}
        <ConfirmDialog
          open={Boolean(deletingRole)}
          onOpenChange={(open) => !open && setDeletingRole(null)}
          title="Delete Custom Role"
          description={`Delete role "${deletingRole?.name}"? Any users holding it will have their tokens invalidated immediately.`}
          confirmLabel="Delete Role"
          intent="destructive"
          isLoading={deleteRoleMut.isPending}
          onConfirm={() => {
            if (!deletingRole) return;
            deleteRoleMut.mutate(deletingRole.id, {
              onSuccess: () => {
                setDeletingRole(null);
                if (selectedRoleId === deletingRole.id) setSelectedRoleId('');
              },
            });
          }}
        />
      </div>
    </AppLayout>
  );
}

export default function AdminAccessPage() {
  return (
    <RoleGuard allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="rbac:view">
      <AdminAccessContent />
    </RoleGuard>
  );
}
