import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { many } from './db';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const badRequest = (message: string, detail?: unknown) => new ApiError(400, message, detail);
export const unauthorized = (message = 'Bạn cần đăng nhập để tiếp tục.') => new ApiError(401, message);
export const forbidden = (message = 'Bạn không có quyền thực hiện thao tác này.') => new ApiError(403, message);
export const notFound = (message = 'Không tìm thấy dữ liệu.') => new ApiError(404, message);

/** Persist a server-side error so the admin dashboard can surface it. */
export async function logError(
  level: 'error' | 'warning',
  message: string,
  detail?: unknown,
  path?: string,
): Promise<void> {
  const serialized =
    detail === undefined
      ? null
      : typeof detail === 'string'
        ? detail
        : JSON.stringify(detail, Object.getOwnPropertyNames(detail as object), 2).slice(0, 8000);

  try {
    await many(
      `INSERT INTO error_logs (level, message, detail, path) VALUES ($1, $2, $3, $4)`,
      [level, message.slice(0, 500), serialized, path ?? null],
    );
  } catch (loggingFailure) {
    console.error('[errors] could not persist error log', loggingFailure);
  }
}

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Dữ liệu không hợp lệ.',
      fields: error.flatten().fieldErrors,
    });
    return;
  }

  if (error instanceof ApiError) {
    if (error.status >= 500) {
      void logError('error', error.message, error.detail, req.originalUrl);
    }
    res.status(error.status).json({ error: error.message, detail: error.detail ?? null });
    return;
  }

  const message = error instanceof Error ? error.message : 'Lỗi không xác định';
  console.error('[api] unhandled error', error);
  void logError('error', message, error instanceof Error ? error.stack : error, req.originalUrl);
  res.status(500).json({ error: 'Máy chủ gặp lỗi. Vui lòng thử lại.' });
}

/** Wraps async handlers so rejected promises reach the error middleware. */
export function asyncHandler<T extends (req: Request, res: Response, next: NextFunction) => Promise<unknown>>(
  handler: T,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void handler(req, res, next).catch(next);
  };
}
