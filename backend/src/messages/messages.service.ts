
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class MessagesService {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  // Проверка пользователя
  private async getUser(userId: string) {
    const result = await this.database.query(
      `
      SELECT id, full_name, role, is_active
      FROM users
      WHERE id = $1
      `,
      [userId],
    );

    const user = result.rows[0];

    if (!user || !user.is_active) {
      throw new ForbiddenException(
        'User is unavailable',
      );
    }

    if (!['owner', 'seeker'].includes(user.role)) {
      throw new ForbiddenException(
        'Messaging is unavailable for this role',
      );
    }

    return user;
  }

  // Отправка сообщения
  async send(userId: string, dto: SendMessageDto) {
    const sender = await this.getUser(userId);

    if (userId === dto.receiverId) {
      throw new BadRequestException(
        'You cannot message yourself',
      );
    }

    const receiver = await this.getUser(
      dto.receiverId,
    );

    const propertyResult =
      await this.database.query(
        `
        SELECT id, owner_id, status, title
        FROM properties
        WHERE id = $1
        `,
        [dto.propertyId],
      );

    const property = propertyResult.rows[0];

    if (!property) {
      throw new NotFoundException(
        'Property not found',
      );
    }

    const seekerToOwner =
      sender.role === 'seeker' &&
      receiver.role === 'owner' &&
      property.owner_id === receiver.id;

    const ownerToSeeker =
      sender.role === 'owner' &&
      receiver.role === 'seeker' &&
      property.owner_id === sender.id;

    if (!seekerToOwner && !ownerToSeeker) {
      throw new ForbiddenException(
        'Invalid conversation participants',
      );
    }

    // Проверяем наличие предыдущей переписки
    const existing = await this.database.query(
      `
      SELECT id
      FROM messages
      WHERE property_id = $3
        AND (
          (sender_id = $1 AND receiver_id = $2)
          OR
          (sender_id = $2 AND receiver_id = $1)
        )
      LIMIT 1
      `,
      [userId, dto.receiverId, dto.propertyId],
    );

    const hasConversation =
      existing.rows.length > 0;

    // Собственник отвечает на существующий диалог
    if (ownerToSeeker && !hasConversation) {
      throw new ForbiddenException(
        'The seeker must start the conversation',
      );
    }

    // Новый диалог только для опубликованного объявления
    if (
      property.status !== 'approved' &&
      !hasConversation
    ) {
      throw new ForbiddenException(
        'Property is not available',
      );
    }

    const content = dto.content.trim();

    if (!content || content.length > 2000) {
      throw new BadRequestException(
        'Invalid message content',
      );
    }

    const result = await this.database.query(
      `
      INSERT INTO messages (
        sender_id,
        receiver_id,
        property_id,
        content,
        is_read
      )
      VALUES ($1, $2, $3, $4, FALSE)
      RETURNING *
      `,
      [
        userId,
        dto.receiverId,
        dto.propertyId,
        content,
      ],
    );

    return {
      message: 'Message sent successfully',
      data: result.rows[0],
    };
  }

  // Список диалогов
  async getDialogs(userId: string) {
    await this.getUser(userId);

    const result = await this.database.query(
      `
      WITH user_messages AS (
        SELECT
          m.*,
          CASE
            WHEN m.sender_id = $1
            THEN m.receiver_id
            ELSE m.sender_id
          END AS partner_id
        FROM messages m
        WHERE m.sender_id = $1
           OR m.receiver_id = $1
      ),

      latest_messages AS (
        SELECT DISTINCT ON (
          partner_id,
          property_id
        )
          *
        FROM user_messages
        ORDER BY
          partner_id,
          property_id,
          created_at DESC,
          id DESC
      ),

      unread_messages AS (
        SELECT
          partner_id,
          property_id,
          COUNT(*)::int AS unread_count
        FROM user_messages
        WHERE receiver_id = $1
          AND is_read = FALSE
        GROUP BY partner_id, property_id
      )

      SELECT
        lm.id AS last_message_id,
        lm.partner_id,
        u.full_name AS partner_name,
        u.avatar_url AS partner_avatar,
        u.role AS partner_role,

        lm.property_id,
        p.title AS property_title,
        p.price AS property_price,
        p.currency,
        p.status AS property_status,

        lm.content AS last_message,
        lm.sender_id AS last_sender_id,
        lm.created_at AS last_message_at,
        lm.is_read AS last_message_is_read,

        COALESCE(
          um.unread_count,
          0
        )::int AS unread_count

      FROM latest_messages lm

      JOIN users u
        ON u.id = lm.partner_id

      LEFT JOIN properties p
        ON p.id = lm.property_id

      LEFT JOIN unread_messages um
        ON um.partner_id = lm.partner_id
        AND um.property_id
          IS NOT DISTINCT FROM lm.property_id

      ORDER BY
        lm.created_at DESC,
        lm.id DESC
      `,
      [userId],
    );

    return {
      data: result.rows,
      total: result.rows.length,
    };
  }

  // История переписки
  async getHistory(
    userId: string,
    partnerId: string,
    propertyId: string,
    page = 1,
    limit = 50,
  ) {
    await this.getUser(userId);

    if (userId === partnerId) {
      throw new BadRequestException(
        'Invalid conversation',
      );
    }

    const offset = (page - 1) * limit;

    const result = await this.database.query(
      `
      SELECT *
      FROM (
        SELECT
          m.id,
          m.sender_id,
          m.receiver_id,
          m.property_id,
          m.content,
          m.is_read,
          m.created_at,
          u.full_name AS sender_name

        FROM messages m

        JOIN users u
          ON u.id = m.sender_id

        WHERE m.property_id = $3
          AND (
            (
              m.sender_id = $1
              AND m.receiver_id = $2
            )
            OR
            (
              m.sender_id = $2
              AND m.receiver_id = $1
            )
          )

        ORDER BY
          m.created_at DESC,
          m.id DESC

        LIMIT $4 OFFSET $5
      ) AS history

      ORDER BY created_at ASC, id ASC
      `,
      [
        userId,
        partnerId,
        propertyId,
        limit,
        offset,
      ],
    );

    const countResult =
      await this.database.query(
        `
        SELECT COUNT(*)::int AS total
        FROM messages
        WHERE property_id = $3
          AND (
            (sender_id = $1 AND receiver_id = $2)
            OR
            (sender_id = $2 AND receiver_id = $1)
          )
        `,
        [userId, partnerId, propertyId],
      );

    const total = countResult.rows[0].total;

    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Количество непрочитанных сообщений
  async getUnreadCount(userId: string) {
    await this.getUser(userId);

    const result = await this.database.query(
      `
      SELECT COUNT(*)::int AS unread_count
      FROM messages
      WHERE receiver_id = $1
        AND is_read = FALSE
      `,
      [userId],
    );

    return {
      unread_count: result.rows[0].unread_count,
    };
  }

  // Отметить сообщения прочитанными
  async markAsRead(
    userId: string,
    partnerId: string,
    propertyId: string,
  ) {
    await this.getUser(userId);

    const result = await this.database.query(
      `
      UPDATE messages
      SET is_read = TRUE
      WHERE receiver_id = $1
        AND sender_id = $2
        AND property_id = $3
        AND is_read = FALSE
      `,
      [userId, partnerId, propertyId],
    );

    return {
      message: 'Messages marked as read',
      updated: result.rowCount,
    };
  }
}
