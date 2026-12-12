import { IsString, IsOptional, IsNumber, IsUUID, ValidateIf, MaxLength, IsNotEmpty } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProductDto {
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  @ApiPropertyOptional({ description: 'Category id', nullable: true })
  category_id?: string | null;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ApiPropertyOptional({ description: 'Name' })
  name?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Sku' })
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ApiPropertyOptional({ description: 'HSN code' })
  hsn_code?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Unit' })
  unit?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Description' })
  description?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Product image url' })
  product_image_url?: string;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Mrp' })
  mrp?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Gst percent' })
  gst_percent?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Distributor discount percent' })
  distributor_discount_percent?: number;

  @IsOptional()
  @IsNumber()
  @ApiPropertyOptional({ description: 'Special discount percent' })
  special_discount_percent?: number;
}
