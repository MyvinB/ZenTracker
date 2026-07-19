import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { dbRun, dbGet, dbAll } from '../db';

const router = Router();

// ==========================================
// TRANSACTIONS
// ==========================================

// Get all transactions for logged in user
router.get('/', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  try {
    const transactions = await dbAll(
      `SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon 
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = ?
       ORDER BY t.date DESC, t.id DESC`,
      [userId]
    );
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a transaction
router.post('/', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { amount, category_id, description, date } = req.body;

  if (amount === undefined || !category_id || !date) {
    return res.status(400).json({ error: 'Amount, category_id, and date are required' });
  }

  try {
    // Verify the category belongs to the user
    const category = await dbGet('SELECT * FROM categories WHERE id = ? AND user_id = ?', [category_id, userId]);
    if (!category) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const result = await dbRun(
      'INSERT INTO transactions (user_id, category_id, amount, description, date) VALUES (?, ?, ?, ?, ?)',
      [userId, category_id, amount, description || '', date]
    );

    const newTransaction = await dbGet(
      `SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon 
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.id = ?`,
      [result.id]
    );

    res.status(201).json(newTransaction);
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a transaction
router.put('/:id', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;
  const { amount, category_id, description, date } = req.body;

  if (amount === undefined || !category_id || !date) {
    return res.status(400).json({ error: 'Amount, category_id, and date are required' });
  }

  try {
    // Verify transaction belongs to user
    const existingTx = await dbGet('SELECT * FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingTx) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Verify the category belongs to the user
    const category = await dbGet('SELECT * FROM categories WHERE id = ? AND user_id = ?', [category_id, userId]);
    if (!category) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    await dbRun(
      'UPDATE transactions SET amount = ?, category_id = ?, description = ?, date = ? WHERE id = ?',
      [amount, category_id, description || '', date, id]
    );

    const updatedTransaction = await dbGet(
      `SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon 
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.id = ?`,
      [id]
    );

    res.json(updatedTransaction);
  } catch (error) {
    console.error('Error updating transaction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a transaction
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;

  try {
    const existingTx = await dbGet('SELECT * FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingTx) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    await dbRun('DELETE FROM transactions WHERE id = ?', [id]);
    res.json({ message: 'Transaction deleted successfully', id: parseInt(id) });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==========================================
// CATEGORIES
// ==========================================

// Get all categories
router.get('/categories', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  try {
    const categories = await dbAll(
      'SELECT * FROM categories WHERE user_id = ? ORDER BY name ASC',
      [userId]
    );
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a category
router.post('/categories', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { name, color, icon, monthly_budget } = req.body;

  if (!name || !color || !icon) {
    return res.status(400).json({ error: 'Name, color, and icon are required' });
  }

  try {
    const result = await dbRun(
      'INSERT INTO categories (user_id, name, color, icon, monthly_budget) VALUES (?, ?, ?, ?, ?)',
      [userId, name, color, icon, monthly_budget || null]
    );

    const newCategory = await dbGet('SELECT * FROM categories WHERE id = ?', [result.id]);
    res.status(201).json(newCategory);
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a category
router.put('/categories/:id', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;
  const { name, color, icon, monthly_budget } = req.body;

  if (!name || !color || !icon) {
    return res.status(400).json({ error: 'Name, color, and icon are required' });
  }

  try {
    const existingCat = await dbGet('SELECT * FROM categories WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingCat) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await dbRun(
      'UPDATE categories SET name = ?, color = ?, icon = ?, monthly_budget = ? WHERE id = ?',
      [name, color, icon, monthly_budget !== undefined ? monthly_budget : null, id]
    );

    const updatedCategory = await dbGet('SELECT * FROM categories WHERE id = ?', [id]);
    res.json(updatedCategory);
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a category
router.delete('/categories/:id', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;

  try {
    const existingCat = await dbGet('SELECT * FROM categories WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existingCat) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // SQLite will cascade delete transactions because of ON DELETE CASCADE,
    // but just to be sure we do it or let sqlite handle it
    await dbRun('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ message: 'Category deleted successfully', id: parseInt(id) });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==========================================
// BUDGET
// ==========================================

// Get monthly overall budget limit
router.get('/budget', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  try {
    let budget = await dbGet('SELECT monthly_limit FROM budgets WHERE user_id = ?', [userId]);
    if (!budget) {
      // Default to 2000 if not found for some reason
      await dbRun('INSERT INTO budgets (user_id, monthly_limit) VALUES (?, ?)', [userId, 2000]);
      budget = { monthly_limit: 2000 };
    }
    res.json(budget);
  } catch (error) {
    console.error('Error fetching budget:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Set/update monthly overall budget limit
router.post('/budget', async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const { monthly_limit } = req.body;

  if (monthly_limit === undefined || monthly_limit < 0) {
    return res.status(400).json({ error: 'Valid monthly limit is required' });
  }

  try {
    await dbRun(
      'INSERT INTO budgets (user_id, monthly_limit) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET monthly_limit = excluded.monthly_limit',
      [userId, monthly_limit]
    );
    res.json({ monthly_limit });
  } catch (error) {
    console.error('Error setting budget:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
