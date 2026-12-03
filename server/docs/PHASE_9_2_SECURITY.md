# Phase 9.2 security hardening
- Exact CORS origin allowlist; comma-separated CORS_ORIGIN, no trailing slash. Default http://localhost:5173. Requests without Origin (Thunder Client) still work; CORS is not authentication.
- No-store, nosniff, frame denial, no-referrer, restrictive CSP on API responses. X-Powered-By disabled. Production disables temporary /api/{role}/access endpoints.
- Signed JWT must contain UUID user/session IDs and integer expiration; session checks remain authoritative. Login locks user row and rechecks password hash and active status before session creation. Missing accounts perform dummy bcrypt work; not a guarantee of identical timing.
- Registration validates optional phone/address and rejects nonempty avatar; upload via authenticated PROFILE media API then PATCH /api/profile/avatar. Existing accounts unchanged.
- No schema or package changes. Existing rate limits remain process-local; use shared store and trusted proxy configuration for multi-instance deployment. TLS, secret rotation, dependency audit, full MySQL concurrency tests remain required. Do not blindly run npm audit fix --force. No changes to deadlines.
