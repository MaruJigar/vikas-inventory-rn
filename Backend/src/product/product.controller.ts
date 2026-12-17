import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ProductService } from './product.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductListQueryDto } from './dto/product-list-query.dto';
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
import { Product } from './product.entity';

@Controller('products')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Product')
export class ProductController {
  constructor(private productService: ProductService) {}

  @RequirePermissions('products:create')
  @Post()
  @ApiOperation({ summary: 'Create Product' })
  @ApiBearerAuth('bearer')
  createProduct(@Request() req, @Body() dto: CreateProductDto) {
    return this.productService.createProduct(req.user.userId, req.user.role, dto);
  }

  @RequirePermissions('products:view')
  @Get()
  @ApiOperation({ summary: 'Get Products' })
  @ApiBearerAuth('bearer')
  @ApiPaginatedResponse(Product)
  getProducts(@Request() req, @Query() query: ProductListQueryDto) {
    return this.productService.getProducts(
      req.user.userId,
      req.user.role,
      query,
    );
  }

  @RequirePermissions('products:view')
  @Get(':id')
  @ApiOperation({ summary: 'Get Product by ID' })
  @ApiBearerAuth('bearer')
  getProductById(@Request() req, @Param('id') id: string) {
    return this.productService.getProductById(req.user.userId, req.user.role, id);
  }

  @RequirePermissions('products:update')
  @Put(':id')
  @ApiOperation({ summary: 'Update Product' })
  @ApiBearerAuth('bearer')
  updateProduct(
    @Request() req,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.updateProduct(req.user.userId, req.user.role, id, dto);
  }

  @RequirePermissions('products:delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete Product' })
  @ApiBearerAuth('bearer')
  deleteProduct(@Request() req, @Param('id') id: string) {
    return this.productService.deleteProduct(req.user.userId, req.user.role, id);
  }
}
