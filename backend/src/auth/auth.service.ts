import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

import { DatabaseService } from '../database/database.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('Password is too long');
    }

    const existing = await this.database.query(
      'SELECT id FROM users WHERE email = $1',
      [email],
    );

    if (existing.rows.length > 0) {
      throw new ConflictException(
        'Email already registered',
      );
    }

    const passwordHash = await bcrypt.hash(
      dto.password,
      12,
    );

    let result;

    try {
      result = await this.database.query(
        `INSERT INTO users
          (full_name, email, password_hash, phone, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, full_name, email, phone, role, created_at`,
        [
          dto.fullName.trim(),
          email,
          passwordHash,
          dto.phone || null,
          dto.role,
        ],
      );
    } catch (error) {
      if (
        (error as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          'Email already registered',
        );
      }

      throw error;
    }

    const user = result.rows[0];

    return {
      message: 'Registration successful',
      user,
      accessToken: this.createToken(user),
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const result = await this.database.query(
      `SELECT id, full_name, email, password_hash,
              phone, role, is_active
       FROM users
       WHERE email = $1`,
      [email],
    );

    const user = result.rows[0];

    if (!user || !user.is_active) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const validPassword = await bcrypt.compare(
      dto.password,
      user.password_hash,
    );

    if (!validPassword) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      accessToken: this.createToken(user),
    };
  }

  async getProfile(userId: string) {
    const result = await this.database.query(
      `SELECT id, full_name, email, phone,
              role, avatar_url, created_at
       FROM users
       WHERE id = $1 AND is_active = TRUE`,
      [userId],
    );

    if (!result.rows[0]) {
      throw new UnauthorizedException(
        'User unavailable',
      );
    }

    return result.rows[0];
  }

  private createToken(user: {
    id: string;
    email: string;
    role: string;
  }) {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }
}