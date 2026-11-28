import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UploadedFile } from './uploaded-file.entity';
import { randomUUID } from 'crypto';
import { join } from 'path';
import { promises as fsPromises } from 'fs';
import * as fs from 'fs';
import sharp from 'sharp';

import { getUploadRoot } from '../common/utils/upload-path.util';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);

  constructor(
    @InjectRepository(UploadedFile) private fileRepo: Repository<UploadedFile>,
  ) {}

  // Helper to map mimetype to extension
  private mimeToExt(mime: string): string {
    const map: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    return map[mime] ?? 'bin';
  }

  async processAndCompressImage(
    file: Express.Multer.File,
    userId: string,
    entityType: string,
    entityId: string | null,
  ): Promise<UploadedFile> {
    if (!file) throw new BadRequestException('No file uploaded');

    // Generate unique file name
    const ext = this.mimeToExt(file.mimetype);

    const ENTITY_FOLDER_MAP = {
      PRODUCT: 'products',
      SHOP: 'shops',
      USER: 'users',
      DOCUMENT: 'documents',
      MANUFACTURER: 'manufacturers',
      DISTRIBUTOR: 'distributors',
    } as const;

    const folder =
      ENTITY_FOLDER_MAP[entityType as keyof typeof ENTITY_FOLDER_MAP] ?? 'misc';

    const prefix = entityType ? entityType.toLowerCase() : 'misc';
    const filename = `${prefix}_${randomUUID()}.${ext}`;

    const relativePath = join(folder, filename);
    const dirPath = join(getUploadRoot(), folder);
    const filePath = join(getUploadRoot(), relativePath);

    // Ensure directory exists
    await fsPromises.mkdir(dirPath, { recursive: true });

    let finalBuffer: Buffer = file.buffer;
    let compressionApplied = false;

    // Compress image if MIME type is an image
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      try {
        let pipeline = sharp(file.buffer).rotate();

        // Limit dimensions to a max of 1600x1600 for web/mobile optimization
        pipeline = pipeline.resize(1600, 1600, {
          fit: 'inside',
          withoutEnlargement: true,
        });

        if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') {
          pipeline = pipeline.jpeg({ quality: 80, mozjpeg: true });
        } else if (file.mimetype === 'image/png') {
          pipeline = pipeline.png({ quality: 80, compressionLevel: 8 });
        } else if (file.mimetype === 'image/webp') {
          pipeline = pipeline.webp({ quality: 80 });
        }

        const compressedBuffer = await pipeline.toBuffer();

        // Only use compressed buffer if it resulted in smaller size or was resized
        if (compressedBuffer && compressedBuffer.length < file.buffer.length) {
          finalBuffer = compressedBuffer;
          compressionApplied = true;
          const savingsPct = (
            ((file.size - compressedBuffer.length) / file.size) *
            100
          ).toFixed(1);
          this.logger.log(
            `Image compressed: ${file.originalname || filename} (${(file.size / 1024).toFixed(1)} KB -> ${(compressedBuffer.length / 1024).toFixed(1)} KB, saved ${savingsPct}%)`,
          );
        } else {
          this.logger.log(
            `Image already optimal: ${file.originalname || filename} (${(file.size / 1024).toFixed(1)} KB)`,
          );
        }
      } catch (err: any) {
        this.logger.warn(
          `Failed to compress image ${file.originalname || filename}, writing original buffer: ${err?.message}`,
        );
      }
    }

    // Write file to disk (only saving the compressed/final buffer - no duplicate files)
    await fsPromises.writeFile(filePath, finalBuffer);

    // If uploading for a shop, cleanup existing files
    if (entityType === 'SHOP' && entityId) {
      const oldFiles = await this.fileRepo.find({
        where: { entity_type: 'SHOP', entity_id: entityId },
      });

      for (const oldFile of oldFiles) {
        if (oldFile.file_url) {
          // file_url is e.g. /uploads/shops/misc_UUID.jpg
          // We need to resolve the local path from getUploadRoot() + rest
          const oldRelativePath = oldFile.file_url.replace('/uploads/', '');
          const oldFilePath = join(getUploadRoot(), oldRelativePath);
          try {
            if (fs.existsSync(oldFilePath)) {
              await fsPromises.unlink(oldFilePath);
            }
          } catch (err) {
            console.error('Failed to delete old file:', err);
          }
        }
        await this.fileRepo.delete(oldFile.id);
      }
    }

    // Ensure POSIX-style URL separators even on Windows
    const fileUrl = `/uploads/${relativePath.replace(/\\/g, '/')}`;

    const uploaded = this.fileRepo.create({
      uploaded_by_user_id: userId,
      entity_type: entityType,
      entity_id: entityId,
      file_type: 'IMAGE',
      original_file_name: file.originalname,
      file_url: fileUrl,
      compressed_file_url: fileUrl,
      mime_type: file.mimetype,
      original_size_bytes: file.size,
      compressed_size_bytes: finalBuffer.length,
      compression_applied: compressionApplied,
    });
    await this.fileRepo.save(uploaded);
    return uploaded;
  }
}
