const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { Client } = require('minio');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const minio = new Client({
  endPoint: process.env.MINIO_ENDPOINT,
  port: Number(process.env.MINIO_PORT || 9000),
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
  region: 'us-east-1',
});

const bucket = process.env.DEMO_BUCKET || 'property-photos';
const demoDir = '/demo';

async function seed() {
  const db = await pool.connect();

  try {
    const count = await db.query(
      'SELECT COUNT(*) FROM users'
    );

    if (Number(count.rows[0].count) > 0) {
      console.log('Database already contains users. Seed skipped.');
      return;
    }

    await db.query('BEGIN');

    const password = await bcrypt.hash('QonysDemo123!', 10);

    const accounts = [
      ['Demo Owner', 'owner@qonys.test', 'owner'],
      ['Demo Seeker', 'seeker@qonys.test', 'seeker'],
      ['Demo Moderator', 'moderator@qonys.test', 'moderator'],
    ];

    const ids = {};

    for (const [name, email, role] of accounts) {
      const result = await db.query(
        `INSERT INTO users
         (full_name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [name, email, password, role]
      );

      ids[role] = result.rows[0].id;
    }

    await db.query(`
      CREATE TEMP TABLE demo_properties (
        id UUID,
        title TEXT,
        description TEXT,
        deal_type TEXT,
        property_type TEXT,
        price NUMERIC,
        currency TEXT,
        city TEXT,
        district TEXT,
        address TEXT,
        rooms INTEGER,
        area NUMERIC,
        floor INTEGER,
        total_floors INTEGER,
        year_built INTEGER,
        latitude DOUBLE PRECISION,
        longitude DOUBLE PRECISION,
        status TEXT
      ) ON COMMIT DROP
    `);

    await db.query(`
      CREATE TEMP TABLE demo_photos (
        property_id UUID,
        bucket_name TEXT,
        object_key TEXT,
        is_cover BOOLEAN,
        sort_order INTEGER
      ) ON COMMIT DROP
    `);

    // Import CSV using PostgreSQL.
    await db.query(`
      COPY demo_properties
      FROM '/demo/properties.csv'
      WITH (FORMAT CSV, HEADER TRUE, ENCODING 'UTF8')
    `);

    await db.query(`
      COPY demo_photos
      FROM '/demo/photos.csv'
      WITH (FORMAT CSV, HEADER TRUE, ENCODING 'UTF8')
    `);

    await db.query(`
      UPDATE demo_properties
      SET title = 'Однокомнатная квартира в Астане',
          description = 'Уютная квартира для комфортного проживания.',
          address = 'Астана'
      WHERE title = 'пмклопмшук'
    `);

    await db.query(`
      INSERT INTO properties (
        id, owner_id, title, description,
        deal_type, property_type, price,
        currency, city, district, address,
        rooms, area, floor, total_floors,
        year_built, location, status,
        moderator_id, moderated_at
      )
      SELECT
        id, $1, title, description,
        deal_type, property_type, price,
        currency, city, district, address,
        rooms, area, floor, total_floors,
        year_built,
        ST_SetSRID(
          ST_MakePoint(longitude, latitude), 4326
        )::geography,
        status, $2, NOW()
      FROM demo_properties
    `, [ids.owner, ids.moderator]);

    if (!(await minio.bucketExists(bucket))) {
      await minio.makeBucket(bucket);
    }

    const photos = await db.query(
      'SELECT * FROM demo_photos'
    );

    for (const photo of photos.rows) {
      const file = path.join(
        demoDir,
        'photos',
        photo.object_key
      );

      if (!fs.existsSync(file)) {
        throw new Error(`Missing photo: ${file}`);
      }

      const contentType = file.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';

      await minio.fPutObject(
        bucket,
        photo.object_key,
        file,
        { 'Content-Type': contentType }
      );

      await db.query(`
        INSERT INTO property_photos (
          property_id, bucket_name,
          object_key, is_cover, sort_order
        )
        VALUES ($1, $2, $3, $4, $5)
      `, [
        photo.property_id,
        bucket,
        photo.object_key,
        photo.is_cover,
        photo.sort_order,
      ]);
    }

    await db.query(`
      INSERT INTO favorites (user_id, property_id)
      SELECT $1, id
      FROM properties
      ORDER BY created_at
      LIMIT 2
      ON CONFLICT DO NOTHING
    `, [ids.seeker]);

    await db.query(`
      INSERT INTO viewings (
        property_id, seeker_id,
        scheduled_at, comment, status
      )
      SELECT
        id, $1,
        NOW() + INTERVAL '2 days',
        'Демонстрационная заявка',
        'pending'
      FROM properties
      LIMIT 1
    `, [ids.seeker]);

    await db.query('COMMIT');

    console.log('Qonys demo data created successfully!');
    console.log('Users: 3');
    console.log('Properties: 7');
    console.log('Photos: ' + photos.rows.length);

  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
    await pool.end();
  }
}

seed().catch(error => {
  console.error(error);
  process.exitCode = 1;
});