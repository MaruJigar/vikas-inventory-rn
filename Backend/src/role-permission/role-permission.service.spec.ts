import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolePermissionService } from './role-permission.service';
import { PermissionsGuard } from './permissions.guard';
import { JwtStrategy } from '../auth/jwt.strategy';
import { ADMIN_MODULES, AdminModuleDefinition } from './module-registry';

describe('Dynamic RBAC & Security Controls', () => {
  const createMockRepo = () => ({
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn().mockResolvedValue(null),
    count: jest.fn().mockResolvedValue(0),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
    delete: jest.fn().mockResolvedValue({ affected: 1 }),
    createQueryBuilder: jest.fn(),
  });

  describe('RolePermissionService.syncModuleRegistry', () => {
    it('automatically seeds permissions for a newly added ADMIN_MODULES entry and grants to SUPER_ADMIN', async () => {
      const roleRepo = createMockRepo();
      const permRepo = createMockRepo();
      const rolePermRepo = createMockRepo();
      const userRoleRepo = createMockRepo();
      const userRepo = createMockRepo();
      const auditLogService = { logAction: jest.fn() } as any;
      const dataSource = { createQueryRunner: jest.fn() } as any;

      const superRole = { id: 'role-super', name: 'SUPER_ADMIN', is_system: true };
      roleRepo.find.mockResolvedValue([superRole]);
      permRepo.find.mockResolvedValue([]);
      permRepo.save.mockImplementation(async (items: any[]) =>
        items.map((item, idx) => ({ id: `perm-${idx}`, ...item })),
      );
      rolePermRepo.find.mockResolvedValue([]);

      const service = new RolePermissionService(
        roleRepo as any,
        permRepo as any,
        rolePermRepo as any,
        userRoleRepo as any,
        userRepo as any,
        dataSource,
        auditLogService,
      );

      const extendedModules: readonly AdminModuleDefinition[] = [
        ...ADMIN_MODULES,
        {
          key: 'promotions',
          label: 'Promotions',
          path: '/promotions',
          icon: 'Tag',
          order: 19,
          actions: ['view', 'create', 'update', 'delete'],
        },
      ];

      await service.syncModuleRegistry(extendedModules);

      const savedPerms = permRepo.save.mock.calls[0][0] as Array<{ key: string }>;
      const savedKeys = savedPerms.map((p) => p.key);
      expect(savedKeys).toContain('promotions:view');
      expect(savedKeys).toContain('promotions:create');
      expect(savedKeys).toContain('promotions:update');
      expect(savedKeys).toContain('promotions:delete');

      const superGrants = rolePermRepo.save.mock.calls[0][0] as Array<{ role_id: string; permission_id: string }>;
      expect(superGrants.length).toBe(savedKeys.length);
      expect(superGrants.every((g) => g.role_id === 'role-super')).toBe(true);
    });
  });

  describe('PermissionsGuard', () => {
    const makeExecutionContext = (user: any, requiredPermissions: string[]) => {
      const reflector = {
        getAllAndOverride: jest
          .fn()
          .mockReturnValueOnce(false) // isPublic
          .mockReturnValueOnce(requiredPermissions),
      } as unknown as Reflector;

      const context: any = {
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: () => ({
          getRequest: () => ({ user }),
        }),
      };

      return { guard: new PermissionsGuard(reflector), context };
    };

    it('rejects a restricted admin calling an unauthorized mutation with 403 ForbiddenException', () => {
      const { guard, context } = makeExecutionContext(
        {
          userId: 'u-1',
          role: 'ORDER_VIEWER',
          roles: ['ORDER_VIEWER'],
          permissions: ['orders:view', 'products:view'],
        },
        ['products:create'],
      );

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    });

    it('allows a custom role when all required permissions are present', () => {
      const { guard, context } = makeExecutionContext(
        {
          userId: 'u-2',
          role: 'CATALOG_EDITOR',
          roles: ['CATALOG_EDITOR'],
          permissions: ['products:view', 'products:create'],
        },
        ['products:create'],
      );

      expect(guard.canActivate(context)).toBe(true);
    });

    it('allows SUPER_ADMIN unconditionally', () => {
      const { guard, context } = makeExecutionContext(
        {
          userId: 'u-root',
          role: 'SUPER_ADMIN',
          roles: ['SUPER_ADMIN'],
          permissions: [],
        },
        ['rbac:delete'],
      );

      expect(guard.canActivate(context)).toBe(true);
    });
  });

  describe('Last SUPER_ADMIN protection & token_version invalidation', () => {
    it('rejects deactivating the last active SUPER_ADMIN with 400 BadRequestException', async () => {
      const roleRepo = createMockRepo();
      const permRepo = createMockRepo();
      const rolePermRepo = createMockRepo();
      const userRoleRepo = createMockRepo();
      const userRepo = createMockRepo();
      const auditLogService = { logAction: jest.fn() } as any;
      const dataSource = { createQueryRunner: jest.fn() } as any;

      const superRole = { id: 'role-super', name: 'SUPER_ADMIN' };
      userRepo.findOne.mockResolvedValue({
        id: 'super-1',
        role: 'SUPER_ADMIN',
        is_active: true,
        token_version: 0,
      });
      userRoleRepo.find.mockResolvedValue([{ user_id: 'super-1', role: superRole }]);
      roleRepo.findOne.mockResolvedValue(superRole);
      permRepo.find.mockResolvedValue([]);

      const emptyQb = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(0),
      };
      userRoleRepo.createQueryBuilder.mockReturnValue(emptyQb);
      userRepo.createQueryBuilder.mockReturnValue(emptyQb);

      const service = new RolePermissionService(
        roleRepo as any,
        permRepo as any,
        rolePermRepo as any,
        userRoleRepo as any,
        userRepo as any,
        dataSource,
        auditLogService,
      );

      await expect(
        service.updateAdminStatus('super-1', false, 'super-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('increments token_version on deactivation and causes JwtStrategy to throw UnauthorizedException (401)', async () => {
      const roleRepo = createMockRepo();
      const permRepo = createMockRepo();
      const rolePermRepo = createMockRepo();
      const userRoleRepo = createMockRepo();
      const userRepo = createMockRepo();
      const auditLogService = { logAction: jest.fn() } as any;
      const dataSource = { createQueryRunner: jest.fn() } as any;

      const targetUser = {
        id: 'admin-2',
        email: 'ops@avchousehold.com',
        role: 'DISTRIBUTOR_ADMIN',
        approval_status: 'APPROVED',
        is_active: true,
        token_version: 2,
        hashed_refresh_token: 'old-hash',
      };
      userRepo.findOne.mockResolvedValue(targetUser);
      userRoleRepo.find.mockResolvedValue([
        { user_id: 'admin-2', role: { id: 'role-dist', name: 'DISTRIBUTOR_ADMIN' } },
      ]);
      rolePermRepo.find.mockResolvedValue([]);

      const service = new RolePermissionService(
        roleRepo as any,
        permRepo as any,
        rolePermRepo as any,
        userRoleRepo as any,
        userRepo as any,
        dataSource,
        auditLogService,
      );

      const res = await service.updateAdminStatus('admin-2', false, 'super-1');
      expect(res.is_active).toBe(false);
      expect(res.token_version).toBe(3);

      const strategy = new JwtStrategy(
        { secret: 'test-secret' },
        userRepo as any,
        service,
      );

      // Token still carries old tokenVersion=2 and user is now deactivated -> 401
      await expect(
        strategy.validate({ sub: 'admin-2', tokenVersion: 2 }),
      ).rejects.toThrow(UnauthorizedException);

      // Even if re-activated at token_version=3, old JWT with tokenVersion=2 -> 401
      targetUser.is_active = true;
      await expect(
        strategy.validate({ sub: 'admin-2', tokenVersion: 2 }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
