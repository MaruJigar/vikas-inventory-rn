import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Query } from '@nestjs/common';
import { CategoryService } from './category.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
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

@Controller('product-categories')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Category')
export class CategoryController {
  constructor(private categoryService: CategoryService) {}

  @RequirePermissions('product_categories:create')
  @Post()
  @ApiOperation({ summary: 'Create Category' })
  @ApiBearerAuth('bearer')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.categoryService.createCategory(dto);
  }

  @RequirePermissions('product_categories:view')
  @Get()
  @ApiOperation({ summary: 'Get All Categories' })
  @ApiBearerAuth('bearer')
  getAllCategories(@Query() queryDto: ListQueryDto) {
    return this.categoryService.getAllCategories(queryDto);
  }

  @RequirePermissions('product_categories:update')
  @Patch(':id')
  @ApiOperation({ summary: 'Update Category' })
  @ApiBearerAuth('bearer')
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoryService.updateCategory(id, dto);
  }

  @RequirePermissions('product_categories:delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete Category' })
  @ApiBearerAuth('bearer')
  deleteCategory(@Param('id') id: string) {
    return this.categoryService.deleteCategory(id);
  }
}
