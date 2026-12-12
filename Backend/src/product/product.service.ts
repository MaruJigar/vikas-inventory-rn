import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In } from 'typeorm';
import { Product } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductListQueryDto } from './dto/product-list-query.dto';
import { ProductPricingService } from '../product-pricing/product-pricing.service';
import { Distributor } from '../distributor/distributor.entity';
import { Manufacturer } from '../manufacturer/manufacturer.entity';
import { Salesman } from '../salesman/salesman.entity';
import { ManufacturerDistributor } from '../distributor/manufacturer-distributor.entity';
import { PaginatedResponse } from '../common/interfaces/paginated-response.interface';
import { UploadedFile } from '../shop-image/uploaded-file.entity';
import * as fs from 'fs';
import { join } from 'path';
import { promises as fsPromises } from 'fs';
import { randomUUID } from 'crypto';
import { getUploadRoot } from '../common/utils/upload-path.util';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product) private productRepo: Repository<Product>,
    @InjectRepository(Distributor)
    private distributorRepo: Repository<Distributor>,
    @InjectRepository(Manufacturer)
    private manufacturerRepo: Repository<Manufacturer>,
    @InjectRepository(UploadedFile)
    private fileRepo: Repository<UploadedFile>,
    private pricingService: ProductPricingService,
  ) { }

  private async ensureUniqueProductName(
    name: string,
    excludeProductId?: string,
  ): Promise<string> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new BadRequestException('Product name cannot be empty');
    }

    const qb = this.productRepo
      .createQueryBuilder('product')
      .where('LOWER(TRIM(product.name)) = LOWER(:name)', {
        name: trimmedName,
      });

    if (excludeProductId) {
      qb.andWhere('product.id != :excludeProductId', { excludeProductId });
    }

    const existing = await qb.getOne();
    if (existing) {
      throw new ConflictException(
        `A product with the name "${trimmedName}" already exists.`,
      );
    }

    return trimmedName;
  }

  async createProduct(userId: string, role: string, dto: CreateProductDto) {
    dto.name = await this.ensureUniqueProductName(dto.name);
    if (role !== 'SUPER_ADMIN') {
      if (dto.product_source === 'MANUFACTURER_CREATED') {
        const profile = await this.manufacturerRepo.findOne({
          where: { user_id: userId },
        });
        if (!profile)
          throw new ForbiddenException(
            'Cannot create product for another manufacturer',
          );
        dto.manufacturer_id = profile.id;
        dto.distributor_id = undefined;
      } else if (dto.product_source === 'DISTRIBUTOR_CREATED') {
        const profile = await this.distributorRepo.findOne({
          where: { user_id: userId },
        });
        if (!profile) {
          throw new ForbiddenException(
            'Cannot create product for another distributor',
          );
        }

        if (profile.is_internal_distributor) {
          if (!dto.manufacturer_id) {
            throw new BadRequestException('Manufacturer ID is required for internal distributor products');
          }
          dto.distributor_id = undefined;
          dto.external_manufacturer_name = undefined;
        } else {
          dto.manufacturer_id = undefined;
          dto.distributor_id = profile.id;
          if (!dto.external_manufacturer_name) {
            throw new BadRequestException(
              'Distributor products must define external manufacturer name',
            );
          }
        }
      }
    }

    const product = this.productRepo.create({
      ...dto,
      created_by_user_id: userId,
    });
    const savedProduct = await this.productRepo.save(product);

    if (savedProduct.product_image_url) {
      const urls = savedProduct.product_image_url.split(',').filter(Boolean).map(u => u.trim());
      if (urls.length > 0) {
        const files = await this.fileRepo.find({
          where: {
            entity_type: 'PRODUCT',
            entity_id: IsNull(),
            file_url: In(urls),
          },
        });
        if (files.length > 0) {
          for (const file of files) {
            file.entity_id = savedProduct.id;
          }
          await this.fileRepo.save(files);
        }
      }
    }

    if (savedProduct.product_image_url) {
      await this.renameProductImages(savedProduct);
    }

    return savedProduct;
  }

  async getProducts(
    userId: string,
    role: string,
    queryDto: ProductListQueryDto,
  ): Promise<PaginatedResponse<Product>> {
    const {
      page = 1,
      limit = 20,
      search,
      name,
      category_id,
      category,
      mrp,
      minMrp,
      maxMrp,
      startDate,
      endDate,
      sortBy,
      sortOrder = 'DESC',
    } = queryDto;
    const skip = (page - 1) * limit;

    const qb = this.productRepo.createQueryBuilder('product')
      .leftJoinAndSelect('product.manufacturer', 'manufacturer')
      .leftJoinAndSelect('product.distributor', 'distributor')
      .leftJoinAndSelect('product.category', 'category');

    // Ownership Enforcement
    if (role === 'MANUFACTURER_ADMIN') {
      const profile = await this.manufacturerRepo.findOne({
        where: { user_id: userId },
      });
      if (!profile)
        throw new ForbiddenException('Manufacturer profile not found');
      // Manufacturer sees their own products + maybe their distributors' products.
      // We'll restrict to their own for strict isolation as defined.
      qb.andWhere('product.manufacturer_id = :mfrId', { mfrId: profile.id });
    } else if (role === 'DISTRIBUTOR_ADMIN') {
      const profile = await this.distributorRepo.findOne({
        where: { user_id: userId },
      });
      if (!profile)
        throw new ForbiddenException('Distributor profile not found');

      const manufacturerDistributors = await this.productRepo.manager.find(
        ManufacturerDistributor,
        { where: { distributor_id: profile.id, status: 'APPROVED' } },
      );
      const mfrIds = manufacturerDistributors.map(md => md.manufacturer_id);

      if (mfrIds.length > 0 && !queryDto.own_products_only) {
        qb.andWhere(
          '(product.distributor_id = :distId OR product.manufacturer_id IN (:...mfrIds))',
          { distId: profile.id, mfrIds }
        );
      } else {
        qb.andWhere('product.distributor_id = :distId', { distId: profile.id });
      }
    } else if (role === 'SALESMAN') {
      const profile = await this.productRepo.manager.findOne(Salesman, {
        where: { user_id: userId },
      });
      if (!profile)
        throw new ForbiddenException('Salesman profile not found');

      const manufacturerDistributors = await this.productRepo.manager.find(
        ManufacturerDistributor,
        { where: { distributor_id: profile.distributor_id, status: 'APPROVED' } },
      );
      const mfrIds = manufacturerDistributors.map(md => md.manufacturer_id);

      if (mfrIds.length > 0) {
        qb.andWhere(
          '(product.distributor_id = :distId OR product.manufacturer_id IN (:...mfrIds))',
          { distId: profile.distributor_id, mfrIds }
        );
      } else {
        qb.andWhere('product.distributor_id = :distId', { distId: profile.distributor_id });
      }
    }

    // Active / Inactive Visibility Rules
    if (role !== 'SUPER_ADMIN') {
      qb.andWhere('(product.is_active = true OR product.created_by_user_id = :userId)', { userId });
    }

    // Search
    if (search) {
      qb.andWhere(
        '(product.name ILIKE :search OR product.sku ILIKE :search OR product.hsn_code ILIKE :search)',
        {
          search: `%${search}%`,
        },
      );
    }

    // Filters: Name, Category, MRP, Created At
    if (name?.trim()) {
      qb.andWhere('product.name ILIKE :filterName', {
        filterName: `%${name.trim()}%`,
      });
    }

    if (category_id === 'uncategorized') {
      qb.andWhere('product.category_id IS NULL');
    } else if (category_id) {
      qb.andWhere('product.category_id = :categoryId', {
        categoryId: category_id,
      });
    }

    if (category?.trim()) {
      qb.andWhere('category.name ILIKE :categoryName', {
        categoryName: `%${category.trim()}%`,
      });
    }

    if (mrp !== undefined && mrp !== null) {
      qb.andWhere('product.mrp = :mrp', { mrp });
    }
    if (minMrp !== undefined && minMrp !== null) {
      qb.andWhere('product.mrp >= :minMrp', { minMrp });
    }
    if (maxMrp !== undefined && maxMrp !== null) {
      qb.andWhere('product.mrp <= :maxMrp', { maxMrp });
    }

    if (startDate) {
      qb.andWhere('product.created_at >= :startDate', {
        startDate: new Date(startDate),
      });
    }
    if (endDate) {
      const parsedEndDate = /^\d{4}-\d{2}-\d{2}$/.test(endDate)
        ? new Date(`${endDate}T23:59:59.999Z`)
        : new Date(endDate);
      qb.andWhere('product.created_at <= :endDate', {
        endDate: parsedEndDate,
      });
    }

    // Sorting
    const sortColumnMap: Record<string, string> = {
      name: 'product.name',
      category: 'category.name',
      category_id: 'category.name',
      mrp: 'product.mrp',
      price: 'product.mrp',
      created_at: 'product.created_at',
      updated_at: 'product.updated_at',
      hsn_code: 'product.hsn_code',
    };
    const orderDirection: 'ASC' | 'DESC' =
      sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const sortColumn = (sortBy && sortColumnMap[sortBy]) || 'product.created_at';
    qb.orderBy(sortColumn, orderDirection);
    if (sortColumn !== 'product.created_at') {
      qb.addOrderBy('product.created_at', 'DESC');
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  async getProductById(userId: string, role: string, productId: string) {
    const qb = this.productRepo.createQueryBuilder('product')
      .leftJoinAndSelect('product.manufacturer', 'manufacturer')
      .leftJoinAndSelect('product.distributor', 'distributor')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.id = :productId', { productId });

    // Active / Inactive Visibility Rules
    if (role !== 'SUPER_ADMIN') {
      qb.andWhere('(product.is_active = true OR product.created_by_user_id = :userId)', { userId });
    }

    const product = await qb.getOne();
    
    if (!product) throw new NotFoundException('Product not found');

    // Ownership Enforcement (Read)
    if (role === 'MANUFACTURER_ADMIN') {
      const profile = await this.manufacturerRepo.findOne({
        where: { user_id: userId },
      });
      if (!profile || profile.id !== product.manufacturer_id) {
        throw new ForbiddenException('Unauthorized to view this product');
      }
    } else if (role === 'DISTRIBUTOR_ADMIN') {
      const profile = await this.distributorRepo.findOne({
        where: { user_id: userId },
      });
      if (!profile) throw new ForbiddenException('Distributor profile not found');

      const mds = await this.productRepo.manager.find(ManufacturerDistributor, {
        where: { distributor_id: profile.id, status: 'APPROVED' },
      });
      const mfrIds = mds.map((md) => md.manufacturer_id);

      const canView = product.distributor_id === profile.id || (product.manufacturer_id && mfrIds.includes(product.manufacturer_id));
      if (!canView) throw new ForbiddenException('Unauthorized to view this product');
    } else if (role === 'SALESMAN') {
      const profile = await this.productRepo.manager.findOne(Salesman, {
        where: { user_id: userId },
      });
      if (!profile) throw new ForbiddenException('Salesman profile not found');

      const mds = await this.productRepo.manager.find(ManufacturerDistributor, {
        where: { distributor_id: profile.distributor_id, status: 'APPROVED' },
      });
      const mfrIds = mds.map((md) => md.manufacturer_id);

      const canView = product.distributor_id === profile.distributor_id || (product.manufacturer_id && mfrIds.includes(product.manufacturer_id));
      if (!canView) throw new ForbiddenException('Unauthorized to view this product');
    }

    return product;
  }

  async updateProduct(
    userId: string,
    role: string,
    productId: string,
    dto: UpdateProductDto,
  ) {
    const product = await this.productRepo.findOne({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Product not found');

    // Verify ownership
    if (role !== 'SUPER_ADMIN') {
      if (product.product_source === 'MANUFACTURER_CREATED') {
        const profile = await this.manufacturerRepo.findOne({
          where: { user_id: userId },
        });
        if (!profile || profile.id !== product.manufacturer_id)
          throw new ForbiddenException('Unauthorized to modify this product');
      } else if (product.product_source === 'DISTRIBUTOR_CREATED') {
        const profile = await this.distributorRepo.findOne({
          where: { user_id: userId },
        });
        if (!profile || (!profile.is_internal_distributor && profile.id !== product.distributor_id))
          throw new ForbiddenException('Unauthorized to modify this product');
      }
    }

    // Prevent modifying another user's inactive product
    if (role !== 'SUPER_ADMIN' && !product.is_active && product.created_by_user_id !== userId) {
      throw new ForbiddenException('Unauthorized to modify this inactive product');
    }

    if (dto.name !== undefined) {
      dto.name = await this.ensureUniqueProductName(dto.name, productId);
    }

    // Check if price history needs logging
    const priceChanged =
      (dto.mrp !== undefined && dto.mrp !== product.mrp) ||
      (dto.gst_percent !== undefined &&
        dto.gst_percent !== product.gst_percent) ||
      (dto.distributor_discount_percent !== undefined &&
        dto.distributor_discount_percent !==
        product.distributor_discount_percent) ||
      (dto.special_discount_percent !== undefined &&
        dto.special_discount_percent !== product.special_discount_percent);

    if (priceChanged) {
      await this.pricingService.logPriceChange(
        product.id,
        product,
        dto,
        userId,
        'Price or discount update',
      );
    }

    const oldImageUrl = product.product_image_url;

    Object.assign(product, dto);
    const savedProduct = await this.productRepo.save(product);

    if (
      dto.product_image_url !== undefined &&
      dto.product_image_url !== oldImageUrl &&
      oldImageUrl
    ) {
      const oldUrls = oldImageUrl.split(',').filter(Boolean).map(u => u.trim());
      const newUrls = (dto.product_image_url || '').split(',').filter(Boolean).map(u => u.trim());
      const removedUrls = oldUrls.filter(u => !newUrls.includes(u));
      
      if (removedUrls.length > 0) {
        const oldFiles = await this.fileRepo.find({
          where: {
            entity_type: 'PRODUCT',
            entity_id: product.id,
            file_url: In(removedUrls),
          },
        });
        if (oldFiles.length > 0) {
          const cleanupDate = new Date();
          cleanupDate.setDate(cleanupDate.getDate() + 7);
          for (const oldFile of oldFiles) {
            oldFile.cleanup_after = cleanupDate;
          }
          await this.fileRepo.save(oldFiles);
        }
      }
    }

    if (
      dto.product_image_url !== undefined &&
      dto.product_image_url !== oldImageUrl
    ) {
      const newUrls = (dto.product_image_url || '').split(',').filter(Boolean).map(u => u.trim());
      if (newUrls.length > 0) {
        const newFiles = await this.fileRepo.find({
          where: {
            entity_type: 'PRODUCT',
            entity_id: IsNull(),
            file_url: In(newUrls),
          },
        });
        if (newFiles.length > 0) {
          for (const newFile of newFiles) {
            newFile.entity_id = product.id;
          }
          await this.fileRepo.save(newFiles);
        }
      }
    }

    if (savedProduct.product_image_url) {
      await this.renameProductImages(savedProduct);
    }

    return savedProduct;
  }

  async deleteProduct(userId: string, role: string, productId: string) {
    const product = await this.productRepo.findOne({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Product not found');

    // Verify ownership
    if (role !== 'SUPER_ADMIN') {
      if (product.product_source === 'MANUFACTURER_CREATED') {
        const profile = await this.manufacturerRepo.findOne({
          where: { user_id: userId },
        });
        if (!profile || profile.id !== product.manufacturer_id)
          throw new ForbiddenException('Unauthorized to delete this product');
      } else if (product.product_source === 'DISTRIBUTOR_CREATED') {
        const profile = await this.distributorRepo.findOne({
          where: { user_id: userId },
        });
        if (!profile || (!profile.is_internal_distributor && profile.id !== product.distributor_id))
          throw new ForbiddenException('Unauthorized to delete this product');
      }
    }

    // Prevent deleting another user's inactive product
    if (role !== 'SUPER_ADMIN' && !product.is_active && product.created_by_user_id !== userId) {
      throw new ForbiddenException('Unauthorized to delete this inactive product');
    }

    await this.productRepo.softDelete(productId);

    if (product.product_image_url) {
      const file = await this.fileRepo.findOne({
        where: {
          entity_type: 'PRODUCT',
          entity_id: product.id,
          file_url: product.product_image_url,
        },
      });
      if (file) {
        const cleanupDate = new Date();
        cleanupDate.setDate(cleanupDate.getDate() + 7);
        file.cleanup_after = cleanupDate;
        await this.fileRepo.save(file);
      }
    }

    return { message: 'Product deleted successfully' };
  }
  private async renameProductImages(product: Product): Promise<void> {
    if (!product.product_image_url) return;

    const safeName =
      (product.name || 'Product')
        .replace(/[^a-zA-Z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'Product';
    const shortId = product.id.split('-')[0];
    const baseName = `${safeName}-${shortId}`;

    const urls = product.product_image_url
      .split(',')
      .filter(Boolean)
      .map((u) => u.trim());
    if (urls.length === 0) return;

    const files = await this.fileRepo.find({
      where: {
        entity_type: 'PRODUCT',
        entity_id: product.id,
        cleanup_after: IsNull(),
      },
    });

    const newUrls: string[] = [];
    let updated = false;

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const fileRecord = files.find((f) => f.file_url === url);
      const currentFilename = url.split('/').pop() || '';
      const alreadyNamedForProduct = currentFilename.startsWith(`${baseName}-`);

      if (alreadyNamedForProduct) {
        newUrls.push(url);
        continue;
      }

      if (fileRecord && fileRecord.file_url) {
        const oldRelativePath = fileRecord.file_url.replace('/uploads/', '');
        const oldFilePath = join(getUploadRoot(), oldRelativePath);

        const extMatch =
          fileRecord.original_file_name?.match(/\.([^\.]+)$/) ||
          fileRecord.file_url.match(/\.([^\.]+)$/);
        const ext = extMatch ? extMatch[1] : 'jpg';

        const uniqueSuffix = randomUUID().slice(0, 6);
        const newFilename = `${baseName}-${i + 1}-${uniqueSuffix}.${ext}`;
        const newRelativePath = join('products', newFilename);
        const newFilePath = join(getUploadRoot(), newRelativePath);
        const newFileUrl = `/uploads/${newRelativePath.replace(/\\/g, '/')}`;

        if (newFileUrl === url) {
          newUrls.push(url);
          continue;
        }

        try {
          if (fs.existsSync(oldFilePath)) {
            if (fs.existsSync(newFilePath) && oldFilePath !== newFilePath) {
              await fsPromises.unlink(newFilePath);
            }
            await fsPromises.rename(oldFilePath, newFilePath);
          }

          fileRecord.file_url = newFileUrl;
          if (fileRecord.compressed_file_url === url) {
            fileRecord.compressed_file_url = newFileUrl;
          }
          await this.fileRepo.save(fileRecord);

          newUrls.push(newFileUrl);
          updated = true;
        } catch (err) {
          console.error(
            `Failed to rename file ${oldFilePath} to ${newFilePath}`,
            err,
          );
          newUrls.push(url);
        }
      } else {
        newUrls.push(url);
      }
    }

    if (updated) {
      product.product_image_url = newUrls.join(',');
      await this.productRepo.save(product);
    }
  }
}
