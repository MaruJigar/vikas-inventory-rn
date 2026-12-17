import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  CreateAdminPayload,
  CreateRolePayload,
  rbacService,
} from '@/services/rbac.service';

export const rbacKeys = {
  all: ['rbac'] as const,
  admins: () => [...rbacKeys.all, 'admins'] as const,
  roles: () => [...rbacKeys.all, 'roles'] as const,
  permissions: () => [...rbacKeys.all, 'permissions'] as const,
};

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = err as { response?: { data?: { message?: string | string[] } } };
    const msg = resp.response?.data?.message;
    if (Array.isArray(msg)) return msg[0] || fallback;
    if (typeof msg === 'string') return msg;
  }
  return fallback;
}

export function useRbacAdminsQuery() {
  return useQuery({
    queryKey: rbacKeys.admins(),
    queryFn: () => rbacService.listAdmins(),
    staleTime: 30_000,
  });
}

export function useRbacRolesQuery() {
  return useQuery({
    queryKey: rbacKeys.roles(),
    queryFn: () => rbacService.listRoles(),
    staleTime: 60_000,
  });
}

export function useRbacPermissionsQuery() {
  return useQuery({
    queryKey: rbacKeys.permissions(),
    queryFn: () => rbacService.listPermissions(),
    staleTime: 300_000,
  });
}

export function useCreateAdminMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAdminPayload) => rbacService.createAdmin(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbacKeys.admins() });
      toast.success('Admin user created successfully');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to create admin user')),
  });
}

export function useUpdateAdminStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      rbacService.updateAdminStatus(id, is_active),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: rbacKeys.admins() });
      toast.success(vars.is_active ? 'Admin access activated' : 'Admin access revoked');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update admin status')),
  });
}

export function useAssignAdminRolesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roleIds }: { id: string; roleIds: string[] }) =>
      rbacService.assignAdminRoles(id, roleIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbacKeys.admins() });
      toast.success('Admin roles updated');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update admin roles')),
  });
}

export function useCreateRoleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRolePayload) => rbacService.createRole(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbacKeys.roles() });
      toast.success('Role created successfully');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to create role')),
  });
}

export function useDeleteRoleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roleId: string) => rbacService.deleteRole(roleId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbacKeys.roles() });
      qc.invalidateQueries({ queryKey: rbacKeys.admins() });
      toast.success('Role deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to delete role')),
  });
}

export function useUpdateRolePermissionsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) =>
      rbacService.updateRolePermissions(roleId, permissionIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: rbacKeys.roles() });
      qc.invalidateQueries({ queryKey: rbacKeys.admins() });
      toast.success('Role permissions saved');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update permissions')),
  });
}
