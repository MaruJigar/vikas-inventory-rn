import {
  IsOptional,
  IsBoolean,
  IsString,
  IsUUID,
  IsNumber,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ListQueryDto } from '../../common/dto/list-query.dto';

export class ProductListQueryDto extends ListQueryDto {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @ApiPropertyOptional({ description: 'Filter only own products' })
  own_products_only?: boolean;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Filter by product name (partial match)' })
  name?: string;

  @IsOptional()
  @ValidateIf(
    (o) =>
      o.category_id !== undefined &&
      o.category_id !== '' &&
      o.category_id !== 'uncategorized',
  )
  @IsUUID()
  @ApiPropertyOptional({
    description: 'Filter by category ID (or "uncategorized" for no category)',
  })
  category_id?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: 'Filter by category name (partial match)',
  })
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @ApiPropertyOptional({ description: 'Filter by exact MRP' })
  mrp?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @ApiPropertyOptional({ description: 'Minimum MRP filter' })
  minMrp?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @ApiPropertyOptional({ description: 'Maximum MRP filter' })
  maxMrp?: number;
}
