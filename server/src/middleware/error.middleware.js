// Central error handling; never expose raw database/parser errors.
const { STATUS_CODES } = require('node:http');
class AppError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}
function normalize(error) {
    const e = error || {};
    if (e.type === 'entity.parse.failed') return [400, 'Malformed JSON body'];
    if (e.type === 'entity.too.large') return [413, 'Request body too large'];
    if (e.code === 'LIMIT_FILE_SIZE') return [413, 'File exceeds 10 MB'];
    if (typeof e.code === 'string' && e.code.startsWith('LIMIT_')) return [400, 'Invalid multipart upload'];
    if (e.code === 'ER_DUP_ENTRY') return [409, 'Conflicting record'];
    if (['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(e.code)) return [409, 'Concurrent change; retry request'];
    if (['ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST', 'ER_CON_COUNT_ERROR'].includes(e.code)) return [503, 'Service temporarily unavailable'];
    const status = e.status || e.statusCode;
    if (e instanceof AppError && status === 503) {
    return [503, e.message];
}
    if (Number.isInteger(status) && status >= 400 && status < 500) {
        return [status, e instanceof AppError ? e.message : (STATUS_CODES[status] || 'Request failed')];
    }
    return [500, 'Internal server error'];
}
function notFound(req, res, next) { next(new AppError(404, 'Route not found')); }
function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);
    const [status, message] = normalize(error);
    if (status >= 500) {
        // No request bodies, tokens, SQL, paths, or raw exception messages in logs.
        const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code) ? error.code : 'UNEXPECTED_ERROR';
        console.error(`[CiviFix] HTTP ${status}: ${code}`);
    }
    return res.status(status).json({ success: false, message });
}
const rateLimitMessage = { success: false, message: 'Too many attempts. Try again later.' };
module.exports = { AppError, normalize, notFound, errorHandler, rateLimitMessage };
