import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly pool: Pool;
  private readonly logger = new Logger(DatabaseService.name);

  constructor(private readonly configService: ConfigService) {
    this.pool = new Pool({
      connectionString:
        this.configService.getOrThrow<string>('DATABASE_URL'),
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    this.pool.on('error', (error) => {
      this.logger.error(error.message);
    });
  }

  async onModuleInit() {
    await this.pool.query('SELECT 1');

    this.logger.log(
      'PostgreSQL connected successfully',
    );
  }

  async query(text: string, params: any[] = []) {
    return this.pool.query(text, params);
  }

async transaction<T>(
  callback: (client: import('pg').PoolClient) => Promise<T>,
): Promise<T> {
  const client = await this.pool.connect();

  try {
    await client.query('BEGIN');

    const result = await callback(client);

    await client.query('COMMIT');

    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

  async onModuleDestroy() {
    await this.pool.end();
  }
}