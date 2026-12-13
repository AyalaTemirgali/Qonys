
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { CreateViewingDto } from './dto/create-viewing.dto';
import { UpdateViewingDto } from './dto/update-viewing.dto';

@Injectable()
export class ViewingsService {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  // Проверка пользователя

  private async getUser(userId: string) {
    const result = await this.database.query(
      `
      SELECT id, role, full_name
      FROM users
      WHERE id = $1
        AND is_active = TRUE
      `,
      [userId],
    );

    if (!result.rows.length) {
      throw new ForbiddenException(
        'User is not active',
      );
    }

    return result.rows[0];
  }

  // Создание заявки на просмотр

  async create(
    userId: string,
    dto: CreateViewingDto,
  ) {
    const user = await this.getUser(userId);

    if (user.role !== 'seeker') {
      throw new ForbiddenException(
        'Only seekers can book viewings',
      );
    }

    if (
      !/(Z|[+-]\d{2}:\d{2})$/i.test(
        dto.scheduledAt,
      )
    ) {
      throw new BadRequestException(
        'Date must include a timezone',
      );
    }

    const scheduledAt = new Date(
      dto.scheduledAt,
    );

    if (
      Number.isNaN(scheduledAt.getTime()) ||
      scheduledAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException(
        'Viewing date must be in the future',
      );
    }

    return this.database.transaction(
      async (client) => {
        const propertyResult =
          await client.query(
            `
            SELECT id, owner_id, title
            FROM properties
            WHERE id = $1
              AND status = 'approved'
            FOR UPDATE
            `,
            [dto.propertyId],
          );

        if (!propertyResult.rows.length) {
          throw new NotFoundException(
            'Property not found',
          );
        }

        const property =
          propertyResult.rows[0];

        if (property.owner_id === userId) {
          throw new BadRequestException(
            'You cannot book your own property',
          );
        }

        // Проверяем повторную активную заявку

        const existing = await client.query(
          `
          SELECT id
          FROM viewings
          WHERE property_id = $1
            AND seeker_id = $2
            AND status IN (
              'pending',
              'confirmed'
            )
            AND scheduled_at > NOW()
          `,
          [dto.propertyId, userId],
        );

        if (existing.rows.length) {
          throw new ConflictException(
            'You already have an active viewing',
          );
        }

        // Проверяем занятость времени

        const occupied = await client.query(
          `
          SELECT id
          FROM viewings
          WHERE property_id = $1
            AND scheduled_at = $2
            AND status = 'confirmed'
          `,
          [
            dto.propertyId,
            scheduledAt.toISOString(),
          ],
        );

        if (occupied.rows.length) {
          throw new ConflictException(
            'This time is already booked',
          );
        }

        const result = await client.query(
          `
          INSERT INTO viewings (
            property_id,
            seeker_id,
            scheduled_at,
            comment,
            status
          )
          VALUES (
            $1,
            $2,
            $3,
            $4,
            'pending'
          )
          RETURNING *
          `,
          [
            dto.propertyId,
            userId,
            scheduledAt.toISOString(),
            dto.comment?.trim() || null,
          ],
        );

        return {
          message: 'Viewing request created',
          viewing: result.rows[0],
        };
      },
    );
  }

  // Заявки покупателя

  async findMy(userId: string) {
    const user = await this.getUser(userId);

    if (user.role !== 'seeker') {
      throw new ForbiddenException(
        'Access denied',
      );
    }

    const result = await this.database.query(
      `
      SELECT
        v.*,

        p.title AS property_title,
        p.price,
        p.currency,
        p.city,
        p.district,
        p.address,
        p.deal_type,
        p.status AS property_status,

        u.full_name AS owner_name

      FROM viewings v

      JOIN properties p
        ON p.id = v.property_id

      JOIN users u
        ON u.id = p.owner_id

      WHERE v.seeker_id = $1

      ORDER BY v.created_at DESC
      `,
      [userId],
    );

    return {
      data: result.rows,
      total: result.rows.length,
    };
  }

  // Заявки собственника

