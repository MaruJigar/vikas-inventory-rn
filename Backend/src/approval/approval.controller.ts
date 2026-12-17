import {
  Controller,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Get,
  Query,
} from '@nestjs/common';
import { ApprovalService } from './approval.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
import { ReviewApprovalDto } from './dto/review-approval.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { ApiPaginatedResponse } from '../common/decorators/api-paginated-response.decorator';
import { ApprovalRequest } from './approval-request.entity';

@Controller('approvals')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Approval')
export class ApprovalController {
  constructor(private approvalService: ApprovalService) {}

  @RequirePermissions('approvals:view')
  @Get('pending')
  @ApiOperation({ summary: 'Get Pending' })
  @ApiBearerAuth('bearer')
  @ApiPaginatedResponse(ApprovalRequest)
  getPending(@Request() req, @Query() query: ListQueryDto) {
    return this.approvalService.getPendingRequests(req.user, query);
  }

  @RequirePermissions('approvals:view')
  @Get(':id')
  @ApiOperation({ summary: 'Get details' })
  @ApiBearerAuth('bearer')
  getDetails(@Param('id') id: string, @Request() req) {
    return this.approvalService.getApprovalById(id, req.user);
  }

  @RequirePermissions('approvals:update')
  @Post(':id/review')
  @ApiOperation({ summary: 'Review' })
  @ApiBearerAuth('bearer')
  review(
    @Param('id') id: string,
    @Body() dto: ReviewApprovalDto,
    @Request() req,
  ) {
    return this.approvalService.reviewRequest(
      id,
      req.user,
      dto.status,
      dto.rejection_reason,
    );
  }
}
