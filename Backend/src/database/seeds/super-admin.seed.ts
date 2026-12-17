import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../../user/user.entity';
import { OrderStatus } from '../../order-status/order-status.entity';
import { RolePermissionService } from '../../role-permission/role-permission.service';
import { Role } from '../../role-permission/role.entity';
import { UserRole } from '../../role-permission/user-role.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userRepository = app.get<Repository<User>>(getRepositoryToken(User));
  const roleRepository = app.get<Repository<Role>>(getRepositoryToken(Role));
  const userRoleRepository = app.get<Repository<UserRole>>(
    getRepositoryToken(UserRole),
  );
  const rbacService = app.get(RolePermissionService);
  const orderStatusRepository = app.get<Repository<OrderStatus>>(
    getRepositoryToken(OrderStatus),
  );

  await rbacService.syncModuleRegistry();
  console.log('[SEED] Synced RBAC roles & ADMIN_MODULES permissions.');

  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL;
  const superAdminPhone = process.env.SUPER_ADMIN_PHONE;
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD;
  const superAdminName = process.env.SUPER_ADMIN_NAME;

  if (!superAdminEmail || !superAdminPassword) {
    console.error(
      'SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be defined in the environment variables.',
    );
    await app.close();
    process.exit(1);
  }

  const existingAdmin = await userRepository.findOne({
    where: [{ role: 'SUPER_ADMIN' }, { email: superAdminEmail }],
  });

  if (existingAdmin) {
    console.log(
      `[SEED] SUPER_ADMIN already exists (Email: ${existingAdmin.email}, Role: ${existingAdmin.role}). Skipping creation.`,
    );
  } else {
    console.log('[SEED] Creating new SUPER_ADMIN user...');

    const hashedPassword = await bcrypt.hash(superAdminPassword, 10);

    const superAdmin = userRepository.create({
      full_name: superAdminName || 'System Administrator',
      email: superAdminEmail,
      phone: superAdminPhone || '9999999999',
      password_hash: hashedPassword,
      role: 'SUPER_ADMIN',
      approval_status: 'APPROVED',
      is_active: true,
    });

    const savedAdmin = await userRepository.save(superAdmin);

    const superRole = await roleRepository.findOne({
      where: { name: 'SUPER_ADMIN' },
    });
    if (superRole) {
      await userRoleRepository.save(
        userRoleRepository.create({
          user_id: savedAdmin.id,
          role_id: superRole.id,
        }),
      );
    }

    console.log(
      `[SEED] Successfully created SUPER_ADMIN (Email: ${superAdminEmail}).`,
    );
  }

  // Ensure existing SUPER_ADMIN also has user_roles entry
  if (existingAdmin) {
    const superRole = await roleRepository.findOne({
      where: { name: 'SUPER_ADMIN' },
    });
    if (superRole) {
      const existingLink = await userRoleRepository.findOne({
        where: { user_id: existingAdmin.id, role_id: superRole.id },
      });
      if (!existingLink) {
        await userRoleRepository.save(
          userRoleRepository.create({
            user_id: existingAdmin.id,
            role_id: superRole.id,
          }),
        );
      }
    }
  }

  console.log('[SEED] Seeding Order Statuses...');
  const statusNames = [
    'PENDING',
    'ORDERED',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ];
  for (let i = 0; i < statusNames.length; i++) {
    const isCancel = statusNames[i] === 'CANCELLED';
    const isDispatch = statusNames[i] === 'SHIPPED';
    const statusName = statusNames[i];

    const existingStatus = await orderStatusRepository.findOne({
      where: { name: statusName },
    });

    if (!existingStatus) {
      await orderStatusRepository.save(
        orderStatusRepository.create({
          name: statusName,
          sequence: i + 1,
          can_cancel_order: i < 3,
          isactive: true,
          is_cancel_status: isCancel,
          is_dispatch_status: isDispatch,
        }),
      );
      console.log(`[SEED] Created Order Status: ${statusName}`);
    } else {
      console.log(`[SEED] Order Status already exists: ${statusName}`);
    }
  }

  await app.close();
  process.exit(0);
}

bootstrap().catch((err) => {
  console.error('[SEED] Failed to run SUPER_ADMIN seed:', err);
  process.exit(1);
});
