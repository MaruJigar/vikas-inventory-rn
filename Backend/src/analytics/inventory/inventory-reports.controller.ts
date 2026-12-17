import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventoryReportsService } from './inventory-reports.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../role-permission/permissions.guard';
import { RequirePermissions } from '../../role-permission/permissions.decorator';

@ApiTags('Analytics - Inventory')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('analytics/inventory/reports')
export class InventoryReportsController {
  constructor(private readonly inventoryReportsService: InventoryReportsService) {}

  @Get('inventory-valuation')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Get Inventory Valuation Report' })
  @ApiBearerAuth('bearer')
  async getInventoryValuation(@Request() req) {
    return this.inventoryReportsService.getInventoryValuation(
      req.user.role,
      req.user.userId,
    );
  }
}
