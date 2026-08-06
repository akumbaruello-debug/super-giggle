import { NextResponse } from 'next/server';

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public fields?: Record<string, string>) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super(`${resource}${id ? ` with id: ${id}` : ''} not found`, 404, 'NOT_FOUND');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export function handleApiError(error: unknown, context?: string): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      { data: null, error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }

  if (error instanceof Error) {
    console.error(`Error in ${context}:`, error.message);
    return NextResponse.json(
      { data: null, error: error.message },
      { status: 500 }
    );
  }

  console.error(`Unknown error in ${context}:`, error);
  return NextResponse.json(
    { data: null, error: 'Internal server error' },
    { status: 500 }
  );
}

export function formatValidationErrors(fields: Record<string, string>): ValidationError {
  const messages = Object.values(fields).join(', ');
  return new ValidationError(messages, fields);
}