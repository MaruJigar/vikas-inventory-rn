import {
  Injectable,
  OnModuleInit,
  Logger,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In, ILike } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from './role.entity';
import { Permission } from './permission.entity';
import { RolePermission } from './role-permission.entity';
import { UserRole } from './user-role.entity';
import { User } from '../user/user.entity';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  ADMIN_MODULES,
  AdminModuleDefinition,
  SYSTEM_ROLES,
  DEFAULT_ROLE_PERMISSION_KEYS,
  buildModulePermissionDefinitions,
} from './module-registry';
import {
  CreateAdminDto,
  CreateRoleDto,
  UpdateRoleDto,
} from './dto/rbac.dto';

function normalizeLegacyRole(role?: string | null): string {
  if (!role) return '';
  if (role === 'DISTRIBUTOR') return 'DISTRIBUTOR_ADMIN';
  if (role === 'MANUFACTURER') return 'MANUFACTURER_ADMIN';
  return role;
}

@Injectable()
export class RolePermissionService implements OnModuleInit {
  private readonly logger = new Logger(RolePermissionService.name);

  constructor(
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(Permission) private permRepo: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermRepo: Repository<RolePermission>,
    @InjectRepository(UserRole) private userRoleRepo: Repository<UserRole>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private dataSource: DataSource,
    private auditLogService: AuditLogService,
  ) {}

  async onModuleInit() {
    await this.syncModuleRegistry(ADMIN_MODULES);
  }

  /**
   * Idempotently syncs ADMIN_MODULES into `permissions` and `SUPER_ADMIN` grants.
   * Existing custom edits to non-SUPER_ADMIN roles are preserved.
   */
  async syncModuleRegistry(
    modules: readonly AdminModuleDefinition[] = ADMIN_MODULES,
  ): Promise<{ permissionsSynced: number }> {
    try {
      // 1. Ensure system roles exist
      const existingRoles = await this.roleRepo.find();
      const roleByName = new Map(existingRoles.map((r) => [r.name, r]));

      for (const sysRole of SYSTEM_ROLES) {
        const found = roleByName.get(sysRole.name);
        if (!found) {
          const created = await this.roleRepo.save(
            this.roleRepo.create({
              name: sysRole.name,
              description: sysRole.description,
              is_system: true,
            }),
          );
          roleByName.set(created.name, created);
        } else if (!found.is_system) {
          found.is_system = true;
          await this.roleRepo.save(found);
        }
      }

      // 2. Insert any missing <module>:<action> permissions
      const defs = buildModulePermissionDefinitions(modules);
      const existingPerms = await this.permRepo.find();
      const permByKey = new Map(existingPerms.map((p) => [p.key, p]));

      const missingPerms: Permission[] = [];
      for (const def of defs) {
        if (!permByKey.has(def.key)) {
          missingPerms.push(
            this.permRepo.create({
              key: def.key,
              description: def.description,
            }),
          );
        }
      }

      if (missingPerms.length > 0) {
        const saved = await this.permRepo.save(missingPerms);
        for (const p of saved) {
          permByKey.set(p.key, p);
        }
      }

      // 3. Always grant all registered permissions to SUPER_ADMIN
      const superAdminRole = roleByName.get('SUPER_ADMIN');
      if (superAdminRole) {
        const currentSuperPerms = await this.rolePermRepo.find({
          where: { role_id: superAdminRole.id },
        });
        const existingSet = new Set(
          currentSuperPerms.map((rp) => rp.permission_id),
        );
        const toGrant = Array.from(permByKey.values())
          .filter((p) => !existingSet.has(p.id))
          .map((p) =>
            this.rolePermRepo.create({
              role_id: superAdminRole.id,
              permission_id: p.id,
            }),
          );
        if (toGrant.length > 0) {
          await this.rolePermRepo.save(toGrant);
        }
      }

      // 4. Grant defaults to non-SUPER_ADMIN system roles ONLY if they currently have 0 grants
      for (const [roleName, keys] of Object.entries(
        DEFAULT_ROLE_PERMISSION_KEYS,
      )) {
        const role = roleByName.get(roleName);
        if (!role) continue;
        const count = await this.rolePermRepo.count({
          where: { role_id: role.id },
        });
        if (count === 0 && keys.length > 0) {
          const grants = keys
            .map((k) => permByKey.get(k))
            .filter((p): p is Permission => Boolean(p))
            .map((p) =>
              this.rolePermRepo.create({
                role_id: role.id,
                permission_id: p.id,
              }),
            );
          if (grants.length > 0) {
            await this.rolePermRepo.save(grants);
          }
        }
      }

      return { permissionsSynced: defs.length };
    } catch (err: any) {
      // Allow CLI/test contexts where migrations haven't created user_roles/is_system yet
      this.logger.warn(
        `Skipped RBAC module registry sync on startup: ${err?.message || err}`,
      );
      return { permissionsSynced: 0 };
    }
  }

