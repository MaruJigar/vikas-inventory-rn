import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { PermissionsGuard } from './permissions.guard';
import { RequirePermissions } from './permissions.decorator';
import { RolePermissionService } from './role-permission.service';
import {
  AssignAdminRolesDto,
  CreateAdminDto,
  CreateRoleDto,
  UpdateAdminStatusDto,
  UpdateRoleDto,
  UpdateRolePermissionsDto,
} from './dto/rbac.dto';

@ApiTags('RBAC & Admin Access')
@ApiBearerAuth('bearer')
@Controller('rbac')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles('SUPER_ADMIN')
export class RolePermissionController {
  constructor(private readonly rbacService: RolePermissionService) {}

  @Get('admins')
  @RequirePermissions('rbac:view')
  @ApiOperation({ summary: 'List all admin users and their roles' })
  listAdmins() {
    return this.rbacService.listAdmins();
  }

  @Post('admins')
  @RequirePermissions('rbac:create')
  @ApiOperation({ summary: 'Create an admin user with assigned roles' })
  createAdmin(@Body() dto: CreateAdminDto, @Request() req) {
    return this.rbacService.createAdmin(dto, req.user.userId);
  }

  @Patch('admins/:id/status')
  @RequirePermissions('rbac:update')
  @ApiOperation({ summary: 'Activate or deactivate an admin user' })
  updateAdminStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAdminStatusDto,
    @Request() req,
  ) {
    return this.rbacService.updateAdminStatus(
      id,
      dto.is_active,
      req.user.userId,
    );
  }

  @Patch('admins/:id/roles')
  @RequirePermissions('rbac:update')
  @ApiOperation({ summary: 'Assign or revoke roles for an admin user' })
  assignAdminRoles(
    @Param('id') id: string,
    @Body() dto: AssignAdminRolesDto,
    @Request() req,
  ) {
    return this.rbacService.assignAdminRoles(
      id,
      dto.roleIds,
      req.user.userId,
    );
  }

  @Get('roles')
  @RequirePermissions('rbac:view')
  @ApiOperation({ summary: 'List all roles and their assigned permission IDs' })
  listRoles() {
    return this.rbacService.listRoles();
  }

  @Post('roles')
  @RequirePermissions('rbac:create')
  @ApiOperation({ summary: 'Create a custom role' })
  createRole(@Body() dto: CreateRoleDto, @Request() req) {
    return this.rbacService.createRole(dto, req.user.userId);
  }

  @Patch('roles/:id')
  @RequirePermissions('rbac:update')
  @ApiOperation({ summary: 'Update a role name or description' })
  updateRole(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
    @Request() req,
  ) {
    return this.rbacService.updateRole(id, dto, req.user.userId);
  }

  @Delete('roles/:id')
  @RequirePermissions('rbac:delete')
  @ApiOperation({ summary: 'Delete a custom role' })
  deleteRole(@Param('id') id: string, @Request() req) {
    return this.rbacService.deleteRole(id, req.user.userId);
  }

  @Get('permissions')
  @RequirePermissions('rbac:view')
  @ApiOperation({ summary: 'List all permissions grouped by module' })
  listPermissions() {
    return this.rbacService.listPermissionsGrouped();
  }

  @Put('roles/:id/permissions')
  @RequirePermissions('rbac:update')
  @ApiOperation({ summary: 'Replace permissions assigned to a role' })
  updateRolePermissions(
    @Param('id') id: string,
    @Body() dto: UpdateRolePermissionsDto,
    @Request() req,
  ) {
    return this.rbacService.updateRolePermissions(
      id,
      dto.permissionIds,
      req.user.userId,
    );
  }
}
