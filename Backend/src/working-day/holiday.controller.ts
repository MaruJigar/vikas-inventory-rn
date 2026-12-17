import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { HolidayService } from './holiday.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../role-permission/permissions.guard';
import { RequirePermissions } from '../role-permission/permissions.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { ApiPaginatedResponse } from '../common/decorators/api-paginated-response.decorator';
import { Holiday } from './holiday.entity';

@Controller('distributors/:distributorId/holidays')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Holidays')
@ApiBearerAuth('bearer')
export class HolidayController {
  constructor(private readonly holidayService: HolidayService) {}

  @Post()
  @RequirePermissions('attendance:create')
  @ApiOperation({ summary: 'Create holiday' })
  create(
    @Request() req,
    @Param('distributorId') distributorId: string,
    @Body() createHolidayDto: CreateHolidayDto,
  ) {
    return this.holidayService.create(req.user.userId, req.user.role, distributorId, createHolidayDto);
  }

  @Get()
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'List holidays' })
  @ApiPaginatedResponse(Holiday)
  findAll(
    @Request() req,
    @Param('distributorId') distributorId: string,
    @Query() query: ListQueryDto,
  ) {
    return this.holidayService.findAll(req.user.userId, req.user.role, distributorId, query);
  }

  @Get(':id')
  @RequirePermissions('attendance:view')
  @ApiOperation({ summary: 'Get holiday by ID' })
  findOne(@Request() req, @Param('id') id: string) {
    return this.holidayService.findOne(req.user.userId, req.user.role, id);
  }

  @Patch(':id')
  @RequirePermissions('attendance:update')
  @ApiOperation({ summary: 'Update holiday' })
  update(
    @Request() req,
    @Param('id') id: string,
    @Body() updateHolidayDto: UpdateHolidayDto,
  ) {
    return this.holidayService.update(req.user.userId, req.user.role, id, updateHolidayDto);
  }

  @Delete(':id')
  @RequirePermissions('attendance:delete')
  @ApiOperation({ summary: 'Delete holiday' })
  remove(@Request() req, @Param('id') id: string) {
    return this.holidayService.remove(req.user.userId, req.user.role, id);
  }
}
