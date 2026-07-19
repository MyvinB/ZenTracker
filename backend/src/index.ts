import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/auth';
import transactionRoutes from './routes/transactions';
import receiptRoutes from './routes/receipts';
import { authenticateToken } from './middleware/auth';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', authenticateToken, transactionRoutes);
app.use('/api/receipts', authenticateToken, receiptRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Serve static assets (compiled Expo Web app)
const webDistPath = path.join(__dirname, '../../mobile/dist');
app.use(express.static(webDistPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(webDistPath, 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`ZenBudget sync server running on http://localhost:${PORT}`);
});
