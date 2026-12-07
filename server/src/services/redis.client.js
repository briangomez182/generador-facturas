/**
 * Cliente Upstash Redis (REST, apto serverless). Se activa solo si hay credenciales:
 * UPSTASH_REDIS_REST_URL/TOKEN o KV_REST_API_URL/TOKEN (las que inyecta Vercel).
 */
import { Redis } from '@upstash/redis';

let client;

/** Devuelve el cliente Redis o null si no hay credenciales configuradas. */
export function getRedis() {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  client = url && token ? new Redis({ url, token, automaticDeserialization: false }) : null;
  return client;
}
