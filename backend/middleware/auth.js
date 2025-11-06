const jwt = require('jsonwebtoken');

function ensureAuth(req, res, next) {
  // Get the Authorization header
  const auth = req.headers.authorization;

  // If no token is provided → unauthorized
  if (!auth) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Expect header format: "Bearer <token>"
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = parts[1];
  const cleanedToken = token?.replace(/^"|"$/g, ''); 

  try {
    // Verify and decode the token using secret key
    const payload = jwt.verify(cleanedToken, process.env.JWT_SECRET || 'secret');

    // Attach user info from token to request object
    req.user = { id: payload.sub };

    // Allow request to continue to next middleware/route
    next();
  } catch (err) {
    console.error('JWT verification failed:', err.message);
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

module.exports = { ensureAuth };