  /**
   * Resolves all roles and flattened permission keys for a user from DB.
   */
  async resolveUserAccess(
    userId: string,
    fallbackRole?: string | null,
  ): Promise<{ roles: string[]; roleIds: string[]; permissions: string[] }> {
    const userRoleRows = await this.userRoleRepo.find({
      where: { user_id: userId },
      relations: { role: true },
    });

    let roleEntities = userRoleRows
      .map((ur) => ur.role)
      .filter((r): r is Role => Boolean(r));

    // Legacy / newly registered user fallback if user_roles row hasn't been written yet
    if (
      roleEntities.length === 0 &&
      fallbackRole &&
      fallbackRole !== 'NONE' &&
      fallbackRole !== 'REVOKED'
    ) {
      const normalized = normalizeLegacyRole(fallbackRole);
      const fallbackEntity = await this.roleRepo.findOne({
        where: { name: normalized },
      });
      if (fallbackEntity) {
        roleEntities = [fallbackEntity];
      } else {
        return { roles: [normalized], roleIds: [], permissions: [] };
      }
    }

    const roles = roleEntities.map((r) => r.name);
    const roleIds = roleEntities.map((r) => r.id);

    if (roleIds.length === 0) {
      return { roles: [], roleIds: [], permissions: [] };
    }

    if (roles.includes('SUPER_ADMIN')) {
      const allPerms = await this.permRepo.find();
      return {
        roles,
        roleIds,
        permissions: allPerms.map((p) => p.key),
      };
    }

    const rolePerms = await this.rolePermRepo.find({
      where: { role_id: In(roleIds) },
      relations: { permission: true },
    });

    const permissionKeys = Array.from(
      new Set(
        rolePerms
          .map((rp) => rp.permission?.key)
          .filter((k): k is string => Boolean(k)),
      ),
    );

    return { roles, roleIds, permissions: permissionKeys };
  }

  private async countOtherActiveSuperAdmins(excludeUserId: string): Promise<number> {
    const superRole = await this.roleRepo.findOne({
      where: { name: 'SUPER_ADMIN' },
    });

    if (!superRole) {
      return this.userRepo
        .createQueryBuilder('u')
        .where('u.id != :excludeId', { excludeId: excludeUserId })
        .andWhere('u.is_active = true')
        .andWhere("u.role = 'SUPER_ADMIN'")
        .getCount();
    }

    const activeByUserRole = await this.userRoleRepo
      .createQueryBuilder('ur')
      .innerJoin('ur.user', 'u')
      .where('ur.role_id = :roleId', { roleId: superRole.id })
      .andWhere('u.id != :excludeId', { excludeId: excludeUserId })
      .andWhere('u.is_active = true')
      .andWhere('u.deleted_at IS NULL')
      .getCount();

    if (activeByUserRole > 0) return activeByUserRole;

    // Fallback check for users whose role column is SUPER_ADMIN without user_roles row
    return this.userRepo
      .createQueryBuilder('u')
      .where('u.id != :excludeId', { excludeId: excludeUserId })
      .andWhere('u.is_active = true')
      .andWhere("u.role = 'SUPER_ADMIN'")
      .getCount();
  }

