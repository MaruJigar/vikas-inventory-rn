import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Product } from './product.entity';
import { Distributor } from '../distributor/distributor.entity';
import { Manufacturer } from '../manufacturer/manufacturer.entity';
import { ProductPricingService } from '../product-pricing/product-pricing.service';
import {
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { UploadedFile } from '../shop-image/uploaded-file.entity';

describe('ProductService', () => {
  let service: ProductService;

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getOne: jest.fn().mockResolvedValue(null),
    getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  };

  const mockProductRepo = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
  };

  const mockDistributorRepo = {
    findOne: jest.fn(),
  };

  const mockManufacturerRepo = {
    findOne: jest.fn(),
  };

  const mockPricingService = {
    logPriceChange: jest.fn(),
  };

  const mockFileRepo = {
    findOne: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: getRepositoryToken(Product), useValue: mockProductRepo },
        {
          provide: getRepositoryToken(Distributor),
          useValue: mockDistributorRepo,
        },
        {
          provide: getRepositoryToken(Manufacturer),
          useValue: mockManufacturerRepo,
        },
        {
          provide: getRepositoryToken(UploadedFile),
          useValue: mockFileRepo,
        },
        { provide: ProductPricingService, useValue: mockPricingService },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockQueryBuilder.getOne.mockResolvedValue(null);
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);
  });

  describe('createProduct', () => {
    it('should throw ForbiddenException if manufacturer tries to create for another manufacturer', async () => {
      mockManufacturerRepo.findOne.mockResolvedValue(null);
      await expect(
        service.createProduct('user-id', 'MANUFACTURER_ADMIN', {
          product_source: 'MANUFACTURER_CREATED',
          manufacturer_id: 'fake-id',
          name: 'Test',
          mrp: 100,
        } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should create product if manufacturer matches profile', async () => {
      mockManufacturerRepo.findOne.mockResolvedValue({ id: 'real-man-id' });
      mockProductRepo.create.mockReturnValue({ id: 'prod1' });
      mockProductRepo.save.mockResolvedValue({ id: 'prod1' });

      const result = await service.createProduct('user-id', 'MANUFACTURER_ADMIN', {
        product_source: 'MANUFACTURER_CREATED',
        manufacturer_id: 'real-man-id',
        name: 'Test',
        mrp: 100,
      } as any);
      expect(result.id).toBe('prod1');
    });

    it('should throw BadRequestException if distributor creates without external_manufacturer_name', async () => {
      mockDistributorRepo.findOne.mockResolvedValue({ id: 'dist-id' });
      await expect(
        service.createProduct('user-id', 'DISTRIBUTOR_ADMIN', {
          product_source: 'DISTRIBUTOR_CREATED',
          distributor_id: 'dist-id',
          name: 'Test',
          mrp: 100,
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException when product name already exists', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({
        id: 'existing-id',
        name: 'Tumbler',
      });

      await expect(
        service.createProduct('user-id', 'SUPER_ADMIN', {
          product_source: 'MANUFACTURER_CREATED',
          name: ' tumbler ',
          mrp: 100,
        } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('updateProduct', () => {
    it('should throw ConflictException when updating to another existing product name', async () => {
      mockProductRepo.findOne.mockResolvedValue({
        id: 'prod1',
        name: 'Old Name',
        product_source: 'MANUFACTURER_CREATED',
        manufacturer_id: 'man1',
        mrp: 100,
        created_by_user_id: 'user1',
      });
      mockManufacturerRepo.findOne.mockResolvedValue({ id: 'man1' });
      mockQueryBuilder.getOne.mockResolvedValue({
        id: 'prod2',
        name: 'Tumbler',
      });

      await expect(
        service.updateProduct('user1', 'MANUFACTURER_ADMIN', 'prod1', {
          name: 'Tumbler',
        }),
      ).rejects.toThrow(ConflictException);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.id != :excludeProductId',
        { excludeProductId: 'prod1' },
      );
    });
    it('should trigger ProductPricingService when mrp changes', async () => {
      mockProductRepo.findOne.mockResolvedValue({
        id: 'prod1',
        product_source: 'MANUFACTURER_CREATED',
        manufacturer_id: 'man1',
        mrp: 100,
        created_by_user_id: 'user1',
      });
      mockManufacturerRepo.findOne.mockResolvedValue({ id: 'man1' });
      mockProductRepo.save.mockResolvedValue({ id: 'prod1', mrp: 150 });

      await service.updateProduct('user1', 'MANUFACTURER_ADMIN', 'prod1', { mrp: 150 });
      expect(mockPricingService.logPriceChange).toHaveBeenCalledWith(
        'prod1',
        expect.anything(),
        { mrp: 150 },
        'user1',
        expect.any(String),
      );
    });

    it('should rename newly uploaded product image with a unique suffix and return updated url', async () => {
      const existingProduct = {
        id: '6a21dfa7-5424-467c-8223-c0cf06748a15',
        name: 'Tumbler',
        product_source: 'MANUFACTURER_CREATED',
        manufacturer_id: 'man1',
        mrp: 100,
        product_image_url: '/uploads/products/Tumbler-6a21dfa7-1.jpg',
        created_by_user_id: 'user1',
      };
      mockProductRepo.findOne.mockResolvedValue(existingProduct);
      mockManufacturerRepo.findOne.mockResolvedValue({ id: 'man1' });
      mockProductRepo.save.mockImplementation(async (p) => p);
      mockFileRepo.find
        .mockResolvedValueOnce([
          {
            id: 'old-file',
            file_url: '/uploads/products/Tumbler-6a21dfa7-1.jpg',
            cleanup_after: null,
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'new-file',
            entity_id: null,
            file_url: '/uploads/products/product_new-uuid.jpg',
            compressed_file_url: '/uploads/products/product_new-uuid.jpg',
            original_file_name: 'photo.jpg',
            cleanup_after: null,
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'new-file',
            entity_id: '6a21dfa7-5424-467c-8223-c0cf06748a15',
            file_url: '/uploads/products/product_new-uuid.jpg',
            compressed_file_url: '/uploads/products/product_new-uuid.jpg',
            original_file_name: 'photo.jpg',
            cleanup_after: null,
          },
        ]);

      const result = await service.updateProduct(
        'user1',
        'MANUFACTURER_ADMIN',
        '6a21dfa7-5424-467c-8223-c0cf06748a15',
        { product_image_url: '/uploads/products/product_new-uuid.jpg' },
      );

      expect(result.product_image_url).toMatch(
        /^\/uploads\/products\/Tumbler-6a21dfa7-1-[a-f0-9]{6}\.jpg$/,
      );
    });
  });

  describe('getProducts', () => {
    it('should filter by name, category_id, minMrp, maxMrp, and created_at range', async () => {
      await service.getProducts('admin-id', 'SUPER_ADMIN', {
        page: 1,
        limit: 20,
        name: 'Tumbler',
        category_id: 'cat-123',
        minMrp: 100,
        maxMrp: 500,
        startDate: '2026-12-01T00:00:00.000Z',
        endDate: '2026-12-12',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.name ILIKE :filterName',
        { filterName: '%Tumbler%' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.category_id = :categoryId',
        { categoryId: 'cat-123' },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.mrp >= :minMrp',
        { minMrp: 100 },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.mrp <= :maxMrp',
        { maxMrp: 500 },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.created_at >= :startDate',
        { startDate: new Date('2026-12-01T00:00:00.000Z') },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.created_at <= :endDate',
        { endDate: new Date('2026-12-12T23:59:59.999Z') },
      );
    });

    it('should filter uncategorized products when category_id is "uncategorized"', async () => {
      await service.getProducts('admin-id', 'SUPER_ADMIN', {
        category_id: 'uncategorized',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'product.category_id IS NULL',
      );
    });

    it('should filter by category name when category is provided', async () => {
      await service.getProducts('admin-id', 'SUPER_ADMIN', {
        category: 'Bottles',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.name ILIKE :categoryName',
        { categoryName: '%Bottles%' },
      );
    });

    it.each([
      ['name', 'asc', 'product.name', 'ASC'],
      ['category', 'ASC', 'category.name', 'ASC'],
      ['mrp', 'DESC', 'product.mrp', 'DESC'],
      ['created_at', 'ASC', 'product.created_at', 'ASC'],
    ])(
      'should sort by %s (%s) mapped to %s %s',
      async (sortBy, sortOrder, expectedCol, expectedDir) => {
        await service.getProducts('admin-id', 'SUPER_ADMIN', {
          sortBy,
          sortOrder: sortOrder as any,
        });

        expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
          expectedCol,
          expectedDir,
        );
      },
    );

    it('should default to product.created_at DESC for unknown sortBy', async () => {
      await service.getProducts('admin-id', 'SUPER_ADMIN', {
        sortBy: 'invalid_field',
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'product.created_at',
        'DESC',
      );
    });
  });
});
