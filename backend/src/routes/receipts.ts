import { Router, Response } from 'express';
import multer from 'multer';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { AuthRequest } from '../middleware/auth';
import { dbAll } from '../db';

const router = Router();

// Setup Multer to store uploaded receipt images in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // limit to 5MB
});

// Helper: Convert buffer to generative part for Gemini API
function fileToGenerativePart(buffer: Buffer, mimeType: string) {
  return {
    inlineData: {
      data: buffer.toString('base64'),
      mimeType
    }
  };
}

// Receipt Scanning endpoint
router.post('/scan', upload.single('receipt'), async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: 'No receipt image file uploaded' });
  }

  // Check for API key
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined in environment. Falling back to mock extraction.');
    // Mock extraction for testing/fallback if the user hasn't set their key yet
    return res.json({
      merchant: 'Starbucks Coffee (Mock)',
      amount: 14.50,
      date: new Date().toISOString().split('T')[0],
      category_name: 'Food & Dining',
      is_mock: true
    });
  }

  try {
    // 1. Fetch user's existing categories so Gemini can map the receipt to an exact existing category!
    const userCategories = await dbAll('SELECT id, name FROM categories WHERE user_id = ?', [userId]);
    const categoryListStr = userCategories.map(c => `"${c.name}" (ID: ${c.id})`).join(', ');

    // 2. Initialize Gemini API client
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

    // 3. Prepare the image generative part
    const imagePart = fileToGenerativePart(file.buffer, file.mimetype);

    // 4. Create the prompt instruction
    const prompt = `
      You are an expert expense parser. Analyze this receipt image and extract:
      1. The total amount spent (as a positive number, e.g. 15.50). Do not include currency symbols.
      2. The merchant name (e.g. "Walmart", "McDonald's"). Keep it brief.
      3. The date of the transaction (in YYYY-MM-DD format). If no date is visible or readable, default to the current date: "${new Date().toISOString().split('T')[0]}".
      4. The best matching category for this receipt. You MUST choose the category that fits best from the user's categories listed below. If none of them fit, return "Other".
      
      User's categories: [${categoryListStr}]
      
      Your output must be JSON format only, with keys:
      {
        "amount": number,
        "merchant": string,
        "date": string,
        "category_name": string
      }
      
      Do not return any conversational text, markdowns, or backticks. Only return raw JSON.
    `;

    // 5. Query Gemini
    const result = await model.generateContent([prompt, imagePart]);
    const responseText = result.response.text().trim();
    
    console.log('Gemini raw response:', responseText);

    // Clean up response text if Gemini wraps it in ```json ... ```
    let cleanJsonStr = responseText;
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```(json)?/, '').replace(/```$/, '').trim();
    }

    const parsedData = JSON.parse(cleanJsonStr);
    
    // Find the category ID matching the category_name
    let categoryId = null;
    const matchedCategory = userCategories.find(
      c => c.name.toLowerCase() === parsedData.category_name.toLowerCase()
    );

    if (matchedCategory) {
      categoryId = matchedCategory.id;
    } else {
      // Fallback: Find "Other" category or just the first category
      const otherCategory = userCategories.find(c => c.name.toLowerCase().includes('other'));
      categoryId = otherCategory ? otherCategory.id : (userCategories[0]?.id || null);
    }

    res.json({
      amount: parsedData.amount || 0,
      merchant: parsedData.merchant || 'Unknown Merchant',
      date: parsedData.date || new Date().toISOString().split('T')[0],
      category_name: parsedData.category_name || 'Other',
      category_id: categoryId,
      is_mock: false
    });

  } catch (error) {
    console.error('Error scanning receipt with Gemini:', error);
    res.status(500).json({ error: 'Failed to process receipt image. Please try entering manually.' });
  }
});

export default router;
