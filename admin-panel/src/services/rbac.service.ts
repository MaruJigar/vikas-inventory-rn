import { api } from '@/lib/api/axios';

export interface RbacRoleRef {
  id: string;
  name: string;
}

export interface RbacAdminUser {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  roles: RbacRoleRef[];
  is_active: boolean;
  approval_status?: string;
  token_version: number;
  last_login_at?: string | null;
  created_at?: string;
}

export interface RbacRole {
  id: string;
  name: string;
  description?: string | null;
  is_system: boolean;
  permissionIds: string[];
}

export interface RbacPermissionItem {
  id: string;
  key: string;
  action?: string;
  description?: string | null;
}

export interface RbacPermissionGroup {
  key: string;
  label: string;
  path: string;
  actions: string[];
  permissions: RbacPermissionItem[];
}

export interface RbacPermissionsResponse {
  modules: RbacPermissionGroup[];
  permissions: RbacPermissionItem[];
}

export interface CreateAdminPayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  roleIds: string[];
}

export interface CreateRolePayload {
  name: string;
  description?: string;
  permissionIds?: string[];
}

export const rbacService = {
  listAdmins: () => api.get<RbacAdminUser[]>('/rbac/admins').then((r) => r.data),

  createAdmin: (payload: CreateAdminPayload) =>
    api.post<RbacAdminUser>('/rbac/admins', payload).then((r) => r.data),

  updateAdminStatus: (adminId: string, is_active: boolean) =>
    api
      .patch<{ id: string; is_active: boolean; token_version: number }>(
        `/rbac/admins/${adminId}/status`,
        { is_active },
      )
      .then((r) => r.data),

  assignAdminRoles: (adminId: string, roleIds: string[]) =>
    api
      .patch<{ id: string; role: string; roles: RbacRoleRef[]; token_version: number }>(
        `/rbac/admins/${adminId}/roles`,
        { roleIds },
      )
      .then((r) => r.data),

  listRoles: () => api.get<RbacRole[]>('/rbac/roles').then((r) => r.data),

  createRole: (payload: CreateRolePayload) =>
    api.post<RbacRole>('/rbac/roles', payload).then((r) => r.data),

  deleteRole: (roleId: string) =>
    api.delete<{ message: string }>(`/rbac/roles/${roleId}`).then((r) => r.data),

  listPermissions: () =>
    api.get<RbacPermissionsResponse>('/rbac/permissions').then((r) => r.data),

  updateRolePermissions: (roleId: string, permissionIds: string[]) =>
    api
      .put<{ roleId: string; permissionIds: string[]; permissionKeys: string[] }>(
        `/rbac/roles/${roleId}/permissions`,
        { permissionIds },
      )
      .then((r) => r.data),
};
