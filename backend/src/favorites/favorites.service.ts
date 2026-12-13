
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class FavoritesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  // Проверка пользователя

  private async checkUser(userId: string) {
    const result = await this.database.query(
      `
      SELECT id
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
  }

  // Получение списка избранного

  async findAll(userId: string) {
    await this.checkUser(userId);

    const result = await this.database.query(
      `
      SELECT
        p.*,
        f.id AS favorite_id,
        f.created_at AS favorite_created_at,

        ST_Y(
          p.location::geometry
        ) AS latitude,

        ST_X(
          p.location::geometry
        ) AS longitude,

        (
          SELECT COUNT(*)::int
          FROM property_photos pp
          WHERE pp.property_id = p.id
        ) AS photos_count,

        (
          SELECT pp.object_key
          FROM property_photos pp
          WHERE pp.property_id = p.id
          ORDER BY
            pp.is_cover DESC,
            pp.sort_order ASC,
            pp.created_at ASC
          LIMIT 1
        ) AS cover_object_key

      FROM favorites f

      INNER JOIN properties p
        ON p.id = f.property_id

      WHERE f.user_id = $1
        AND p.status = 'approved'

      ORDER BY f.created_at DESC
      `,
      [userId],
    );

    const properties = await Promise.all(
      result.rows.map(async (property) => {
        const {
          cover_object_key,
          location,
          ...data
        } = property;

        return {
          ...data,

          cover_url: cover_object_key
            ? await this.storage.getUrl(
                cover_object_key,
              )
            : null,

          is_favorite: true,
        };
      }),
    );

    return {
      data: properties,
      total: properties.length,
    };
  }

  // Получение ID избранных объявлений

  async findIds(userId: string) {
    await this.checkUser(userId);

    const result = await this.database.query(
      `
      SELECT f.property_id

      FROM favorites f

      INNER JOIN properties p
        ON p.id = f.property_id

      WHERE f.user_id = $1
        AND p.status = 'approved'

      ORDER BY f.created_at DESC
      `,
      [userId],
    );

    return {
      ids: result.rows.map(
        (row) => row.property_id,
      ),
    };
  }

  // Проверка конкретного объявления

  async check(
    userId: string,
    propertyId: string,
  ) {
    await this.checkUser(userId);

    const result = await this.database.query(
      `
      SELECT f.id

      FROM favorites f

      INNER JOIN properties p
        ON p.id = f.property_id

      WHERE f.user_id = $1
        AND f.property_id = $2
        AND p.status = 'approved'
      `,
      [userId, propertyId],
    );

    return {
      propertyId,
      isFavorite: result.rows.length > 0,
    };
  }

  // Добавление в избранное

  async add(
    userId: string,
    propertyId: string,
  ) {
    await this.checkUser(userId);

    return this.database.transaction(
      async (client) => {
        const property =
          await client.query(
            `
            SELECT id
            FROM properties
            WHERE id = $1
              AND status = 'approved'
            FOR SHARE
            `,
            [propertyId],
          );

        if (!property.rows.length) {
          throw new NotFoundException(
            'Property not found',
          );
        }

        const result = await client.query(
          `
          INSERT INTO favorites (
            user_id,
            property_id
          )
          VALUES ($1, $2)

          ON CONFLICT (
            user_id,
            property_id
          )
          DO NOTHING

          RETURNING
            id,
            property_id,
            created_at
          `,
          [userId, propertyId],
        );

        return {
          message: result.rows.length
            ? 'Added to favorites'
            : 'Already in favorites',

          propertyId,
          isFavorite: true,
        };
      },
    );
  }

  // Удаление из избранного

  async remove(
    userId: string,
    propertyId: string,
  ) {
    await this.checkUser(userId);

    await this.database.query(
      `
      DELETE FROM favorites
      WHERE user_id = $1
        AND property_id = $2
      `,
      [userId, propertyId],
    );

    return {
      message: 'Removed from favorites',
      propertyId,
      isFavorite: false,
    };
  }
}
