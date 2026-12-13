import {
  Injectable,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client: Client;
  private readonly publicClient: Client;
  private readonly bucket: string;
  private readonly logger = new Logger(StorageService.name);

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow<string>('MINIO_BUCKET');

    const options = {
      port: Number(config.getOrThrow('MINIO_PORT')),
      useSSL: config.get('MINIO_USE_SSL') === 'true',
      accessKey: config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: config.getOrThrow<string>('MINIO_SECRET_KEY'),
      region: 'us-east-1',
    };

    this.client = new Client({
      ...options,
      endPoint: config.getOrThrow<string>('MINIO_ENDPOINT'),
    });

    this.publicClient = new Client({
      ...options,
      endPoint:
        config.get<string>('MINIO_PUBLIC_ENDPOINT') ||
        config.getOrThrow<string>('MINIO_ENDPOINT'),
    });
  }

  async onModuleInit() {
    for (let attempt = 1; attempt <= 30; attempt++) {
      try {
        const exists = await this.client.bucketExists(this.bucket);

        if (!exists) {
          await this.client.makeBucket(this.bucket);
        }

        this.logger.log('MinIO connected successfully');
        return;
      } catch (error) {
        if (attempt === 30) {
          throw error;
        }

        this.logger.warn(`Waiting for MinIO: ${attempt}/30`);

        await new Promise((resolve) =>
          setTimeout(resolve, 2000),
        );
      }
    }
  }

  async upload(
    objectKey: string,
    buffer: Buffer,
    mimeType: string,
  ) {
    await this.client.putObject(
      this.bucket,
      objectKey,
      buffer,
      buffer.length,
      {
        'Content-Type': mimeType,
      },
    );

    return {
      bucketName: this.bucket,
      objectKey,
    };
  }

  async remove(objectKey: string) {
    await this.client.removeObject(
      this.bucket,
      objectKey,
    );
  }

  async getUrl(objectKey: string) {
    return this.publicClient.presignedGetObject(
      this.bucket,
      objectKey,
      3600,
    );
  }
}