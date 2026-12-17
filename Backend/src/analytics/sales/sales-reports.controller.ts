import { Controller, Get, Request, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SalesReportsService } from './sales-reports.service';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../role-permission/permissions.guard';
import { RequirePermissions } from '../../role-permission/permissions.decorator';

@ApiTags('Analytics - Sales')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('analytics/sales/reports')
export class SalesReportsController {
  constructor(private readonly salesReportsService: SalesReportsService) {}

  @Get('sales-summary')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Get Sales Summary & Primary/Secondary Sales Report' })
  @ApiBearerAuth('bearer')
  async getSalesSummary(@Request() req, @Query() query: AnalyticsQueryDto) {
    return this.salesReportsService.getSalesSummary(
      req.user.role,
      req.user.userId,
      query,
    );
  }
}
