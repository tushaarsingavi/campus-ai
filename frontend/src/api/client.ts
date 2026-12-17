import { getRefreshToken, setRefreshToken, getToken, resetSession, getDemoUserId, setSession } from '../utils/identity'

const API_BASE = ''

/**
 * Broadcast when the API stops (and starts) answering.
 *
 * A dead server otherwise surfaces as one red message per panel that happened
 * to be fetching, which reads as "everything is broken in many ways". These
 * events let a single component take over the screen with one explanation.
 * They are only fired for status 0 — a real HTTP response, even a 500, means
 * the server is up and the page can report its own error.
 */
export const CONNECTION_LOST_EVENT = 'campus:connection-lost'
export const CONNECTION_RESTORED_EVENT = 'campus:connection-restored'

let connectionDown = false

function announceConnectionLost(): void {
  connectionDown = true
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CONNECTION_LOST_EVENT))
}

function announceConnectionRestored(): void {
  // Only the transition matters — otherwise every successful request would
  // dispatch, and a page making twenty calls would fire twenty events.
  if (!connectionDown) return
  connectionDown = false
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CONNECTION_RESTORED_EVENT))
}

/** Thrown with the HTTP status attached, so callers can special-case 401/403. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }

  /** The caller is not signed in (or the token is dead). Sign in again. */
  get isAuthError(): boolean {
    return this.status === 401
  }

  /** The caller is signed in, but this account may not do this. */
  get isForbidden(): boolean {
    return this.status === 403
  }

  /** No response at all — server down, offline, DNS. */
  get isNetworkError(): boolean {
    return this.status === 0
  }
}

/** Shared in-flight refresh promise — prevents concurrent refresh attempts. */
let refreshPromise: Promise<boolean> | null = null

/** Reset the expiredHandled flag when a new session is established. */
export function resetExpiredHandled(): void {
  expiredHandled = false
}

/** The refresh token mutex is replaced by a shared in-flight promise. */
/* removed: let refreshMutex = false */

/** Attempt to refresh the access token using the stored refresh token. */
export async function attemptRefreshAuthToken(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  // Use shared promise to prevent concurrent refresh operations
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        // Send refresh token WITHOUT Authorization header — refresh endpoint
        // only needs the refresh token in the request body, not a Bearer token
        // Including an access token can trigger JwtAuthFilter which may validate/expire
        // the access token and cause the refresh to fail unnecessarily.
        const resp = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken }),
          credentials: 'omit',
        })

        if (!resp.ok) {
          const errBody = await resp.text()
          console.warn('Refresh token request failed:', resp.status, errBody)
          return false
        }

        const data = await resp.json()
        // data = { token: newJwt, refreshToken: newRefreshToken, ... }
        if (data && data.token) {
          setSession(data.token, {
            id: data.id,
            role: data.role,
            name: data.fullName,
            profileId: data.profileId,
          })
          // Store new refresh token if provided
          if (data.refreshToken) {
            setRefreshToken(data.refreshToken)
          }
          resetExpiredHandled()
          return true
        }
        return false
      } catch (err) {
        console.error('Refresh token request error:', err)
        return false
      } finally {
        // Allow the next waiting request to start a refresh
        refreshPromise = null
      }
    })()
  }

  // Wait for the ongoing (or just-started) refresh to complete
  return refreshPromise
}

/**
 * One recoverable "your session ended" event per page load.
 *
 * Several queries reject with 401 at the same moment when a token dies, and
 * each one must not fight to redirect. The session is torn down once; every
 * subsequent 401 just rejects with the same clear error. The full reload is
 * deliberate: it drops all in-memory state, so the next sign-in starts from a
 * genuinely clean slate instead of inheriting the previous account's caches.
 */
let expiredHandled = false

function handleUnauthorized(message?: string): never {
  const detail = message || 'Your session has ended. Please sign in again.'
  if (!expiredHandled) {
    expiredHandled = true
    resetSession('expired')
    // Schedule redirect instead of throwing after - throwing escapes React ErrorBoundary
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.assign('/login')
    }
  }
  // Return never without throwing - redirect already scheduled
  throw new ApiError(401, detail)
}

