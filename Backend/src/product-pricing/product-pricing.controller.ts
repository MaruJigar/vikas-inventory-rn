import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ProductPricingService } from './product-pricing.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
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

@Controller('product-pricing')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('ProductPricing')
export class ProductPricingController {
  constructor(private pricingService: ProductPricingService) {}

  @RequirePermissions('products:view')
  @Get('products/:id/history')
  @ApiOperation({ summary: 'Get History' })
  @ApiBearerAuth('bearer')
  getHistory(@Param('id') id: string) {
    return this.pricingService.getHistory(id);
  }
}