  private async userIsSuperAdmin(userId: string): Promise<boolean> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) return false;
    const access = await this.resolveUserAccess(userId, user.role);
    return access.roles.includes('SUPER_ADMIN');
  }

  async listAdmins() {
    const users = await this.userRepo.find({
      order: { created_at: 'DESC' },
    });

    const userIds = users.map((u) => u.id);
    const userRoles =
      userIds.length > 0
        ? await this.userRoleRepo.find({
            where: { user_id: In(userIds) },
            relations: { role: true },
          })
        : [];

    const rolesByUser = new Map<string, Array<{ id: string; name: string }>>();
    for (const ur of userRoles) {
      if (!ur.role) continue;
      const list = rolesByUser.get(ur.user_id) || [];
      list.push({ id: ur.role.id, name: ur.role.name });
      rolesByUser.set(ur.user_id, list);
    }

    const adminUsers = users.filter((u) => {
      const assigned = rolesByUser.get(u.id) || [];
      if (assigned.length > 0) {
        return assigned.some((r) => r.name !== 'SALESMAN');
      }
      return u.role !== 'SALESMAN';
    });

    return adminUsers.map((u) => {
      const assigned = rolesByUser.get(u.id) || [];
      return {
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        roles: assigned,
        is_active: u.is_active,
        approval_status: u.approval_status,
        token_version: u.token_version ?? 0,
        last_login_at: u.last_login_at,
        created_at: u.created_at,
      };
    });
  }

  async createAdmin(dto: CreateAdminDto, actorId: string) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const exists = await this.userRepo.findOne({
      where: [{ email: ILike(normalizedEmail) }, { phone: dto.phone.trim() }],
    });
    if (exists) {
      throw new ConflictException(
        'An account with this email or phone already exists',
      );
    }

    if (!dto.roleIds || dto.roleIds.length === 0) {
      throw new BadRequestException('At least one role must be assigned');
    }

    const roles = await this.roleRepo.find({ where: { id: In(dto.roleIds) } });
    if (roles.length !== dto.roleIds.length) {
      throw new BadRequestException('One or more selected roles are invalid');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const user = qr.manager.create(User, {
        full_name: dto.full_name.trim(),
        email: normalizedEmail,
        phone: dto.phone.trim(),
        password_hash: hashedPassword,
        role: roles[0].name,
        approval_status: 'APPROVED',
        is_active: true,
        token_version: 0,
      });
      const savedUser = await qr.manager.save(user);

      const userRoleEntities = roles.map((r) =>
        qr.manager.create(UserRole, {
          user_id: savedUser.id,
          role_id: r.id,
        }),
      );
      await qr.manager.save(userRoleEntities);
      await qr.commitTransaction();

      await this.auditLogService.logAction(
        'RBAC_ADMIN_CREATED',
        'USER',
        savedUser.id,
        actorId,
        {
          email: savedUser.email,
          roles: roles.map((r) => r.name),
        },
      );

      return {
        id: savedUser.id,
        full_name: savedUser.full_name,
        email: savedUser.email,
        phone: savedUser.phone,
        role: savedUser.role,
        roles: roles.map((r) => ({ id: r.id, name: r.name })),
        is_active: savedUser.is_active,
        token_version: savedUser.token_version,
      };
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async updateAdminStatus(adminId: string, isActive: boolean, actorId: string) {
    const user = await this.userRepo.findOne({ where: { id: adminId } });
    if (!user) throw new NotFoundException('Admin user not found');

    if (!isActive) {
      const isTargetSuper = await this.userIsSuperAdmin(adminId);
      if (isTargetSuper) {
        const otherActive = await this.countOtherActiveSuperAdmins(adminId);
        if (otherActive === 0) {
          throw new BadRequestException(
            'Cannot deactivate the last active Super Admin',
          );
        }
      }
    }

    user.is_active = isActive;
    user.token_version = (user.token_version ?? 0) + 1;
    if (!isActive) {
      user.hashed_refresh_token = null;
    }
    const saved = await this.userRepo.save(user);

    await this.auditLogService.logAction(
      isActive ? 'RBAC_ADMIN_ACTIVATED' : 'RBAC_ADMIN_DEACTIVATED',
      'USER',
      adminId,
      actorId,
      { is_active: isActive, token_version: saved.token_version },
    );

    return {
      id: saved.id,
      is_active: saved.is_active,
      token_version: saved.token_version,
    };
  }

  async assignAdminRoles(adminId: string, roleIds: string[], actorId: string) {
    const user = await this.userRepo.findOne({ where: { id: adminId } });
    if (!user) throw new NotFoundException('Admin user not found');

    const roles =
      roleIds.length > 0
        ? await this.roleRepo.find({ where: { id: In(roleIds) } })
        : [];
    if (roles.length !== roleIds.length) {
      throw new BadRequestException('One or more roleIds are invalid');
    }

    const wasSuper = await this.userIsSuperAdmin(adminId);
    const willBeSuper = roles.some((r) => r.name === 'SUPER_ADMIN');
    if (wasSuper && !willBeSuper) {
      const otherActive = await this.countOtherActiveSuperAdmins(adminId);
      if (otherActive === 0) {
        throw new BadRequestException(
          'Cannot remove SUPER_ADMIN role from the last active Super Admin',
        );
      }
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      await qr.manager.delete(UserRole, { user_id: adminId });
      if (roles.length > 0) {
        await qr.manager.save(
          roles.map((r) =>
            qr.manager.create(UserRole, { user_id: adminId, role_id: r.id }),
          ),
        );
      }

      user.role = roles[0]?.name || 'NONE';
      user.token_version = (user.token_version ?? 0) + 1;
      user.hashed_refresh_token = null;
      await qr.manager.save(user);
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    await this.auditLogService.logAction(
      'RBAC_ADMIN_ROLES_UPDATED',
      'USER',
      adminId,
      actorId,
      {
        roles: roles.map((r) => r.name),
        token_version: user.token_version,
      },
    );

    return {
      id: user.id,
      role: user.role,
      roles: roles.map((r) => ({ id: r.id, name: r.name })),
      token_version: user.token_version,
    };
  }

  async listRoles() {
    const roles = await this.roleRepo.find({ order: { name: 'ASC' } });
    const rolePerms = await this.rolePermRepo.find({
      relations: { permission: true },
    });
    const permsByRole = new Map<string, string[]>();
    for (const rp of rolePerms) {
      const list = permsByRole.get(rp.role_id) || [];
      list.push(rp.permission_id);
      permsByRole.set(rp.role_id, list);
    }

    return roles.map((r) => ({
      ...r,
      permissionIds: permsByRole.get(r.id) || [],
    }));
  }

  async createRole(dto: CreateRoleDto, actorId: string) {
    const cleanName = dto.name.trim().toUpperCase().replace(/\s+/g, '_');
    const exists = await this.roleRepo.findOne({ where: { name: cleanName } });
    if (exists) {
      throw new ConflictException(`Role '${cleanName}' already exists`);
    }

    const savedRole = await this.roleRepo.save(
      this.roleRepo.create({
        name: cleanName,
        description: dto.description?.trim() || undefined,
        is_system: false,
      }),
    );

    if (dto.permissionIds && dto.permissionIds.length > 0) {
      const perms = await this.permRepo.find({
        where: { id: In(dto.permissionIds) },
      });
      await this.rolePermRepo.save(
        perms.map((p) =>
          this.rolePermRepo.create({ role_id: savedRole.id, permission_id: p.id }),
        ),
      );
    }

    await this.auditLogService.logAction(
      'RBAC_ROLE_CREATED',
      'ROLE',
      savedRole.id,
      actorId,
      { name: savedRole.name, permissionIds: dto.permissionIds || [] },
    );

    return {
      ...savedRole,
      permissionIds: dto.permissionIds || [],
    };
  }

  async updateRole(roleId: string, dto: UpdateRoleDto, actorId: string) {
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    if (dto.name && role.is_system && dto.name.trim() !== role.name) {
      throw new BadRequestException('Cannot rename a protected system role');
    }

    if (dto.name) {
      const cleanName = dto.name.trim().toUpperCase().replace(/\s+/g, '_');
      const dup = await this.roleRepo.findOne({ where: { name: cleanName } });
      if (dup && dup.id !== roleId) {
        throw new ConflictException(`Role '${cleanName}' already exists`);
      }
      role.name = cleanName;
    }

    if (dto.description !== undefined) {
      role.description = dto.description;
    }

    const saved = await this.roleRepo.save(role);

    await this.auditLogService.logAction(
      'RBAC_ROLE_UPDATED',
      'ROLE',
      saved.id,
      actorId,
      { name: saved.name, description: saved.description },
    );

    return saved;
  }

  async deleteRole(roleId: string, actorId: string) {
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    if (role.name === 'SUPER_ADMIN' || role.is_system) {
      throw new BadRequestException('Cannot delete a protected system role');
    }

    const affectedUserRoles = await this.userRoleRepo.find({
      where: { role_id: roleId },
    });
    const affectedUserIds = affectedUserRoles.map((ur) => ur.user_id);

    await this.roleRepo.delete(roleId);

    if (affectedUserIds.length > 0) {
      await this.userRepo
        .createQueryBuilder()
        .update(User)
        .set({ token_version: () => 'token_version + 1' })
        .where({ id: In(affectedUserIds) })
        .execute();
    }

    await this.auditLogService.logAction(
      'RBAC_ROLE_DELETED',
      'ROLE',
      roleId,
      actorId,
      { name: role.name, affectedUsers: affectedUserIds.length },
    );

    return { message: `Role '${role.name}' deleted` };
  }

  async listPermissionsGrouped() {
    const perms = await this.permRepo.find({ order: { key: 'ASC' } });
    const permByKey = new Map(perms.map((p) => [p.key, p]));

    const modules = ADMIN_MODULES.map((mod) => ({
      key: mod.key,
      label: mod.label,
      path: mod.path,
      actions: mod.actions,
      permissions: mod.actions
        .map((action) => permByKey.get(`${mod.key}:${action}`))
        .filter((p): p is Permission => Boolean(p))
        .map((p) => ({
          id: p.id,
          key: p.key,
          action: p.key.split(':')[1],
          description: p.description,
        })),
    }));

    return { modules, permissions: perms };
  }

  async updateRolePermissions(
    roleId: string,
    permissionIds: string[],
    actorId: string,
  ) {
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    if (role.name === 'SUPER_ADMIN') {
      throw new BadRequestException(
        'Cannot restrict permissions on the SUPER_ADMIN role',
      );
    }

    const perms =
      permissionIds.length > 0
        ? await this.permRepo.find({ where: { id: In(permissionIds) } })
        : [];
    if (perms.length !== permissionIds.length) {
      throw new BadRequestException('One or more permissionIds are invalid');
    }

    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      await qr.manager.delete(RolePermission, { role_id: roleId });
      if (perms.length > 0) {
        await qr.manager.save(
          perms.map((p) =>
            qr.manager.create(RolePermission, {
              role_id: roleId,
              permission_id: p.id,
            }),
          ),
        );
      }

      const affectedUserRoles = await qr.manager.find(UserRole, {
        where: { role_id: roleId },
      });
      const affectedUserIds = affectedUserRoles.map((ur) => ur.user_id);

      if (affectedUserIds.length > 0) {
        await qr.manager
          .createQueryBuilder()
          .update(User)
          .set({ token_version: () => 'token_version + 1' })
          .where({ id: In(affectedUserIds) })
          .execute();
      }

      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    await this.auditLogService.logAction(
      'RBAC_ROLE_PERMISSIONS_UPDATED',
      'ROLE',
      roleId,
      actorId,
      { roleName: role.name, permissionKeys: perms.map((p) => p.key) },
    );

    return {
      roleId,
      permissionIds: perms.map((p) => p.id),
      permissionKeys: perms.map((p) => p.key),
    };
  }
}
