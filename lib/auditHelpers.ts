import type { NextRequest } from 'next/server';

export const getClientIp = (request: NextRequest | Request): string | null => {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }

  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  return null;
};

export const getUserAgent = (request: NextRequest | Request): string | null => {
  return request.headers.get('user-agent') || null;
};
