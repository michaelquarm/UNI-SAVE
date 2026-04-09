import { SavingsGoal, Transaction } from './types';

export const MOCK_GOALS: SavingsGoal[] = [
  {
    id: '1',
    title: 'New MacBook Pro',
    targetAmount: 2000,
    currentAmount: 850,
    category: 'electronics',
    color: '#3b82f6',
    deadline: '2026-09-01',
  },
  {
    id: '2',
    title: 'Summer Trip to Japan',
    targetAmount: 3000,
    currentAmount: 1200,
    category: 'travel',
    color: '#10b981',
    deadline: '2026-07-15',
  },
  {
    id: '3',
    title: 'Emergency Fund',
    targetAmount: 1000,
    currentAmount: 450,
    category: 'emergency',
    color: '#f59e0b',
  },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    amount: 200,
    type: 'deposit',
    category: 'Part-time Job',
    date: '2026-04-05T10:00:00Z',
    description: 'Weekly paycheck',
  },
  {
    id: '2',
    amount: 50,
    type: 'withdrawal',
    category: 'Groceries',
    date: '2026-04-06T15:30:00Z',
    description: 'Weekly food shop',
  },
  {
    id: '3',
    amount: 100,
    type: 'deposit',
    category: 'Gift',
    date: '2026-04-07T09:00:00Z',
    description: 'Birthday money from grandma',
  },
  {
    id: '4',
    amount: 30,
    type: 'withdrawal',
    category: 'Entertainment',
    date: '2026-04-08T20:00:00Z',
    description: 'Movie night',
  },
];
