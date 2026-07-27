import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ProductRecord, CollectionRecord, SellerRecord } from '@/lib/storage/indexeddb';

let supabaseClientInstance: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (!supabaseClientInstance) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment.');
    }
    supabaseClientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseClientInstance;
}

export { getSupabaseClient };

export async function signUpSupabase(
  email: string,
  password: string,
  metadata: { name: string; store_name: string }
): Promise<{ data: unknown; error: Error | null }> {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
  return { data, error };
}

export async function signInSupabase(
  email: string,
  password: string
): Promise<{ data: unknown; error: Error | null }> {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
}

export async function signOutSupabase(): Promise<{ error: Error | null }> {
  const { error } = await getSupabaseClient().auth.signOut();
  return { error };
}

export async function getCurrentUser(): Promise<{ data: { user: unknown } | null; error: Error | null }> {
  const { data, error } = await getSupabaseClient().auth.getUser();
  return { data, error };
}

export async function upsertProductDB(product: ProductRecord): Promise<{ error: Error | null }> {
  const { error } = await getSupabaseClient().from('products').upsert({
    id: product.id,
    title: product.title,
    description: product.description || '',
    price: product.price,
    images: product.images,
    status: product.status,
    collections: product.collections,
    colors: product.colors,
    seller_id: product.sellerId,
    updated_at: new Date(product.updatedAt).toISOString(),
  });
  return { error };
}

export async function upsertCollectionDB(collection: CollectionRecord): Promise<{ error: Error | null }> {
  const { error } = await getSupabaseClient().from('collections').upsert({
    id: collection.id,
    name: collection.name,
    description: collection.description || '',
    product_ids: collection.productIds,
    seller_id: collection.sellerId,
    updated_at: new Date(collection.updatedAt).toISOString(),
  });
  return { error };
}
