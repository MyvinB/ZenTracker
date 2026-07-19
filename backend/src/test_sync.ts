// Using native fetch standard in Node 18+ and Node 20+.
import { dbGet, dbRun } from './db';

const PORT = 5001;
const BASE_URL = `http://localhost:${PORT}`;

async function runTest() {
  console.log('--- Starting Integration Test ---');
  
  // Wait a moment for tables to initialize
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const testEmail = `test_${Date.now()}@example.com`;
  const testPassword = 'password123';
  let token = '';

  try {
    // 1. Test Register
    console.log(`[Test] Registering user: ${testEmail}...`);
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    
    if (regRes.status !== 201) {
      throw new Error(`Registration failed with status ${regRes.status}: ${await regRes.text()}`);
    }
    
    const regData = (await regRes.json()) as any;
    token = regData.token;
    console.log('✔ Registration successful. Token generated.');

    // 2. Test Login
    console.log('[Test] Logging in with credentials...');
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPassword })
    });
    
    if (!loginRes.ok) {
      throw new Error('Login failed');
    }
    console.log('✔ Login successful.');

    // 3. Test Fetch Categories
    console.log('[Test] Fetching default pre-populated categories...');
    const catRes = await fetch(`${BASE_URL}/api/transactions/categories`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const categories = (await catRes.json()) as any[];
    console.log(`✔ Fetched ${categories.length} categories.`);
    
    if (categories.length === 0) {
      throw new Error('Prepopulated categories are empty');
    }
    
    const foodCat = categories.find(c => c.name.includes('Food'));
    if (!foodCat) throw new Error('Could not find pre-populated Food category');

    // 4. Test Add Transaction
    console.log('[Test] Creating a transaction ($12.50 at Starbucks)...');
    const txRes = await fetch(`${BASE_URL}/api/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        amount: 12.50,
        category_id: foodCat.id,
        description: 'Starbucks coffee',
        date: new Date().toISOString().split('T')[0]
      })
    });
    
    if (!txRes.ok) {
      throw new Error(`Failed to create transaction: ${await txRes.text()}`);
    }
    
    const newTx = (await txRes.json()) as any;
    console.log(`✔ Transaction logged successfully. ID: ${newTx.id}`);

    // 5. Test Fetch Transactions
    console.log('[Test] Fetching transaction ledger...');
    const ledgerRes = await fetch(`${BASE_URL}/api/transactions`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const ledger = (await ledgerRes.json()) as any[];
    
    if (ledger.length !== 1 || ledger[0].id !== newTx.id) {
      throw new Error('Ledger does not contain logged transaction');
    }
    console.log('✔ Ledger retrieved and validated.');

    // 6. Test Budget fetch and update
    console.log('[Test] Fetching overall budget limit...');
    const budgetRes = await fetch(`${BASE_URL}/api/transactions/budget`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const budgetData = (await budgetRes.json()) as any;
    console.log(`✔ Monthly budget limit is: $${budgetData.monthly_limit}`);

    console.log('[Test] Updating overall budget limit to $3000...');
    const setBudgetRes = await fetch(`${BASE_URL}/api/transactions/budget`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ monthly_limit: 3000 })
    });
    
    if (!setBudgetRes.ok) {
      throw new Error('Failed to update budget limit');
    }
    console.log('✔ Budget limit updated successfully.');

    // 7. Cleanup test user from Database
    console.log('[Test] Cleaning up integration test records...');
    try {
      await dbRun('DELETE FROM users WHERE email = ?', [testEmail]);
      console.log('✔ Cleanup complete.');
      process.exit(0);
    } catch (err) {
      console.error('Error cleaning up user', err);
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Start test
runTest();
