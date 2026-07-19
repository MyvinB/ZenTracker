import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';

export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  monthly_budget: number | null;
}

export interface Transaction {
  id: number;
  category_id: number;
  amount: number;
  description: string;
  date: string;
  category_name: string;
  category_color: string;
  category_icon: string;
}

interface Budget {
  monthly_limit: number;
}

interface ScanResult {
  amount: number;
  merchant: string;
  date: string;
  category_name: string;
  category_id: number | null;
}

interface FinanceContextType {
  transactions: Transaction[];
  categories: Category[];
  monthlyLimit: number;
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  fetchData: () => Promise<void>;
  addTransaction: (amount: number, categoryId: number, description: string, date: string) => Promise<boolean>;
  deleteTransaction: (id: number) => Promise<boolean>;
  updateBudget: (limit: number) => Promise<boolean>;
  addCategory: (name: string, color: string, icon: string, monthlyBudget?: number) => Promise<boolean>;
  updateCategory: (id: number, name: string, color: string, icon: string, monthlyBudget?: number | null) => Promise<boolean>;
  deleteCategory: (id: number) => Promise<boolean>;
  scanReceipt: (imageUri: string) => Promise<ScanResult | null>;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, apiUrl } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      fetchData();
    } else {
      setTransactions([]);
      setCategories([]);
      setMonthlyLimit(0);
    }
  }, [token, apiUrl]);

  const fetchData = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch transactions
      const txRes = await fetch(`${apiUrl}/api/transactions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const txData = await txRes.json();
      
      // 2. Fetch categories
      const catRes = await fetch(`${apiUrl}/api/transactions/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const catData = await catRes.json();

      // 3. Fetch overall budget
      const budgetRes = await fetch(`${apiUrl}/api/transactions/budget`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const budgetData = await budgetRes.json();

      if (txRes.ok && catRes.ok && budgetRes.ok) {
        setTransactions(txData);
        setCategories(catData);
        setMonthlyLimit(budgetData.monthly_limit);
      } else {
        setError('Failed to fetch data from server');
      }
    } catch (e) {
      console.error('Error fetching finance data:', e);
      setError('Network connection error. Displaying local cache.');
    } finally {
      setIsLoading(false);
    }
  };

  const addTransaction = async (amount: number, categoryId: number, description: string, date: string): Promise<boolean> => {
    if (!token) return false;
    setIsSyncing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount, category_id: categoryId, description, date })
      });
      const newTx = await res.json();
      if (res.ok) {
        setTransactions(prev => [newTx, ...prev]);
        return true;
      }
    } catch (e) {
      console.error('Error adding transaction:', e);
    } finally {
      setIsSyncing(false);
    }
    return false;
  };

  const deleteTransaction = async (id: number): Promise<boolean> => {
    if (!token) return false;
    setIsSyncing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transactions/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTransactions(prev => prev.filter(t => t.id !== id));
        return true;
      }
    } catch (e) {
      console.error('Error deleting transaction:', e);
    } finally {
      setIsSyncing(false);
    }
    return false;
  };

  const updateBudget = async (limit: number): Promise<boolean> => {
    if (!token) return false;
    setIsSyncing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transactions/budget`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ monthly_limit: limit })
      });
      if (res.ok) {
        setMonthlyLimit(limit);
        return true;
      }
    } catch (e) {
      console.error('Error updating budget:', e);
    } finally {
      setIsSyncing(false);
    }
    return false;
  };

  const addCategory = async (name: string, color: string, icon: string, monthlyBudget?: number): Promise<boolean> => {
    if (!token) return false;
    setIsSyncing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transactions/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, color, icon, monthly_budget: monthlyBudget })
      });
      const newCat = await res.json();
      if (res.ok) {
        setCategories(prev => [...prev, newCat]);
        return true;
      }
    } catch (e) {
      console.error('Error creating category:', e);
    } finally {
      setIsSyncing(false);
    }
    return false;
  };

  const updateCategory = async (id: number, name: string, color: string, icon: string, monthlyBudget?: number | null): Promise<boolean> => {
    if (!token) return false;
    setIsSyncing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transactions/categories/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name, color, icon, monthly_budget: monthlyBudget })
      });
      const updatedCat = await res.json();
      if (res.ok) {
        setCategories(prev => prev.map(c => c.id === id ? updatedCat : c));
        // Refresh transactions to reflect category name/color changes if any
        fetchData();
        return true;
      }
    } catch (e) {
      console.error('Error updating category:', e);
    } finally {
      setIsSyncing(false);
    }
    return false;
  };

  const deleteCategory = async (id: number): Promise<boolean> => {
    if (!token) return false;
    setIsSyncing(true);
    try {
      const res = await fetch(`${apiUrl}/api/transactions/categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setCategories(prev => prev.filter(c => c.id !== id));
        // Clean up or refresh transactions as they will be cascade deleted
        fetchData();
        return true;
      }
    } catch (e) {
      console.error('Error deleting category:', e);
    } finally {
      setIsSyncing(false);
    }
    return false;
  };

  const scanReceipt = async (imageUri: string): Promise<ScanResult | null> => {
    if (!token) return null;
    setIsLoading(true);
    try {
      const formData = new FormData();
      
      // Determine file extension and name
      const uriParts = imageUri.split('/');
      const fileName = uriParts[uriParts.length - 1];
      const ext = fileName.split('.').pop()?.toLowerCase();
      const type = ext === 'png' ? 'image/png' : 'image/jpeg';

      if (Platform.OS === 'web') {
        const response = await fetch(imageUri);
        const blob = await response.blob();
        formData.append('receipt', blob, fileName);
      } else {
        formData.append('receipt', {
          uri: imageUri,
          name: fileName,
          type
        } as any);
      }

      const res = await fetch(`${apiUrl}/api/receipts/scan`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        return {
          amount: data.amount,
          merchant: data.merchant,
          date: data.date,
          category_name: data.category_name,
          category_id: data.category_id
        };
      }
    } catch (e) {
      console.error('Error scanning receipt:', e);
    } finally {
      setIsLoading(false);
    }
    return null;
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        categories,
        monthlyLimit,
        isLoading,
        isSyncing,
        error,
        fetchData,
        addTransaction,
        deleteTransaction,
        updateBudget,
        addCategory,
        updateCategory,
        deleteCategory,
        scanReceipt
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