  async findOwner(userId: string) {
    const user = await this.getUser(userId);

    if (user.role !== 'owner') {
      throw new ForbiddenException(
        'Only owners can access viewing requests',
      );
    }

    const result = await this.database.query(
      `
      SELECT
        v.*,

        p.title AS property_title,
        p.price,
        p.currency,
        p.city,
        p.address,
        p.status AS property_status,

        u.full_name AS seeker_name

      FROM viewings v

      JOIN properties p
        ON p.id = v.property_id

      JOIN users u
        ON u.id = v.seeker_id

      WHERE p.owner_id = $1

      ORDER BY v.created_at DESC
      `,
      [userId],
    );

    return {
      data: result.rows,
      total: result.rows.length,
    };
  }

  // Изменение статуса заявки

  async updateStatus(
    userId: string,
    viewingId: string,
    dto: UpdateViewingDto,
  ) {
    const user = await this.getUser(userId);

    return this.database.transaction(
      async (client) => {
        const lookup = await client.query(
          `
          SELECT property_id
          FROM viewings
          WHERE id = $1
          `,
          [viewingId],
        );

        if (!lookup.rows.length) {
          throw new NotFoundException(
            'Viewing not found',
          );
        }

        // Блокируем объявление для защиты
        // от одновременного подтверждения

        const propertyResult =
          await client.query(
            `
            SELECT id, owner_id, status
            FROM properties
            WHERE id = $1
            FOR UPDATE
            `,
            [lookup.rows[0].property_id],
          );

        if (!propertyResult.rows.length) {
          throw new NotFoundException(
            'Property not found',
          );
        }

        const property =
          propertyResult.rows[0];

        const result = await client.query(
          `
          SELECT *
          FROM viewings
          WHERE id = $1
          FOR UPDATE
          `,
          [viewingId],
        );

        if (!result.rows.length) {
          throw new NotFoundException(
            'Viewing not found',
          );
        }

        const viewing = result.rows[0];

        const isOwner =
          user.role === 'owner' &&
          property.owner_id === userId;

        const isSeeker =
          user.role === 'seeker' &&
          viewing.seeker_id === userId;

        if (!isOwner && !isSeeker) {
          throw new ForbiddenException(
            'Access denied',
          );
        }

        const currentStatus = viewing.status;
        const nextStatus = dto.status;

        const viewingTime = new Date(
          viewing.scheduled_at,
        ).getTime();

        // Подтверждение заявки

        if (nextStatus === 'confirmed') {
          if (!isOwner) {
            throw new ForbiddenException(
              'Only the owner can confirm',
            );
          }

          if (currentStatus !== 'pending') {
            throw new ConflictException(
              'Only pending requests can be confirmed',
            );
          }

          if (
            viewingTime <= Date.now() ||
            property.status !== 'approved'
          ) {
            throw new BadRequestException(
              'Viewing is no longer available',
            );
          }

          const occupied =
            await client.query(
              `
              SELECT id
              FROM viewings
              WHERE property_id = $1
                AND scheduled_at = $2
                AND status = 'confirmed'
                AND id <> $3
              `,
              [
                viewing.property_id,
                viewing.scheduled_at,
                viewingId,
              ],
            );

          if (occupied.rows.length) {
            throw new ConflictException(
              'This time is already booked',
            );
          }
        }

        // Отклонение заявки

        if (nextStatus === 'rejected') {
          if (!isOwner) {
            throw new ForbiddenException(
              'Only the owner can reject',
            );
          }

          if (currentStatus !== 'pending') {
            throw new ConflictException(
              'Only pending requests can be rejected',
            );
          }
        }

        // Отмена заявки

        if (nextStatus === 'cancelled') {
          if (
            !['pending', 'confirmed'].includes(
              currentStatus,
            )
          ) {
            throw new ConflictException(
              'This viewing cannot be cancelled',
            );
          }
        }

        // Завершение просмотра

        if (nextStatus === 'completed') {
          if (!isOwner) {
            throw new ForbiddenException(
              'Only the owner can complete a viewing',
            );
          }

          if (
            currentStatus !== 'confirmed'
          ) {
            throw new ConflictException(
              'Viewing must be confirmed first',
            );
          }

          if (viewingTime > Date.now()) {
            throw new BadRequestException(
              'Viewing has not started yet',
            );
          }
        }

        const updated = await client.query(
          `
          UPDATE viewings
          SET
            status = $1,
            updated_at = NOW()
          WHERE id = $2
          RETURNING *
          `,
          [nextStatus, viewingId],
        );

        return {
          message: 'Viewing status updated',
          viewing: updated.rows[0],
        };
      },
    );
  }
}
