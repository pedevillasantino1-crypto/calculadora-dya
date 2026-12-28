import { AppError } from '../shared/validation.js';

/** Cabeceras de seguridad, incluida una política de contenido sin scripts externos. */
export function securityHeaders({ secure }) {
  const csp = [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join('; ');
  return (req, res, next) => {
    res.set({
      'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    if (secure) res.set('Strict-Transport-Security', 'max-age=15552000');
    next();
  };
}

/** Rechaza cambios que vengan de otro sitio (CSRF), además de las cookies SameSite. */
export function sameOrigin(publicUrl) {
  const allowed = publicUrl ? new URL(publicUrl).host : null;
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.path.startsWith('/webhooks/')) return next();
    const site = req.headers['sec-fetch-site'];
    if (site === 'cross-site') return next(new AppError(403, 'Origen no permitido.'));
    const { origin } = req.headers;
    if (origin) {
      let host = '';
      try { host = new URL(origin).host; } catch { /* origen "null" */ }
      if (host !== req.headers.host && host !== allowed && site !== 'same-origin') return next(new AppError(403, 'Origen no permitido.'));
    }
    next();
  };
}

/** Límite de intentos por IP, en memoria (con varios procesos conviene Redis). */
export function rateLimit({ max, minutes, message = 'Demasiados intentos. Probá de nuevo en unos minutos.' }) {
  const hits = new Map();
  return (req, res, next) => {
    const t = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.until < t) hits.delete(k);
    let h = hits.get(req.ip);
    if (!h || h.until < t) hits.set(req.ip, h = { n: 0, until: t + minutes * 6e4 });
    if (++h.n > max) {
      res.set('Retry-After', String(Math.ceil((h.until - t) / 1000)));
      return next(new AppError(429, message));
    }
    next();
  };
}
