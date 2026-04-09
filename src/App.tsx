/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Target, 
  History, 
  Wallet, 
  Plus,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
  Bell,
  PieChart as PieChartIcon,
  DollarSign,
  Tag,
  ShoppingBag
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Toaster, toast } from 'sonner';
import { MOCK_GOALS, MOCK_TRANSACTIONS } from './mockData';
import { format } from 'date-fns';
import { SavingsGoal, Transaction } from './types';
import { usePaystackPayment } from 'react-paystack';

const CURRENCY = 'GH₵';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('unisave_auth') === 'true';
  });
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('unisave_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isGoalDialogOpen, setIsGoalDialogOpen] = useState(false);
  const [isTxDialogOpen, setIsTxDialogOpen] = useState(false);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);

  // State with localStorage persistence
  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    const saved = localStorage.getItem('unisave_goals');
    return saved ? JSON.parse(saved) : MOCK_GOALS;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('unisave_transactions');
    return saved ? JSON.parse(saved) : MOCK_TRANSACTIONS;
  });

  // Form states
  const [newGoal, setNewGoal] = useState({
    title: '',
    targetAmount: '',
    category: 'other' as SavingsGoal['category'],
    deadline: ''
  });

  const [newTx, setNewTx] = useState({
    amount: '',
    type: 'deposit' as Transaction['type'],
    description: '',
    goalId: 'none'
  });

  const [topUpAmount, setTopUpAmount] = useState('');
  const [momoNumber, setMomoNumber] = useState('');
  const [momoProvider, setMomoProvider] = useState('mtn');

  useEffect(() => {
    localStorage.setItem('unisave_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('unisave_transactions', JSON.stringify(transactions));
  }, [transactions]);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const phone = formData.get('phone') as string;
    const name = `User ${phone.slice(-4)}`;
    
    setIsAuthenticated(true);
    setUser({ phone, name });
    localStorage.setItem('unisave_auth', 'true');
    localStorage.setItem('unisave_user', JSON.stringify({ phone, name }));
    toast.success(`Welcome back!`);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem('unisave_auth');
    localStorage.removeItem('unisave_user');
    toast.info("Logged out successfully");
  };

  const totalSavings = goals.reduce((acc, goal) => acc + goal.currentAmount, 0);
  const totalTarget = goals.reduce((acc, goal) => acc + goal.targetAmount, 0);
  const overallProgress = totalTarget > 0 ? (totalSavings / totalTarget) * 100 : 0;

  const handleAddGoal = () => {
    if (!newGoal.title || !newGoal.targetAmount) {
      toast.error("Please fill in all required fields");
      return;
    }

    const goal: SavingsGoal = {
      id: Math.random().toString(36).substr(2, 9),
      title: newGoal.title,
      targetAmount: parseFloat(newGoal.targetAmount),
      currentAmount: 0,
      category: newGoal.category,
      color: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][Math.floor(Math.random() * 5)],
      deadline: newGoal.deadline || undefined
    };

    setGoals([...goals, goal]);
    setNewGoal({ title: '', targetAmount: '', category: 'other', deadline: '' });
    setIsGoalDialogOpen(false);
    toast.success("Goal created successfully!");
  };

  const handleAddTransaction = () => {
    if (!newTx.amount || !newTx.description) {
      toast.error("Please fill in all required fields");
      return;
    }

    const amount = parseFloat(newTx.amount);
    const tx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      type: newTx.type,
      category: newTx.type === 'deposit' ? 'Income' : 'Expense',
      date: new Date().toISOString(),
      description: newTx.description
    };

    setTransactions([tx, ...transactions]);

    // If linked to a goal, update the goal amount
    if (newTx.goalId !== 'none') {
      setGoals(goals.map(g => {
        if (g.id === newTx.goalId) {
          const change = newTx.type === 'deposit' ? amount : -amount;
          return { ...g, currentAmount: Math.max(0, g.currentAmount + change) };
        }
        return g;
      }));
    }

    setNewTx({ amount: '', type: 'deposit', description: '', goalId: 'none' });
    setIsTxDialogOpen(false);
    toast.success("Transaction recorded!");
  };

  const config = {
    reference: (new Date()).getTime().toString(),
    email: user?.email || `${user?.phone || 'customer'}@unisave.com`,
    amount: parseFloat(topUpAmount) * 100, // Paystack works in kobo/pesewas
    publicKey: (import.meta as any).env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_placeholder',
    currency: 'GHS',
  };

  const initializePayment = usePaystackPayment(config);

  const handlePaystackSuccess = (reference: any) => {
    const amount = parseFloat(topUpAmount);
    const tx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      amount,
      type: 'deposit',
      category: 'Top-up',
      date: new Date().toISOString(),
      description: `Paystack Top-up (Ref: ${reference.reference})`
    };
    setTransactions([tx, ...transactions]);
    setIsTopUpOpen(false);
    setTopUpAmount('');
    toast.success(`GH₵ ${amount} added successfully via Paystack!`);
  };

  const handleMomoTopUp = () => {
    if (!topUpAmount || !momoNumber) {
      toast.error("Please enter amount and phone number");
      return;
    }
    const amount = parseFloat(topUpAmount);
    toast.loading("Processing Momo request...");
    
    // Simulate Momo delay
    setTimeout(() => {
      const tx: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        amount,
        type: 'deposit',
        category: 'Top-up',
        date: new Date().toISOString(),
        description: `Momo Top-up (${momoProvider.toUpperCase()}: ${momoNumber})`
      };
      setTransactions([tx, ...transactions]);
      setIsTopUpOpen(false);
      setTopUpAmount('');
      setMomoNumber('');
      toast.dismiss();
      toast.success(`GH₵ ${amount} added successfully via ${momoProvider.toUpperCase()}!`);
    }, 2000);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Toaster position="top-center" />
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center mb-4">
              <Wallet className="text-white w-7 h-7" />
            </div>
            <CardTitle className="text-2xl">UniSave Login</CardTitle>
            <CardDescription>Manage your university savings with ease.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" name="phone" type="tel" placeholder="024XXXXXXX" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" placeholder="••••••••" required />
              </div>
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700">
                Sign In
              </Button>
            </form>
            <div className="mt-6 text-center text-sm text-slate-500">
              <p>Don't have an account? <span className="text-indigo-600 font-semibold cursor-pointer">Sign up</span></p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const chartData = [
    { name: 'Jan', savings: 400 },
    { name: 'Feb', savings: 600 },
    { name: 'Mar', savings: 850 },
    { name: 'Apr', savings: 1200 },
  ];

  const categoryData = goals.reduce((acc: any[], goal) => {
    const existing = acc.find(a => a.name === goal.category);
    if (existing) {
      existing.value += goal.currentAmount;
    } else {
      acc.push({ 
        name: goal.category.charAt(0).toUpperCase() + goal.category.slice(1), 
        value: goal.currentAmount, 
        color: goal.color 
      });
    }
    return acc;
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Toaster position="top-center" />
      
      {/* Sidebar / Navigation */}
      <div className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 p-6 hidden md:flex flex-col">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Wallet className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">UniSave</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <NavItem 
            icon={<Target size={20} />} 
            label="Savings Goals" 
            active={activeTab === 'goals'} 
            onClick={() => setActiveTab('goals')} 
          />
          <NavItem 
            icon={<History size={20} />} 
            label="Transactions" 
            active={activeTab === 'transactions'} 
            onClick={() => setActiveTab('transactions')} 
          />
          <NavItem 
            icon={<TrendingUp size={20} />} 
            label="Analytics" 
            active={activeTab === 'analytics'} 
            onClick={() => setActiveTab('analytics')} 
          />
          <NavItem 
            icon={<DollarSign size={20} />} 
            label="Budget" 
            active={activeTab === 'budget'} 
            onClick={() => setActiveTab('budget')} 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-100">
          <NavItem icon={<Settings size={20} />} label="Settings" onClick={() => {}} />
          <NavItem icon={<ArrowDownLeft size={20} />} label="Logout" onClick={handleLogout} />
          <div className="mt-4 p-4 bg-indigo-50 rounded-xl">
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-1">Student Tip</p>
            <p className="text-sm text-indigo-900 leading-snug">
              Save $5/week by making coffee at home instead of buying it!
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="md:ml-64 p-4 md:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold">Welcome back, {user?.name}!</h2>
            <p className="text-slate-500">Here's what's happening with your savings today.</p>
          </div>
          <div className="flex items-center gap-4">
            <Dialog open={isTopUpOpen} onOpenChange={setIsTopUpOpen}>
              <DialogTrigger render={<Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" />}>
                <Plus size={18} /> Top Up
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Top Up Wallet</DialogTitle>
                  <DialogDescription>Add funds to your UniSave account using Momo or Paystack.</DialogDescription>
                </DialogHeader>
                <Tabs defaultValue="momo" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="momo">Momo</TabsTrigger>
                    <TabsTrigger value="paystack">Paystack</TabsTrigger>
                  </TabsList>
                  <TabsContent value="momo" className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Amount ({CURRENCY})</Label>
                      <Input 
                        type="number" 
                        placeholder="0.00" 
                        value={topUpAmount}
                        onChange={(e) => setTopUpAmount(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Momo Number</Label>
                      <Input 
                        type="tel" 
                        placeholder="024XXXXXXX" 
                        value={momoNumber}
                        onChange={(e) => setMomoNumber(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Provider</Label>
                      <Select value={momoProvider} onValueChange={setMomoProvider}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                          <SelectItem value="vodafone">Vodafone Cash</SelectItem>
                          <SelectItem value="airteltigo">AirtelTigo Money</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button className="w-full bg-emerald-600" onClick={handleMomoTopUp}>
                      Pay with Momo
                    </Button>
                  </TabsContent>
                  <TabsContent value="paystack" className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Amount ({CURRENCY})</Label>
                      <Input 
                        type="number" 
                        placeholder="0.00" 
                        value={topUpAmount}
                        onChange={(e) => setTopUpAmount(e.target.value)}
                      />
                    </div>
                    <p className="text-xs text-slate-500">Pay securely with your Credit/Debit card via Paystack.</p>
                    <Button 
                      className="w-full bg-indigo-600" 
                      onClick={() => {
                        if (!topUpAmount) {
                          toast.error("Please enter an amount");
                          return;
                        }
                        initializePayment({
                          onSuccess: handlePaystackSuccess,
                          onClose: () => toast.info("Payment cancelled")
                        });
                      }}
                    >
                      Pay with Paystack
                    </Button>
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
            <Button variant="outline" size="icon" className="rounded-full">
              <Bell size={20} />
            </Button>
            <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
              <AvatarImage src="https://picsum.photos/seed/student/100/100" />
              <AvatarFallback>ST</AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Content Area */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-indigo-600 text-white border-none shadow-indigo-200 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="text-indigo-100 text-sm font-medium uppercase tracking-wider">Total Savings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{CURRENCY} {totalSavings.toLocaleString()}</div>
                  <div className="flex items-center mt-2 text-indigo-100 text-sm">
                    <ArrowUpRight size={16} className="mr-1" />
                    <span>+12% from last month</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-500 text-sm font-medium uppercase tracking-wider">Overall Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{overallProgress.toFixed(1)}%</div>
                  <Progress value={overallProgress} className="h-2 mt-4" />
                  <p className="text-xs text-slate-400 mt-2">{CURRENCY} {totalSavings.toLocaleString()} of {CURRENCY} {totalTarget.toLocaleString()} goal</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-500 text-sm font-medium uppercase tracking-wider">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{transactions.length}</div>
                  <p className="text-sm text-slate-500 mt-2">Total transactions recorded</p>
                  <div className="flex items-center mt-2 text-emerald-600 text-sm">
                    <ArrowDownLeft size={16} className="mr-1" />
                    <span>Active tracking enabled</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Goals Preview */}
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Active Goals</CardTitle>
                    <CardDescription>You have {goals.length} active savings goals.</CardDescription>
                  </div>
                  <Button size="sm" onClick={() => setActiveTab('goals')}>View All</Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {goals.slice(0, 3).map(goal => (
                      <div key={goal.id} className="space-y-2">
                        <div className="flex justify-between items-end">
                          <div>
                            <h4 className="font-semibold">{goal.title}</h4>
                            <p className="text-xs text-slate-500 capitalize">{goal.category}</p>
                          </div>
                          <div className="text-right">
                            <span className="font-bold">{CURRENCY} {goal.currentAmount}</span>
                            <span className="text-slate-400 text-sm"> / {CURRENCY} {goal.targetAmount}</span>
                          </div>
                        </div>
                        <Progress 
                          value={(goal.currentAmount / goal.targetAmount) * 100} 
                          className="h-2" 
                          style={{ '--progress-foreground': goal.color } as any}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Student Discounts */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="text-indigo-600" size={20} />
                    Student Discounts
                  </CardTitle>
                  <CardDescription>Save more with these exclusive offers.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <DiscountItem 
                      title="Spotify Student" 
                      desc="50% off Premium + Hulu" 
                      icon={<ShoppingBag size={16} />}
                    />
                    <DiscountItem 
                      title="Amazon Prime Student" 
                      desc="6 months free trial" 
                      icon={<ShoppingBag size={16} />}
                    />
                    <DiscountItem 
                      title="Local Coffee Shop" 
                      desc="15% off with Student ID" 
                      icon={<ShoppingBag size={16} />}
                    />
                  </div>
                  <Button variant="ghost" className="w-full mt-4 text-indigo-600 text-xs">View All Discounts</Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Savings Goals</h3>
              <Dialog open={isGoalDialogOpen} onOpenChange={setIsGoalDialogOpen}>
                <DialogTrigger render={<Button className="gap-2" />}>
                  <Plus size={18} /> Add New Goal
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create a New Savings Goal</DialogTitle>
                    <DialogDescription>Set a target and start saving for what matters to you.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="title">Goal Title</Label>
                      <Input 
                        id="title" 
                        placeholder="e.g. New Laptop, Spring Break" 
                        value={newGoal.title}
                        onChange={(e) => setNewGoal({...newGoal, title: e.target.value})}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="target">Target Amount ({CURRENCY})</Label>
                        <Input 
                          id="target" 
                          type="number" 
                          placeholder="0.00" 
                          value={newGoal.targetAmount}
                          onChange={(e) => setNewGoal({...newGoal, targetAmount: e.target.value})}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="category">Category</Label>
                        <Select 
                          value={newGoal.category} 
                          onValueChange={(v: any) => setNewGoal({...newGoal, category: v})}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="education">Education</SelectItem>
                            <SelectItem value="travel">Travel</SelectItem>
                            <SelectItem value="emergency">Emergency</SelectItem>
                            <SelectItem value="electronics">Electronics</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="deadline">Target Date (Optional)</Label>
                      <Input 
                        id="deadline" 
                        type="date" 
                        value={newGoal.deadline}
                        onChange={(e) => setNewGoal({...newGoal, deadline: e.target.value})}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsGoalDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleAddGoal}>Create Goal</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {goals.map(goal => (
                <Card key={goal.id} className="overflow-hidden border-t-4" style={{ borderTopColor: goal.color }}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <Badge variant="secondary" className="mb-2 uppercase text-[10px] tracking-widest">{goal.category}</Badge>
                      {goal.deadline && (
                        <span className="text-xs text-slate-400">Due {format(new Date(goal.deadline), 'MMM yyyy')}</span>
                      )}
                    </div>
                    <CardTitle>{goal.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-end">
                      <div className="text-2xl font-bold">{CURRENCY} {goal.currentAmount}</div>
                      <div className="text-sm text-slate-500">of {CURRENCY} {goal.targetAmount}</div>
                    </div>
                    <Progress value={(goal.currentAmount / goal.targetAmount) * 100} className="h-2" />
                    <div className="flex gap-2">
                      <Button className="flex-1" variant="outline" size="sm" onClick={() => {
                        setActiveTab('transactions');
                        setIsTxDialogOpen(true);
                        setNewTx({...newTx, goalId: goal.id, type: 'deposit'});
                      }}>Add Funds</Button>
                      <Button className="flex-1" variant="ghost" size="sm" onClick={() => {
                        setGoals(goals.filter(g => g.id !== goal.id));
                        toast.info("Goal removed");
                      }}>Delete</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Transaction History</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => {
                  localStorage.removeItem('unisave_goals');
                  localStorage.removeItem('unisave_transactions');
                  window.location.reload();
                }}>Reset Data</Button>
                <Dialog open={isTxDialogOpen} onOpenChange={setIsTxDialogOpen}>
                  <DialogTrigger render={<Button size="sm" className="gap-2" />}>
                    <Plus size={16} /> Add Transaction
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Transaction</DialogTitle>
                      <DialogDescription>Record a deposit or withdrawal from your savings.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="tx-amount">Amount ({CURRENCY})</Label>
                          <Input 
                            id="tx-amount" 
                            type="number" 
                            placeholder="0.00" 
                            value={newTx.amount}
                            onChange={(e) => setNewTx({...newTx, amount: e.target.value})}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="tx-type">Type</Label>
                          <Select 
                            value={newTx.type} 
                            onValueChange={(v: any) => setNewTx({...newTx, type: v})}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="deposit">Deposit</SelectItem>
                              <SelectItem value="withdrawal">Withdrawal</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="tx-desc">Description</Label>
                        <Input 
                          id="tx-desc" 
                          placeholder="e.g. Part-time job, Grocery run" 
                          value={newTx.description}
                          onChange={(e) => setNewTx({...newTx, description: e.target.value})}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="tx-goal">Link to Goal (Optional)</Label>
                        <Select 
                          value={newTx.goalId} 
                          onValueChange={(v) => setNewTx({...newTx, goalId: v})}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select goal" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No Goal Linked</SelectItem>
                            {goals.map(goal => (
                              <SelectItem key={goal.id} value={goal.id}>{goal.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsTxDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleAddTransaction}>Save Transaction</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider font-semibold">
                      <tr>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Description</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map(tx => (
                        <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 text-slate-500">{format(new Date(tx.date), 'MMM d, yyyy')}</td>
                          <td className="px-6 py-4 font-medium">{tx.description}</td>
                          <td className="px-6 py-4">
                            <Badge variant="outline" className="font-normal">{tx.category}</Badge>
                          </td>
                          <td className={`px-6 py-4 text-right font-bold ${tx.type === 'deposit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {tx.type === 'deposit' ? '+' : '-'}{CURRENCY} {tx.amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <h3 className="text-xl font-bold">Savings Analytics</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Savings Growth</CardTitle>
                  <CardDescription>Your total savings over the last 4 months.</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        cursor={{ fill: '#f8fafc' }}
                      />
                      <Bar dataKey="savings" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Category Distribution</CardTitle>
                  <CardDescription>Where your savings are allocated.</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2 ml-4">
                    {categoryData.map(cat => (
                      <div key={cat.name} className="flex items-center gap-2 text-sm">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span className="text-slate-600">{cat.name}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
        {activeTab === 'budget' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Weekly Budget</h3>
              <Button size="sm" variant="outline">Edit Budget</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <BudgetCard category="Food & Drink" spent={120} limit={150} />
              <BudgetCard category="Transport" spent={45} limit={60} />
              <BudgetCard category="Entertainment" spent={80} limit={50} />
              <BudgetCard category="Books & Study" spent={30} limit={100} />
            </div>
          </div>
        )}
      </main>

      {/* Mobile Navigation */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 p-2 flex justify-around md:hidden z-50">
        <MobileNavItem icon={<LayoutDashboard size={20} />} active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
        <MobileNavItem icon={<Target size={20} />} active={activeTab === 'goals'} onClick={() => setActiveTab('goals')} />
        <MobileNavItem icon={<History size={20} />} active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} />
        <MobileNavItem icon={<TrendingUp size={20} />} active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
      </div>
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active 
          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' 
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

function MobileNavItem({ icon, active = false, onClick }: { icon: React.ReactNode, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`p-3 rounded-xl transition-all ${
        active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500'
      }`}
    >
      {icon}
    </button>
  );
}

function DiscountItem({ title, desc, icon }: { title: string, desc: string, icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </div>
  );
}

function BudgetCard({ category, spent, limit }: { category: string, spent: number, limit: number }) {
  const percent = (spent / limit) * 100;
  const isOver = spent > limit;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h4 className="font-semibold">{category}</h4>
          <Badge variant={isOver ? "destructive" : "secondary"}>
            {isOver ? "Over Budget" : "On Track"}
          </Badge>
        </div>
        <div className="flex justify-between items-end mb-2">
          <div className="text-2xl font-bold">{CURRENCY} {spent}</div>
          <div className="text-sm text-slate-500">of {CURRENCY} {limit}</div>
        </div>
        <Progress value={Math.min(percent, 100)} className={`h-2 ${isOver ? "bg-rose-100" : ""}`} />
      </CardContent>
    </Card>
  );
}
