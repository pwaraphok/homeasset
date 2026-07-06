import jwt from 'jsonwebtoken';

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = '12345678';

export function loginHandler(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  const normalizedUsername = String(username).trim().toLowerCase();
  if (normalizedUsername !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ message: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { sub: ADMIN_USERNAME, username: ADMIN_USERNAME, role: 'admin' },
    process.env.JWT_SECRET || 'change-this-secret-in-production',
    { expiresIn: '8h' }
  );

  return res.json({
    token,
    user: {
      username: ADMIN_USERNAME,
      displayName: 'Administrator'
    }
  });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'change-this-secret-in-production');
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}
