import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Filter, Download, TrendingUp, TrendingDown, Plus, Minus, Gift } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CubesDisplay from './CubesDisplay';
import { useAuth } from '@/context/AuthContext';

interface Transaction {
  _id: string;
  type: 'purchase' | 'spend' | 'earn' | 'refund' | 'bonus' | 'admin_grant';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  relatedItem?: {
    type: string;
    itemId: string;
    itemName: string;
  };
  metadata?: {
    paymentMethod?: string;
    packageName?: string;
    courseTitle?: string;
  };
  createdAt: string;
}

interface TransactionSummary {
  totalPurchased: number;
  totalSpent: number;
  totalEarned: number;
  netBalance: number;
  transactionCounts: Record<string, number>;
}

interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalTransactions: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// CubeIcon definition (copied from Header.tsx)
const CubeIcon = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <g filter="url(#glow)">
      <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#80FF00" strokeWidth="2" fill="#101c11"/>
      <path d="M12 22V12" stroke="#80FF00" strokeWidth="2"/>
      <path d="M21 7L12 12L3 7" stroke="#80FF00" strokeWidth="2"/>
    </g>
    <defs>
      <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#80FF00"/>
      </filter>
    </defs>
  </svg>
);

const CubeTransactionHistory: React.FC = () => {
  const { user, fetchWithAuth } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedType, setSelectedType] = useState<string>('');

  const fetchTransactions = async (page = 1, type = '') => {
    if (!user?._id) return;
    
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20'
      });
      if (type) params.append('type', type);

      const [transactionsRes, summaryRes] = await Promise.all([
        fetchWithAuth(`/api/cubes/transactions?${params}`),
        fetchWithAuth(`/api/cubes/transactions/summary`)
      ]);

      const transactionsData = await transactionsRes.json();
      setTransactions(transactionsData.transactions || []);
      setPagination(transactionsData.pagination);
      
      const summaryData = await summaryRes.json();
      setSummary(summaryData);
    } catch (err: any) {
      console.error('Error fetching transactions:', err);
      setError('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(currentPage, selectedType);
    // eslint-disable-next-line
  }, [currentPage, selectedType, user?._id]);

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'purchase':
        return <Plus className="w-4 h-4 text-green-400" />;
      case 'spend':
        return <Minus className="w-4 h-4 text-red-400" />;
      case 'earn':
        return <TrendingUp className="w-4 h-4 text-blue-400" />;
      case 'bonus':
        return <Gift className="w-4 h-4 text-yellow-400" />;
      case 'admin_grant':
        return <Gift className="w-4 h-4 text-pink-400" />;
      default:
        return <TrendingDown className="w-4 h-4 text-gray-400" />;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'purchase':
        return 'text-green-400';
      case 'spend':
        return 'text-red-400';
      case 'earn':
        return 'text-blue-400';
      case 'bonus':
        return 'text-yellow-400';
      default:
        return 'text-gray-400';
    }
  };

  const getTransactionBadgeColor = (type: string) => {
    switch (type) {
      case 'purchase':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'spend':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'earn':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'bonus':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'admin_grant':
        return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && !transactions.length) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="text-cyan-400 font-mono">Loading transaction history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-8">
        <div className="text-red-400 font-mono mb-4">{error}</div>
        <Button onClick={() => fetchTransactions(1, selectedType)}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-end mb-4">
        <div className="font-mono text-cyber-green text-lg flex items-center gap-2">
          Available Cubes:
          <CubesDisplay />
        </div>
        <div className="text-xs text-gray-400 mt-1">This is your current balance for unlocking content, labs, and features.</div>
      </div>
      {/* Summary Cards */}
      {summary && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          <Card className="bg-[#2C2C2C] border-green-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-green-400" />
                <div>
                  <div className="text-sm text-gray-400 font-mono">Total Purchased</div>
                  <div className="text-xl font-bold text-green-400 flex items-center gap-1"><CubeIcon size={18} /> {summary.totalPurchased}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#2C2C2C] border-red-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Minus className="w-5 h-5 text-red-400" />
                <div>
                  <div className="text-sm text-gray-400 font-mono">Total Spent</div>
                  <div className="text-xl font-bold text-red-400 flex items-center gap-1"><CubeIcon size={18} /> {summary.totalSpent}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#2C2C2C] border-blue-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <div>
                  <div className="text-sm text-gray-400 font-mono">Total Earned</div>
                  <div className="text-xl font-bold text-blue-400 flex items-center gap-1"><CubeIcon size={18} /> {summary.totalEarned}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#2C2C2C] border-cyan-500/30">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-cyan-400" />
                <div>
                  <div className="text-sm text-gray-400 font-mono">Net Balance</div>
                  <div className="text-xl font-bold text-cyan-400 flex items-center gap-1"><CubeIcon size={18} /> {summary.netBalance}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Filters */}
      <Card className="bg-[#2C2C2C] border-primary/20">
        <CardHeader>
          <CardTitle className="text-primary flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filter Transactions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedType === '' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType('')}
              className="font-mono"
            >
              All
            </Button>
            <Button
              variant={selectedType === 'purchase' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType('purchase')}
              className="font-mono"
            >
              Purchases
            </Button>
            <Button
              variant={selectedType === 'spend' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType('spend')}
              className="font-mono"
            >
              Spending
            </Button>
            <Button
              variant={selectedType === 'earn' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType('earn')}
              className="font-mono"
            >
              Earnings
            </Button>
            <Button
              variant={selectedType === 'bonus' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType('bonus')}
              className="font-mono"
            >
              Bonuses
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Transaction List */}
      <Card className="bg-[#2C2C2C] border-primary/20">
        <CardHeader>
          <CardTitle className="text-primary">Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8 text-gray-400 font-mono">
              No transactions found
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => (
                <motion.div
                  key={transaction._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-4 bg-[#1A1A1A] rounded-lg border border-primary/10 hover:border-primary/30 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {getTransactionIcon(transaction.type)}
                      <Badge className={getTransactionBadgeColor(transaction.type)}>
                        {transaction.type.toUpperCase()}
                      </Badge>
                    </div>
                    <div>
                      <div className="font-mono text-white">{transaction.description}</div>
                      {transaction.relatedItem && (
                        <div className="text-sm text-gray-400">
                          {transaction.relatedItem.itemName}
                        </div>
                      )}
                      {transaction.metadata?.paymentMethod && (
                        <div className="text-xs text-gray-500">
                          via {transaction.metadata.paymentMethod}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-mono font-bold text-lg flex items-center gap-1 ${getTransactionColor(transaction.type)}`}>
                      {transaction.amount > 0 ? '+' : ''}<CubeIcon size={16} /> {transaction.amount}
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatDate(transaction.createdAt)}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      Balance: <CubeIcon size={14} /> {transaction.balanceAfter}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-primary/20">
              <div className="text-sm text-gray-400 font-mono">
                Page {pagination.currentPage} of {pagination.totalPages} 
                ({pagination.totalTransactions} total transactions)
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrev}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  className="font-mono"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNext}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  className="font-mono"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CubeTransactionHistory; 