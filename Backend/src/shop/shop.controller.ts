import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ShopService } from './shop.service';
import { CreateShopDto } from './dto/create-shop.dto';
import { UpdateShopDto } from './dto/update-shop.dto';
import { CheckDuplicateDto } from './dto/check-duplicate.dto';
import { VerificationAuditQueryDto } from './dto/verification-audit-query.dto';
import { ShopDuplicateDetectionService } from '../shop-duplicate-detection/shop-duplicate-detection.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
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
import { Shop } from './shop.entity';
import { ManufacturerShopDto } from './dto/manufacturer-shop.dto';

@Controller('shops')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Shop')
export class ShopController {
  constructor(
    private readonly shopService: ShopService,
    private readonly duplicateDetectionService: ShopDuplicateDetectionService,
  ) {}

  @RequirePermissions('shops:create')
  @Post('check-duplicate')
  @ApiOperation({ summary: 'Check Duplicate' })
  @ApiBearerAuth('bearer')
  async checkDuplicate(@Body() dto: CheckDuplicateDto) {
    const distributorId: any = null;
    return this.duplicateDetectionService.checkDuplicate(
      distributorId,
      dto.phone || '',
      dto.name,
      dto.city_id,
      dto.state_id,
    );
  }

  @RequirePermissions('shops:create')
  @Post()
  @ApiOperation({ summary: 'Create Shop' })
  @ApiBearerAuth('bearer')
  createShop(@Body() dto: CreateShopDto, @Request() req) {
    return this.shopService.createShop(dto, req.user.userId, req.user.role);
  }

  @RequirePermissions('shops:view')
  @Get('manufacturer')
  @ApiOperation({ summary: 'Get Manufacturer Shops (Restricted View)' })
  @ApiBearerAuth('bearer')
  @ApiPaginatedResponse(ManufacturerShopDto)
  getManufacturerShops(@Request() req, @Query() query: ListQueryDto) {
    return this.shopService.getManufacturerShops(req.user.userId, query);
  }

  @RequirePermissions('shops:view')
  @Get()
  @ApiOperation({ summary: 'Get Shops' })
  @ApiBearerAuth('bearer')
  @ApiPaginatedResponse(Shop)
  getShops(@Request() req, @Query() query: ListQueryDto) {
    return this.shopService.getShops(req.user.userId, req.user.role, query);
  }

  @RequirePermissions('shops:view')
  @Get('duplicate-audit')
  @ApiOperation({ summary: 'Get Shop Duplicate Detection Audit Logs' })
  @ApiBearerAuth('bearer')
  getDuplicateAudit(@Query() query: ListQueryDto) {
    return this.duplicateDetectionService.getDuplicateAudit(query);
  }

  @RequirePermissions('shops:view')
  @Get('verification-audit')
  @ApiOperation({ summary: 'Get Shop Photo & Verification Audit' })
  @ApiBearerAuth('bearer')
  getVerificationAudit(@Query() query: VerificationAuditQueryDto) {
    return this.shopService.getVerificationAudit(query);
  }

  @RequirePermissions('shops:view')
  @Get(':id/order-history-card')
  @ApiOperation({ summary: 'Get Retailer Outstanding & Order History Card' })
  @ApiBearerAuth('bearer')
  getShopOrderHistoryCard(@Param('id') id: string, @Request() req) {
    return this.shopService.getShopOrderHistoryCard(id, req.user.userId, req.user.role);
  }

  @RequirePermissions('shops:view')
  @Get(':id')
  @ApiOperation({ summary: 'Get Shop By Id' })
  @ApiBearerAuth('bearer')
  getShopById(@Param('id') id: string, @Request() req) {
    return this.shopService.getShopById(id, req.user.userId, req.user.role);
  }

  @RequirePermissions('shops:update')
  @Patch(':id')
  @ApiOperation({ summary: 'Update Shop' })
  @ApiBearerAuth('bearer')
  updateShop(
    @Param('id') id: string,
    @Body() dto: UpdateShopDto,
    @Request() req,
  ) {
    return this.shopService.updateShop(id, dto, req.user.userId, req.user.role);
  }

  @RequirePermissions('shops:delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete Shop' })
  @ApiBearerAuth('bearer')
  deleteShop(@Param('id') id: string, @Request() req) {
    return this.shopService.deleteShop(id, req.user.userId, req.user.role);
  }
}
