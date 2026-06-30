const { decode } = require('next-auth/jwt');

const verifySession = async (req, res, next) => {
  // Bypass session check during unit/integration testing
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  try {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) {
      return res.status(401).json({ error: 'Unauthorized: No session cookies provided' });
    }

    // Parse cookies manually
    const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
      const parts = cookie.split('=');
      const key = parts[0]?.trim();
      const value = parts.slice(1).join('=')?.trim();
      if (key && value) {
        acc[key] = decodeURIComponent(value);
      }
      return acc;
    }, {});

    // Support both secure (production) and insecure (development) NextAuth cookies
    const tokenName = cookies['__Secure-next-auth.session-token']
      ? '__Secure-next-auth.session-token'
      : 'next-auth.session-token';

    const sessionToken = cookies[tokenName];

    if (!sessionToken) {
      return res.status(401).json({ error: 'Unauthorized: Session token not found' });
    }

    const expectedSecret = process.env.AUTH_SECRET;
    if (!expectedSecret) {
      console.warn('Warning: AUTH_SECRET is not set in Express environment variables.');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // Decrypt the NextAuth JWE token
    const decoded = await decode({
      token: sessionToken,
      secret: expectedSecret,
      salt: tokenName,
    });

    if (!decoded) {
      return res.status(401).json({ error: 'Unauthorized: Invalid session' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    console.error('Session verification error:', error);
    return res.status(401).json({ error: 'Unauthorized: Session verification failed' });
  }
};

module.exports = {
  verifySession
};
