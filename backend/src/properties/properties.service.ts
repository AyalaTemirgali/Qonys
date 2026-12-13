import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { StorageService } from '../storage/storage.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { FilterPropertiesDto } from './dto/filter-properties.dto';

@Injectable()
export class PropertiesService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  private readonly propertyFields = `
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
    p.views_count,
    p.created_at,
    p.updated_at,
    ST_Y(p.location::geometry) AS latitude,
    ST_X(p.location::geometry) AS longitude
  `;

  // Получение фотографий из MinIO
  private async attachPhotos(properties: any[]) {
    if (!properties.length) {
      return [];
    }

    const propertyIds = properties.map(
      (property) => property.id,
    );

    const result = await this.database.query(
      `
      SELECT
        id,
        property_id,
        object_key,
        is_cover,
        sort_order,
        created_at
      FROM property_photos
      WHERE property_id = ANY($1::uuid[])
      ORDER BY
        property_id,
        is_cover DESC,
        sort_order ASC,
        created_at ASC
      `,
      [propertyIds],
    );

    const photosByProperty = new Map<string, any[]>();

    const photos = await Promise.all(
      result.rows.map(async (photo) => ({
        id: photo.id,
        property_id: photo.property_id,
        is_cover: photo.is_cover,
        sort_order: photo.sort_order,
        created_at: photo.created_at,
        url: await this.storage.getUrl(
          photo.object_key,
        ),
      })),
    );

    for (const photo of photos) {
      const list =
        photosByProperty.get(photo.property_id) || [];

      list.push(photo);

      photosByProperty.set(
        photo.property_id,
        list,
      );
    }

    return properties.map((property) => {
      const propertyPhotos =
        photosByProperty.get(property.id) || [];

      const cover =
        propertyPhotos.find(
          (photo) => photo.is_cover,
        ) || propertyPhotos[0];

      return {
        ...property,
        photos: propertyPhotos,
        photos_count: propertyPhotos.length,
        cover_url: cover?.url || null,
      };
    });
  }

  // Проверка роли собственника
  private async checkOwner(userId: string) {
    const result = await this.database.query(
      `
      SELECT id, role, is_active
      FROM users
      WHERE id = $1
      `,
      [userId],
    );

    const user = result.rows[0];

    if (
      !user ||
      !user.is_active ||
      user.role !== 'owner'
    ) {
      throw new ForbiddenException(
        'Only property owners can perform this action',
      );
    }
  }

  // Создание объявления
  async create(
    userId: string,
    dto: CreatePropertyDto,
  ) {
    await this.checkOwner(userId);

    if (
      dto.floor !== undefined &&
      dto.totalFloors !== undefined &&
      dto.floor > dto.totalFloors
    ) {
      throw new BadRequestException(
        'Floor cannot exceed total floors',
      );
    }

    if (
      !dto.title.trim() ||
      !dto.description.trim() ||
      !dto.city.trim() ||
      !dto.address.trim()
    ) {
      throw new BadRequestException(
        'Required fields cannot be empty',
      );
    }

    const result = await this.database.query(
      `
      INSERT INTO properties (
        owner_id,
        title,
        description,
        deal_type,
        property_type,
        price,
        currency,
        city,
        district,
        address,
        rooms,
        area,
        floor,
        total_floors,
        year_built,
        location,
        status
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        'KZT',
        $7, $8, $9, $10, $11,
        $12, $13, $14,
        ST_SetSRID(
          ST_MakePoint($15, $16),
          4326
        )::geography,
        'pending'
      )
      RETURNING
        id,
        title,
        status,
        created_at
      `,
      [
        userId,
        dto.title.trim(),
        dto.description.trim(),
        dto.dealType,
        dto.propertyType,
        dto.price,
        dto.city.trim(),
        dto.district?.trim() || null,
        dto.address.trim(),
        dto.rooms ?? null,
        dto.area,
        dto.floor ?? null,
        dto.totalFloors ?? null,
        dto.yearBuilt ?? null,
        dto.longitude,
        dto.latitude,
      ],
    );

    return {
      message: 'Property submitted for moderation',
      property: result.rows[0],
    };
  }

  // Публичный каталог
  async findAll(filters: FilterPropertiesDto) {
    const conditions: string[] = [
      "p.status = 'approved'",
    ];

    const params: (string | number)[] = [];

    function addCondition(
      condition: string,
      value: string | number,
    ) {
      params.push(value);

      conditions.push(
        condition.replace('?', `$${params.length}`),
      );
    }

    // Поиск
    if (filters.search) {
      params.push(`%${filters.search}%`);

      const index = params.length;

      conditions.push(`
        (
          p.title ILIKE $${index}
          OR p.description ILIKE $${index}
          OR p.address ILIKE $${index}
        )
      `);
    }

    // Город
    if (filters.city) {
      addCondition(
        'p.city ILIKE ?',
        filters.city,
      );
    }

    // Район
    if (filters.district) {
      addCondition(
        'p.district ILIKE ?',
        filters.district,
      );
    }

    // Продажа или аренда
    if (filters.dealType) {
      addCondition(
        'p.deal_type = ?',
        filters.dealType,
      );
    }

    // Тип недвижимости
    if (filters.propertyType) {
      addCondition(
        'p.property_type = ?',
        filters.propertyType,
      );
    }

    // Минимальная цена
    if (filters.minPrice !== undefined) {
      addCondition(
        'p.price >= ?',
        filters.minPrice,
      );
    }

    // Максимальная цена
    if (filters.maxPrice !== undefined) {
      addCondition(
        'p.price <= ?',
        filters.maxPrice,
      );
    }

    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new BadRequestException(
        'Minimum price cannot exceed maximum price',
      );
    }

    // Количество комнат
    if (filters.rooms !== undefined) {
      addCondition(
        'p.rooms = ?',
        filters.rooms,
      );
    }

    // Сортировка
    let orderBy = 'p.created_at DESC, p.id DESC';

    if (filters.sort === 'price_asc') {
      orderBy = 'p.price ASC, p.id ASC';
    }

    if (filters.sort === 'price_desc') {
      orderBy = 'p.price DESC, p.id DESC';
    }

    // Пагинация
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const offset = (page - 1) * limit;

    const where = conditions.join(' AND ');

    const countResult = await this.database.query(
      `
      SELECT COUNT(*) AS total
      FROM properties p
      WHERE ${where}
      `,
      params,
    );

    const total = Number(
      countResult.rows[0].total,
    );

    const result = await this.database.query(
      `
      SELECT
        ${this.propertyFields}
      FROM properties p
      WHERE ${where}
      ORDER BY ${orderBy}
      LIMIT $${params.length + 1}
      OFFSET $${params.length + 2}
      `,
      [...params, limit, offset],
    );

    // Подключаем фотографии
    const properties = await this.attachPhotos(
      result.rows,
    );

    return {
      data: properties,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Объявления собственника
  async findMy(userId: string) {
    await this.checkOwner(userId);

    const result = await this.database.query(
      `
      SELECT
        ${this.propertyFields},
        p.rejection_reason,
        p.moderated_at
      FROM properties p
      WHERE p.owner_id = $1
      ORDER BY p.created_at DESC
      `,
      [userId],
    );

    return this.attachPhotos(result.rows);
  }

  // Детальная информация
  async findOne(id: string) {
    const result = await this.database.query(
      `
      SELECT
        ${this.propertyFields},
        u.full_name AS owner_name
      FROM properties p
      JOIN users u ON u.id = p.owner_id
      WHERE p.id = $1
        AND p.status = 'approved'
      `,
      [id],
    );

    if (!result.rows.length) {
      throw new NotFoundException(
        'Property not found',
      );
    }

    const properties = await this.attachPhotos(
      result.rows,
    );

    return properties[0];
  }

  // Снятие объявления с публикации
  async remove(
    userId: string,
    propertyId: string,
  ) {
    await this.checkOwner(userId);

    const result = await this.database.query(
      `
      UPDATE properties
      SET
        status = 'archived',
        updated_at = NOW()
      WHERE id = $1
        AND owner_id = $2
        AND status <> 'archived'
      RETURNING id, status
      `,
      [propertyId, userId],
    );

    if (!result.rows.length) {
      throw new NotFoundException(
        'Property not found or already archived',
      );
    }

    return {
      message: 'Property archived successfully',
      property: result.rows[0],
    };
  }
}