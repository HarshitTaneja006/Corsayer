/**
 * API helpers: validation, error responses, JSON helpers.
 */
import { NextResponse } from 'next/server'
import { ZodError, ZodSchema } from 'zod'

export function ok(data: any, init?: ResponseInit) {
  return NextResponse.json(data, init)
}

export function fail(message: string, status = 400, details?: any) {
  return NextResponse.json({ error: message, details }, { status })
}

export function unauthorized(message = 'Unauthorized') {
  return NextResponse.json({ error: message }, { status: 401 })
}

export function rateLimited(resetAt: number) {
  return NextResponse.json(
    { error: 'Too many requests' },
    { status: 429, headers: { 'X-RateLimit-Reset': String(Math.ceil(resetAt / 1000)) } }
  )
}

/** Validate a value against a Zod schema, returning a NextResponse-friendly error */
export function validate<T>(schema: ZodSchema<T>, value: unknown):
  | { ok: true; data: T }
  | { ok: false; response: NextResponse } {
  try {
    const data = schema.parse(value)
    return { ok: true, data }
  } catch (e) {
    if (e instanceof ZodError) {
      return {
        ok: false,
        response: fail('Validation error', 422, e.issues.map(err => ({
          path: err.path.join('.'),
          message: err.message,
        }))),
      }
    }
    return { ok: false, response: fail('Invalid input', 400) }
  }
}

/** Wrap an async handler with try/catch + 500 fallback */
export function withErrors<T extends (...args: any[]) => Promise<any>>(fn: T): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args)
    } catch (e: any) {
      const errorId = Math.random().toString(36).slice(2, 10)
      console.error(`[api] [${errorId}]`, e)
      return fail(`Internal server error (ref: ${errorId})`, 500)
    }
  }) as T
}
