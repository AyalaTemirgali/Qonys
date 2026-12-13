import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly database: DatabaseService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest();

    const authorization =
      request.headers.authorization;

    const [type, token] =
      authorization?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException(
        'Authorization required',
      );
    }

    let payload;

    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired token',
      );
    }

    const result = await this.database.query(
      `SELECT id, email, role
       FROM users
       WHERE id = $1 AND is_active = TRUE`,
      [payload.sub],
    );

    if (!result.rows[0]) {
      throw new UnauthorizedException(
        'User unavailable',
      );
    }

    request.user = {
      sub: result.rows[0].id,
      email: result.rows[0].email,
      role: result.rows[0].role,
    };

    return true;
  }
}