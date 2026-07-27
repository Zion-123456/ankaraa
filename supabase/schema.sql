-- Ankaraa Supabase schema
-- Run this in your Supabase project SQL editor.

create extension if not exists "uuid-ossp";

create table if not exists sellers (
  id text primary key,
  name text not null,
  email text unique not null,
  phone text,
  store_name text,
  store_slug text unique not null,
  whatsapp_number text,
  created_at timestamptz not null default now()
);

create table if not exists collections (
  id text primary key,
  name text not null,
  description text,
  product_ids text[] default array[]::text[],
  created_at timestamptz not null default now(),
  seller_id text references sellers(id) on delete cascade
);

create index if not exists idx_collections_seller_id on collections(seller_id);

create table if not exists products (
  id text primary key,
  title text not null,
  description text,
  price numeric not null,
  images text[] not null,
  status text not null check (status in ('available','reserved','sold')),
  collections text[] default array[]::text[],
  colors text[] default array[]::text[],
  sku text,
  confidence numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  seller_id text references sellers(id) on delete cascade
);

create index if not exists idx_products_seller_id on products(seller_id);
create index if not exists idx_products_status on products(status);

create table if not exists images (
  id text primary key,
  product_id text not null,
  url text not null,
  cloudinary_url text,
  uploaded boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_images_product_id on images(product_id);

create table if not exists sync_queue (
  id text primary key,
  action text not null,
  entity text not null,
  entity_id text not null,
  payload jsonb not null,
  retries integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists metrics (
  id text primary key,
  session_id text not null,
  seller_id text not null,
  started_at bigint not null,
  completed_at bigint,
  capture_to_publish_ms bigint,
  ai_edits_per_product jsonb not null default '[]'::jsonb,
  duplicate_detections integer not null default 0,
  voice_used boolean not null default false,
  voice_vs_typing text not null default 'typing',
  processing_time_ms bigint not null default 0,
  published_count integer not null default 0,
  drop_off_step text,
  created_at bigint not null
);

create index if not exists idx_metrics_session_id on metrics(session_id);
