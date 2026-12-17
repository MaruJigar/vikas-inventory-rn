import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BackgroundJobService } from './background-job.service';
import { BackgroundJobQueryDto } from './dto/background-job-query.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';

@ApiTags('Background Jobs')
@Controller('background-jobs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('bearer')
export class BackgroundJobController {
  constructor(private readonly backgroundJobService: BackgroundJobService) {}

  @Get('performance')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Get Background Job Performance & Metrics Report' })
  async getPerformanceReport(@Query() query: BackgroundJobQueryDto) {
    return this.backgroundJobService.getPerformanceReport(query);
  }
}

