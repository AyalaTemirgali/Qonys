BEGIN;

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Пользователи
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone VARCHAR(30),
    role VARCHAR(20) NOT NULL DEFAULT 'seeker'
        CHECK (role IN ('owner', 'seeker', 'moderator')),
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Объявления о недвижимости
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,

    deal_type VARCHAR(10) NOT NULL
        CHECK (deal_type IN ('rent', 'sale')),

    property_type VARCHAR(20) NOT NULL
        CHECK (property_type IN (
            'apartment', 'house', 'commercial', 'land'
        )),

    price NUMERIC(15, 2) NOT NULL CHECK (price > 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'KZT',

    city VARCHAR(100) NOT NULL,
    district VARCHAR(100),
    address TEXT NOT NULL,

    rooms INTEGER CHECK (rooms > 0),
    area NUMERIC(10, 2) NOT NULL CHECK (area > 0),
    floor INTEGER CHECK (floor >= 0),
    total_floors INTEGER CHECK (total_floors > 0),
    year_built INTEGER,

    location GEOGRAPHY(POINT, 4326) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'approved', 'rejected', 'archived'
        )),

    moderator_id UUID REFERENCES users(id),
    rejection_reason TEXT,
    moderated_at TIMESTAMPTZ,

    views_count INTEGER NOT NULL DEFAULT 0
        CHECK (views_count >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (floor <= total_floors)
);

-- 3. Фотографии недвижимости
CREATE TABLE IF NOT EXISTS property_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    property_id UUID NOT NULL
        REFERENCES properties(id) ON DELETE CASCADE,

    bucket_name VARCHAR(100) NOT NULL
        DEFAULT 'property-photos',

    object_key TEXT UNIQUE NOT NULL,
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Записи на просмотр недвижимости
CREATE TABLE IF NOT EXISTS viewings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    property_id UUID NOT NULL
        REFERENCES properties(id) ON DELETE CASCADE,

    seeker_id UUID NOT NULL
        REFERENCES users(id),

    scheduled_at TIMESTAMPTZ NOT NULL,
    comment TEXT,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'confirmed', 'rejected',
            'cancelled', 'completed'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Избранные объявления
CREATE TABLE IF NOT EXISTS favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    property_id UUID NOT NULL
        REFERENCES properties(id) ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, property_id)
);

-- 6. Сообщения пользователей
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    sender_id UUID NOT NULL
        REFERENCES users(id),

    receiver_id UUID NOT NULL
        REFERENCES users(id),

    property_id UUID
        REFERENCES properties(id) ON DELETE SET NULL,

    content TEXT NOT NULL
        CHECK (length(trim(content)) > 0),

    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (sender_id <> receiver_id)
);

-- Индексы для ускорения поиска
CREATE INDEX IF NOT EXISTS idx_properties_location
    ON properties USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_properties_price
    ON properties(price);

CREATE INDEX IF NOT EXISTS idx_properties_city
    ON properties(city);

CREATE INDEX IF NOT EXISTS idx_properties_district
    ON properties(district);

CREATE INDEX IF NOT EXISTS idx_properties_rooms
    ON properties(rooms);

CREATE INDEX IF NOT EXISTS idx_properties_status
    ON properties(status);

CREATE INDEX IF NOT EXISTS idx_properties_deal_type
    ON properties(deal_type);

CREATE INDEX IF NOT EXISTS idx_properties_owner
    ON properties(owner_id);

CREATE INDEX IF NOT EXISTS idx_photos_property
    ON property_photos(property_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_photos_one_cover
    ON property_photos(property_id) WHERE is_cover;

CREATE INDEX IF NOT EXISTS idx_viewings_property
    ON viewings(property_id);

CREATE INDEX IF NOT EXISTS idx_viewings_seeker
    ON viewings(seeker_id);

CREATE INDEX IF NOT EXISTS idx_messages_chat
    ON messages(sender_id, receiver_id, created_at);

COMMIT;