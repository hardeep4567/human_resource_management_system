const requestWindows = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 10;
const MAX_TRACKED_IPS = 2000;

const pruneExpiredWindows = (now) => {
  for (const [ip, window] of requestWindows) {
    if (window.resetAt <= now) requestWindows.delete(ip);
  }
};

const limitPublicAssistant = (req, res, next) => {
  const now = Date.now();
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  let window = requestWindows.get(ip);

  if (!window || window.resetAt <= now) {
    if (requestWindows.size >= MAX_TRACKED_IPS) pruneExpiredWindows(now);
    if (requestWindows.size >= MAX_TRACKED_IPS) {
      return res.status(503).json({
        success: false,
        message: 'The public assistant is temporarily busy. Please sign in and try again.',
      });
    }

    window = { count: 0, resetAt: now + WINDOW_MS };
    requestWindows.set(ip, window);
  }

  if (window.count >= MAX_REQUESTS_PER_WINDOW) {
    const retryAfterSeconds = Math.max(1, Math.ceil((window.resetAt - now) / 1000));
    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'You have reached the guest assistant limit. Please try again later or sign in to continue.',
    });
  }

  window.count += 1;
  return next();
};

module.exports = limitPublicAssistant;
