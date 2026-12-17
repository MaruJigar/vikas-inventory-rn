import { Controller, Get, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AttendanceAnalyticsService } from './attendance-analytics.service';
import { AttendanceQueryDto } from './dto/attendance-query.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@Controller('analytics/attendance')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Attendance Analytics')
@ApiBearerAuth('bearer')
export class AttendanceAnalyticsController {
  constructor(private readonly attendanceAnalyticsService: AttendanceAnalyticsService) {}

  @Get('summary')
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'Get Attendance Summary' })
  getSummary(@Request() req, @Query() query: AttendanceQueryDto) {
    return this.attendanceAnalyticsService.getSummary(req.user.role, req.user.userId, query);
  }

  @Get('daily')
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'Get Daily Attendance Report' })
  getDailyReport(@Request() req, @Query() query: AttendanceQueryDto) {
    return this.attendanceAnalyticsService.getDailyReport(req.user.role, req.user.userId, query);
  }

  @Get('monthly')
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'Get Monthly Attendance Report' })
  getMonthlyReport(@Request() req, @Query() query: AttendanceQueryDto) {
    return this.attendanceAnalyticsService.getMonthlyReport(req.user.role, req.user.userId, query);
  }

  @Get('salesman/:salesmanId')
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'Get Salesman Detailed Report' })
  getSalesmanDetailReport(
    @Request() req,
    @Param('salesmanId') salesmanId: string,
    @Query() query: AttendanceQueryDto,
  ) {
    return this.attendanceAnalyticsService.getSalesmanDetailReport(req.user.role, req.user.userId, salesmanId, query);
  }

  @Get('salesman/:salesmanId/day/:date')
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'Get Salesman Daily Activity Timeline' })
  getDailyActivityTimeline(
    @Request() req,
    @Param('salesmanId') salesmanId: string,
    @Param('date') date: string,
  ) {
    return this.attendanceAnalyticsService.getDailyActivityTimeline(req.user.role, req.user.userId, salesmanId, date);
  }
}
