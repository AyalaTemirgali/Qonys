import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';

import { DatabaseService } from './database/database.service';

@Controller()
export class AppController {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  @Get()
  getHello() {
    return {
      project: 'Qonys',
      message: 'Qonys API is running',
    };
  }

  @Get('api/health')
  async getHealth() {
    try {
      await this.database.query('SELECT 1');

      const result = await this.database.query(
        'SELECT PostGIS_Version() AS version',
      );

      return {
        status: 'ok',
        project: 'Qonys',
        backend: 'NestJS',
        database: 'PostgreSQL connected',
        postgis: result.rows[0].version,
      };
    } catch {
      throw new ServiceUnavailableException(
        'Database unavailable',
      );
    }
  }
}