/** Pull the most useful human sentence out of an error body. */
async function errorMessage(res: Response): Promise<string> {
  // Try to parse JSON body safely
  let body: unknown
  try {
    body = await res.json()
  } catch {
    body = null
  }

  // If JSON parsed successfully and is an object, extract error message
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>
    // Check for common error message keys
    for (const key of ['error', 'message', 'detail']) {
      const value = b[key]
      if (typeof value === 'string' && value.trim()) {
        return value
      }
    }
    // If body has other string properties, return the first one found
    const stringValues = Object.entries(b).filter(
      ([_, v]) => typeof v === 'string'
    )
    if (stringValues.length > 0) {
      return stringValues[0][1] as string
    }
  }

  // Status-based fallback messages
  if (res.status === 403) return 'Your account does not have access to this.'
  if (res.status === 404) return 'That item could not be found.'
  if (res.status >= 500) return 'The server ran into a problem. Please try again.'

  // Last resort: return status or body
  if (body !== null && body !== undefined) {
    return JSON.stringify(body)
  }
  return `Request failed (HTTP ${res.status}).`
}

function authHeader(): Record<string, string> {
  const token = getToken()
  // Prefer JWT token if present — demo user is only for prototype testing
  if (token) {
    return { Authorization: `Bearer ${token}` }
  }
  const demoUserId = getDemoUserId()
  if (demoUserId) {
    return { 'X-Demo-User': demoUserId }
  }
  return {}
}

/**
 * Make an API request with automatic 401 refresh retry logic.
 *
 * On 401:
 *   1. Skip refresh for /auth/ endpoints to avoid loops
 *   2. Use the shared Promise-based refresh (multiple 401s wait for same refresh)
 *   3. Retry the original request at most once after successful refresh
 *   4. If refresh fails or retry still returns 401, clear session and redirect
 *
 * On 403: reject immediately — signing in again would change nothing.
 */
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...authHeader(),
    ...(options.headers as Record<string, string>),
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'omit',
    })
  } catch {
    announceConnectionLost()
    throw new ApiError(0, 'Could not reach the campus server. Check your connection and try again.')
  }

  // Any answer at all means the server is alive again.
  announceConnectionRestored()

  // 401 means "we do not know who you are" — attempt refresh before giving up.
  // 403 means "we know exactly who you are, and this is not for you" — the
  // session is fine and signing in again would change nothing.
  if (res.status === 401) {
    // Skip refresh for auth endpoints themselves to avoid loops
    if (!path.startsWith('/auth/')) {
      // Use the Promise-based shared refresh - multiple 401s wait for same refresh
      const refreshed = await attemptRefreshAuthToken()
      if (refreshed) {
        // Retry the original request with the new token (at most once after successful refresh)
        const retryHeaders: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: getToken() ? `Bearer ${getToken()}` : '',
        }
        // Copy over other headers except Authorization (already set with new token)
        for (const [key, value] of Object.entries(options.headers as Record<string, string>)) {
          if (key !== 'Authorization') {
            retryHeaders[key] = value
          }
        }
        const retryRes = await fetch(`${API_BASE}${path}`, {
          ...options,
          headers: retryHeaders,
          credentials: 'omit',
        })
        if (retryRes.ok || retryRes.status === 204) {
          if (retryRes.status === 204) return undefined as T
          return retryRes.json().catch(() => {
            throw new Error(`HTTP ${retryRes.status}: Response was not valid JSON`)
          })
        }
        // If retry still fails (e.g., 401 again), fall through to handleUnauthorized
        // This prevents infinite refresh loops
      }
    }
    return handleUnauthorized(await errorMessage(res))
  }

  if (!res.ok) {
    throw new ApiError(res.status, await errorMessage(res))
  }

  if (res.status === 204) return undefined as T
  return res.json().catch(() => {
    throw new Error(`HTTP ${res.status}: Response was not valid JSON`)
  })
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  postForm: <T>(path: string, formData: FormData) =>
    fetch(`${API_BASE}${path}`, {
      method: 'POST',
      body: formData,
      headers: {
        ...authHeader(),
        'Content-Type': 'multipart/form-data',
      },
      credentials: 'omit',
    })
      .catch(() => {
        announceConnectionLost()
        throw new ApiError(0, 'Could not reach the campus server. Check your connection and try again.')
      })
      .then(async (res) => {
        announceConnectionRestored()
        if (res.status === 401) return handleUnauthorized(await errorMessage(res))
        if (!res.ok) {
          throw new ApiError(res.status, await errorMessage(res))
        }
        return res.json() as Promise<T>
      }),
}