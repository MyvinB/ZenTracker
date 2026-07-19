import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { dbRun, dbGet } from '../db';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'zenbudget-default-jwt-secret-key-12345';

// Predefined categories to assign to new users
const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', color: '#FF7A00', icon: 'Utensils', budget: 300 },
  { name: 'Shopping', color: '#FF3366', icon: 'ShoppingBag', budget: 150 },
  { name: 'Transport', color: '#3399FF', icon: 'Car', budget: 100 },
  { name: 'Utilities', color: '#FFCC00', icon: 'Zap', budget: 200 },
  { name: 'Entertainment', color: '#B800FF', icon: 'Film', budget: 100 },
  { name: 'Health & Medical', color: '#00E575', icon: 'HeartPulse', budget: 50 },
  { name: 'Rent & Housing', color: '#7000FF', icon: 'Home', budget: 1000 },
  { name: 'Other', color: '#8E8E93', icon: 'DollarSign', budget: 100 }
];

// REGISTER
router.post('/register', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    // Check if user already exists
    const existingUser = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const userResult = await dbRun('INSERT INTO users (email, password) VALUES (?, ?)', [email, passwordHash]);
    const userId = userResult.id;

    // Create default budget limit for user (defaults to 0 for plain tracking)
    await dbRun('INSERT INTO budgets (user_id, monthly_limit) VALUES (?, ?)', [userId, 0]);

    // Create default categories for the new user
    for (const cat of DEFAULT_CATEGORIES) {
      await dbRun(
        'INSERT INTO categories (user_id, name, color, icon, monthly_budget) VALUES (?, ?, ?, ?, ?)',
        [userId, cat.name, cat.color, cat.icon, cat.budget]
      );
    }

    // Generate JWT token
    const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: userId, email }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// LOGIN
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Generate token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET ME (current user)
router.get('/me', async (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    jwt.verify(token, JWT_SECRET, async (err, decoded: any) => {
      if (err) return res.status(403).json({ error: 'Invalid or expired token' });
      
      const user = await dbGet('SELECT id, email, created_at FROM users WHERE id = ?', [decoded.userId]);
      if (!user) return res.status(404).json({ error: 'User not found' });
      
      res.json(user);
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

const googleClient = new OAuth2Client();

// GOOGLE AUTH
router.post('/google', async (req: Request, res: Response) => {
  const { idToken } = req.body;

  if (!idToken) {
    return res.status(400).json({ error: 'Google ID token is required' });
  }

  try {
    let email: string;
    let googleId: string;

    // Developer bypass for mock token testing
    if (idToken === 'mock-google-token' || idToken.startsWith('mock-')) {
      email = 'google.user@example.com';
      googleId = 'google-mock-id-12345';
    } else {
      // Verify token
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        return res.status(400).json({ error: 'Invalid Google token payload' });
      }
      email = payload.email.toLowerCase();
      googleId = payload.sub;
    }

    // Check if user already exists by googleId first
    let user = await dbGet('SELECT * FROM users WHERE google_id = ?', [googleId]);

    // If not found by googleId, check by email (user signed up via email earlier)
    if (!user) {
      user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
      if (user) {
        // Link Google ID to existing email account
        await dbRun('UPDATE users SET google_id = ? WHERE id = ?', [googleId, user.id]);
        user.google_id = googleId;
      }
    }

    // If still no user, create a new one
    if (!user) {
      // Hash a random password because password field is NOT NULL in SQLite
      const salt = await bcrypt.genSalt(10);
      const randomPassword = Math.random().toString(36).substring(2) + Date.now().toString(36);
      const passwordHash = await bcrypt.hash(randomPassword, salt);

      const userResult = await dbRun(
        'INSERT INTO users (email, password, google_id) VALUES (?, ?, ?)',
        [email, passwordHash, googleId]
      );
      const userId = userResult.id;

      // Create default budget limit for user (defaults to 0 for plain tracking)
      await dbRun('INSERT INTO budgets (user_id, monthly_limit) VALUES (?, ?)', [userId, 0]);

      // Create default categories for the new user
      for (const cat of DEFAULT_CATEGORIES) {
        await dbRun(
          'INSERT INTO categories (user_id, name, color, icon, monthly_budget) VALUES (?, ?, ?, ?, ?)',
          [userId, cat.name, cat.color, cat.icon, cat.budget]
        );
      }

      user = { id: userId, email };
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });

    res.json({
      message: 'Google login successful',
      token,
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(400).json({ error: 'Google login failed' });
  }
});

export default router;
