import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { randomUUID } from 'crypto';
import { DatabaseService } from '../database/database.service';
import { StorageService } from '../storage/storage.service';
import type {} from 'multer';

@Injectable()
export class PropertyPhotosService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  private detectImage(buffer: Buffer) {
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return { extension: 'jpg', mime: 'image/jpeg' };
    }

    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      )
    ) {
      return { extension: 'png', mime: 'image/png' };
    }

    if (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return { extension: 'webp', mime: 'image/webp' };
    }

    throw new BadRequestException(
      'Only JPEG, PNG and WebP images are allowed',
    );
  }

  async upload(
    propertyId: string,
    userId: string,
    files: Express.Multer.File[],
  ) {
    if (!files?.length || files.length > 10) {
      throw new BadRequestException(
        'Select from 1 to 10 photos',
      );
    }

    const images = files.map((file) => {
      if (file.size > 5 * 1024 * 1024) {
        throw new BadRequestException(
          'Maximum file size is 5 MB',
        );
      }

      return {
        file,
        ...this.detectImage(file.buffer),
      };
    });

    const uploadedKeys: string[] = [];

    try {
      return await this.database.transaction(
        async (client) => {
          const property = await client.query(
            `SELECT p.id, p.owner_id, p.status
             FROM properties p
             JOIN users u ON u.id = p.owner_id
             WHERE p.id = $1
               AND u.is_active = true
               AND u.role = 'owner'
             FOR UPDATE OF p`,
            [propertyId],
          );

          if (!property.rows.length) {
            throw new NotFoundException(
              'Property not found',
            );
          }

          if (property.rows[0].owner_id !== userId) {
            throw new ForbiddenException(
              'Access denied',
            );
          }

          if (property.rows[0].status === 'archived') {
            throw new BadRequestException(
              'Property is archived',
            );
          }

          const existing = await client.query(
            `SELECT
               COUNT(*)::int AS count,
               COALESCE(MAX(sort_order), -1) AS last_order
             FROM property_photos
             WHERE property_id = $1`,
            [propertyId],
          );

          const count = existing.rows[0].count;
          let order = existing.rows[0].last_order + 1;

          if (count + images.length > 10) {
            throw new BadRequestException(
              'Maximum 10 photos per property',
            );
          }

          const photos: any[] = [];

          for (const image of images) {
            const objectKey =
              `${propertyId}/${randomUUID()}.${image.extension}`;

            uploadedKeys.push(objectKey);

            const stored = await this.storage.upload(
              objectKey,
              image.file.buffer,
              image.mime,
            );

            const result = await client.query(
              `INSERT INTO property_photos (
                 property_id,
                 bucket_name,
                 object_key,
                 is_cover,
                 sort_order
               )
               VALUES ($1, $2, $3, $4, $5)
               RETURNING *`,
              [
                propertyId,
                stored.bucketName,
                stored.objectKey,
                count === 0 && photos.length === 0,
                order++,
              ],
            );

            photos.push({
              ...result.rows[0],
              url: await this.storage.getUrl(objectKey),
            });
          }

          await client.query(
            `UPDATE properties
             SET status = 'pending',
                 moderator_id = NULL,
                 moderated_at = NULL,
                 rejection_reason = NULL,
                 updated_at = NOW()
             WHERE id = $1`,
            [propertyId],
          );

          return {
            message: 'Photos uploaded successfully',
            photos,
          };
        },
      );
    } catch (error) {
      await Promise.allSettled(
        uploadedKeys.map((key) =>
          this.storage.remove(key),
        ),
      );

      throw error;
    }
  }

  async findAll(
    propertyId: string,
    userId?: string,
  ) {
    const property = await this.database.query(
      `SELECT id, owner_id, status
       FROM properties
       WHERE id = $1`,
      [propertyId],
    );

    if (!property.rows.length) {
      throw new NotFoundException(
        'Property not found',
      );
    }

    const item = property.rows[0];

    if (
      item.status !== 'approved' &&
      item.owner_id !== userId
    ) {
      throw new NotFoundException(
        'Property not found',
      );
    }

    const result = await this.database.query(
      `SELECT *
       FROM property_photos
       WHERE property_id = $1
       ORDER BY is_cover DESC, sort_order ASC`,
      [propertyId],
    );

    return Promise.all(
      result.rows.map(async (photo) => ({
        ...photo,
        url: await this.storage.getUrl(
          photo.object_key,
        ),
      })),
    );
  }

  async remove(
    propertyId: string,
    photoId: string,
    userId: string,
  ) {
    const objectKey = await this.database.transaction(
      async (client) => {
        const property = await client.query(
          `SELECT p.owner_id
           FROM properties p
           JOIN users u ON u.id = p.owner_id
           WHERE p.id = $1
             AND p.status <> 'archived'
             AND u.is_active = true
             AND u.role = 'owner'
           FOR UPDATE OF p`,
          [propertyId],
        );

        if (!property.rows.length) {
          throw new NotFoundException(
            'Property not found',
          );
        }

        if (property.rows[0].owner_id !== userId) {
          throw new ForbiddenException(
            'Access denied',
          );
        }

        const result = await client.query(
          `DELETE FROM property_photos
           WHERE id = $1 AND property_id = $2
           RETURNING object_key, is_cover`,
          [photoId, propertyId],
        );

        if (!result.rows.length) {
          throw new NotFoundException(
            'Photo not found',
          );
        }

        const photo = result.rows[0];

        if (photo.is_cover) {
          await client.query(
            `UPDATE property_photos
             SET is_cover = true
             WHERE id = (
               SELECT id
               FROM property_photos
               WHERE property_id = $1
               ORDER BY sort_order ASC
               LIMIT 1
             )`,
            [propertyId],
          );
        }

        await client.query(
          `UPDATE properties
           SET status = 'pending',
               moderator_id = NULL,
               moderated_at = NULL,
               rejection_reason = NULL,
               updated_at = NOW()
           WHERE id = $1`,
          [propertyId],
        );

        return photo.object_key as string;
      },
    );

    try {
      await this.storage.remove(objectKey);
    } catch {
      return {
        message: 'Photo removed from listing',
        storageCleanupPending: true,
      };
    }

    return {
      message: 'Photo deleted successfully',
    };
  }
}