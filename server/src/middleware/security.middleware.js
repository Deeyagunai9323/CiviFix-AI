const { AppError } = require('./error.middleware');
function allowedOrigins(value = 'http://localhost:5173') {
    const origins = value.split(',').map(s => s.trim()).filter(Boolean);
    if (!origins.length || origins.some(s => {
        try { const u = new URL(s); return !['http:', 'https:'].includes(u.protocol) || u.origin !== s; }
        catch { return true; }
    })) throw new Error('Configure CORS_ORIGIN with exact HTTP(S) origins');
    return new Set(origins);
}
function corsOptions(origins) {
    return { origin(origin, cb) {
        if (origin === undefined) return cb(null, false);
        if (origins.has(origin)) return cb(null, true);
        return cb(new AppError(403, 'Origin not allowed'));
    }, methods: ['GET','HEAD','POST','PATCH','PUT','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization'], maxAge: 600 };
}
function securityHeaders(req, res, next) {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer', 'Cache-Control': 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'" });
    next();
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validClaims(decoded) {
    return decoded !== null && typeof decoded === 'object' &&
        typeof decoded.id === 'string' && uuid.test(decoded.id) &&
        typeof decoded.sid === 'string' && uuid.test(decoded.sid) &&
        Number.isInteger(decoded.exp);
}
module.exports = { allowedOrigins, corsOptions, securityHeaders, validClaims };
