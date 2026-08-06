import { NextResponse } from 'next/server';

export function successResponse<T>(
  data: T,
  init?: ResponseInit
): NextResponse<{ data: T; error: null }> {
  return NextResponse.json({ data, error: null }, init);
}

export function errorResponse(
  message: string,
  status: number = 500
): NextResponse<{ data: null; error: string }> {
  return NextResponse.json({ data: null, error: message }, { status });
}

export function handleApiError(error: unknown, context: string): NextResponse {
  const message = error instanceof Error ? error.message : 'Internal server error';
  console.error(`Error in ${context}:`, message);
  return errorResponse(message, 500);
}
