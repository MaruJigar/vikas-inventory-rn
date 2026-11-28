import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UploadService } from './upload.service';
import { UploadedFile } from './uploaded-file.entity';
import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';
import { getUploadRoot } from '../common/utils/upload-path.util';

describe('UploadService', () => {
  let service: UploadService;
  let mockFileRepo: any;
  const createdFiles: string[] = [];

  beforeEach(async () => {
    mockFileRepo = {
      create: jest.fn().mockImplementation((dto) => ({ id: 'mock-uuid', ...dto })),
      save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UploadService,
        {
          provide: getRepositoryToken(UploadedFile),
          useValue: mockFileRepo,
        },
      ],
    }).compile();

    service = module.get<UploadService>(UploadService);
  });

  afterAll(async () => {
    for (const filePath of createdFiles) {
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (_) {}
      }
    }
  });

  it('should compress a large JPEG image during upload and reduce file size', async () => {
    // Generate an uncompressed 2000x2000 raw image
    const rawBuffer = await sharp({
      create: {
        width: 2000,
        height: 2000,
        channels: 3,
        background: { r: 220, g: 150, b: 100 },
      },
    })
      .jpeg({ quality: 100 }) // uncompressed/highest quality
      .toBuffer();

    const mockMulterFile: Express.Multer.File = {
      fieldname: 'image',
      originalname: 'test-large-photo.jpg',
      encoding: '7bit',
      mimetype: 'image/jpeg',
      buffer: rawBuffer,
      size: rawBuffer.length,
      stream: null as any,
      destination: '',
      filename: '',
      path: '',
    };

    const result = await service.processAndCompressImage(
      mockMulterFile,
      'test-user-id',
      'PRODUCT',
      null,
    );

    // Track for cleanup
    const relativePath = result.file_url.replace('/uploads/', '');
    const diskPath = path.join(getUploadRoot(), relativePath);
    createdFiles.push(diskPath);

    // Assertions
    expect(result).toBeDefined();
    expect(result.original_size_bytes).toBe(rawBuffer.length);
    expect(result.compression_applied).toBe(true);
    expect(result.compressed_size_bytes).toBeLessThan(rawBuffer.length);

    console.log(
      `[Upload Compression Test] Original: ${(result.original_size_bytes / 1024).toFixed(1)} KB -> Compressed: ${(result.compressed_size_bytes / 1024).toFixed(1)} KB (Saved: ${(((result.original_size_bytes - result.compressed_size_bytes) / result.original_size_bytes) * 100).toFixed(1)}%)`,
    );

    // Verify file on disk is the compressed version
    expect(fs.existsSync(diskPath)).toBe(true);
    const diskStats = fs.statSync(diskPath);
    expect(diskStats.size).toBe(result.compressed_size_bytes);
    expect(diskStats.size).toBeLessThan(rawBuffer.length);

    // Verify image dimensions were capped to max 1600
    const metadata = await sharp(diskPath).metadata();
    expect(metadata.width).toBeLessThanOrEqual(1600);
    expect(metadata.height).toBeLessThanOrEqual(1600);
  });

  it('should handle non-image files gracefully without crashing', async () => {
    const textBuffer = Buffer.from('Plain text content not an image');
    const mockTextFile: Express.Multer.File = {
      fieldname: 'document',
      originalname: 'notes.txt',
      encoding: '7bit',
      mimetype: 'text/plain',
      buffer: textBuffer,
      size: textBuffer.length,
      stream: null as any,
      destination: '',
      filename: '',
      path: '',
    };

    const result = await service.processAndCompressImage(
      mockTextFile,
      'test-user-id',
      'DOCUMENT',
      null,
    );

    const relativePath = result.file_url.replace('/uploads/', '');
    const diskPath = path.join(getUploadRoot(), relativePath);
    createdFiles.push(diskPath);

    expect(result.compression_applied).toBe(false);
    expect(result.compressed_size_bytes).toBe(textBuffer.length);
    expect(fs.existsSync(diskPath)).toBe(true);
  });
});
