import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from './role.entity';
import { Permission } from './permission.entity';
import { RolePermission } from './role-permission.entity';
import { UserRole } from './user-role.entity';
import { User } from '../user/user.entity';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { RolePermissionService } from './role-permission.service';
import { RolePermissionController } from './role-permission.controller';
import { PermissionsGuard } from './permissions.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Role, Permission, RolePermission, UserRole, User]),
    AuditLogModule,
  ],
  controllers: [RolePermissionController],
  providers: [RolePermissionService, PermissionsGuard],
  exports: [RolePermissionService, PermissionsGuard],
})
export class RolePermissionModule {}
