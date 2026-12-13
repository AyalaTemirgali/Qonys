import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { StorageService } from '../storage/storage.service';
import { ReviewPropertyDto } from './dto/review-property.dto';

@Injectable()
export class ModerationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  // Проверка роли модератора

  private async ensureModerator(userId: string) {
    const result = await this.database.query(
      `SELECT id
       FROM users
       WHERE id = $1
         AND role = 'moderator'
         AND is_active = true`,
      [userId],
    );

    if (!result.rows.length) {
      throw new ForbiddenException(
        'Moderator access required',
      );
    }
  }

  // Статистика

  async getStats(userId: string) {
    await this.ensureModerator(userId);

    const result = await this.database.query(
      `SELECT
         COUNT(*)::int AS total,

         COUNT(*) FILTER (
           WHERE status = 'pending'
         )::int AS pending,

         COUNT(*) FILTER (
           WHERE status = 'approved'
         )::int AS approved,

         COUNT(*) FILTER (
           WHERE status = 'rejected'
         )::int AS rejected,

         COUNT(*) FILTER (
           WHERE status = 'archived'
         )::int AS archived

       FROM properties`,
    );

    return result.rows[0];
  }

  // Получение объявлений

  async findAll(
    userId: string,
    status?: string,
  ) {
    await this.ensureModerator(userId);

    const allowedStatuses = [
      'all',
      'pending',
      'approved',
      'rejected',
      'archived',
    ];

    const selectedStatus = status || 'pending';

    if (!allowedStatuses.includes(selectedStatus)) {
      throw new BadRequestException(
        'Invalid property status',
      );
    }

    const params: any[] = [];

    let where = '';

    if (selectedStatus !== 'all') {
      params.push(selectedStatus);

      where = 'WHERE p.status = $1';
    }

    const result = await this.database.query(
      `SELECT
         p.id,
         p.owner_id,
         p.title,
         p.description,
         p.deal_type,
         p.property_type,
         p.price,
         p.currency,
         p.city,
         p.district,
         p.address,
         p.rooms,
         p.area,
         p.floor,
         p.total_floors,
         p.year_built,
         p.status,
         p.rejection_reason,
         p.views_count,
         p.created_at,
         p.updated_at,
         p.moderated_at,

         ST_Y(p.location::geometry) AS latitude,
         ST_X(p.location::geometry) AS longitude,

         u.full_name AS owner_name,
         u.email AS owner_email,
         u.phone AS owner_phone,

         m.full_name AS moderator_name

       FROM properties p

       JOIN users u
         ON u.id = p.owner_id

       LEFT JOIN users m
         ON m.id = p.moderator_id

       ${where}

       ORDER BY p.created_at DESC`,
      params,
    );

    return Promise.all(
      result.rows.map(async (property) => {
        const photosResult = await this.database.query(
          `SELECT
             id,
             property_id,
             object_key,
             is_cover,
             sort_order
           FROM property_photos
           WHERE property_id = $1
           ORDER BY is_cover DESC, sort_order ASC`,
          [property.id],
        );

        const photos = await Promise.all(
          photosResult.rows.map(async (photo) => ({
            ...photo,

            url: await this.storage.getUrl(
              photo.object_key,
            ),
          })),
        );

        return {
          ...property,
          photos,
          photos_count: photos.length,
          cover_url: photos[0]?.url || null,
        };
      }),
    );
  }

  // Одобрение или отклонение

  async review(
    userId: string,
    propertyId: string,
    dto: ReviewPropertyDto,
  ) {
    await this.ensureModerator(userId);

    const reason = dto.reason?.trim();

    if (
      dto.status === 'rejected' &&
      !reason
    ) {
      throw new BadRequestException(
        'Rejection reason is required',
      );
    }

    return this.database.transaction(
      async (client) => {
        const property = await client.query(
          `SELECT id, status
           FROM properties
           WHERE id = $1
           FOR UPDATE`,
          [propertyId],
        );

        if (!property.rows.length) {
          throw new NotFoundException(
            'Property not found',
          );
        }

        if (property.rows[0].status !== 'pending') {
          throw new ConflictException(
            'Only pending properties can be reviewed',
          );
        }

        // Нельзя публиковать объявление без фото

        if (dto.status === 'approved') {
          const photos = await client.query(
            `SELECT COUNT(*)::int AS count
             FROM property_photos
             WHERE property_id = $1`,
            [propertyId],
          );

          if (photos.rows[0].count === 0) {
            throw new BadRequestException(
              'Property must contain at least one photo',
            );
          }
        }

        const result = await client.query(
          `UPDATE properties

           SET status = $1,
               moderator_id = $2,
               rejection_reason = $3,
               moderated_at = NOW(),
               updated_at = NOW()

           WHERE id = $4

           RETURNING
             id,
             title,
             status,
             moderator_id,
             rejection_reason,
             moderated_at`,
          [
            dto.status,
            userId,
            dto.status === 'rejected'
              ? reason
              : null,
            propertyId,
          ],
        );

        return {
          message:
            dto.status === 'approved'
              ? 'Property approved successfully'
              : 'Property rejected successfully',

          property: result.rows[0],
        };
      },
    );
  }
}