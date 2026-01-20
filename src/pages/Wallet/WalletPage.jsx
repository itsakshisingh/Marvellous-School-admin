import { Wallet, TrendingUp, TrendingDown, DollarSign, Plus, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import './WalletPage.css';

export default function WalletPage() {
  return (
    <div className="wallet-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Wallet Management</h1>
          <p className="page-description">Manage user wallets and transactions</p>
        </div>
        <div className="header-actions">
          <Button variant="outline">
            <Plus className="w-4 h-4" />
            Credit
          </Button>
          <Button className="btn-primary">
            <Minus className="w-4 h-4" />
            Debit
          </Button>
        </div>
      </div>

      <div className="wallet-stats-grid">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <Wallet className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹45,231.89</div>
            <p className="text-xs text-muted-foreground">+20.1% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Credits</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹52,000</div>
            <p className="text-xs text-muted-foreground">+12% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Debits</CardTitle>
            <TrendingDown className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹6,768.11</div>
            <p className="text-xs text-muted-foreground">+5% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Withdrawals</CardTitle>
            <DollarSign className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹2,500</div>
            <p className="text-xs text-muted-foreground">5 requests pending</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { type: 'credit', amount: '₹500', desc: 'Reward for 1st rank', status: 'completed' },
                  { type: 'debit', amount: '₹200', desc: 'Exam fee', status: 'completed' },
                  { type: 'withdrawal', amount: '₹1000', desc: 'Withdrawal request', status: 'pending' },
                  { type: 'credit', amount: '₹300', desc: 'Referral bonus', status: 'completed' },
                ].map((transaction, idx) => (
                  <tr key={idx}>
                    <td>
                      <div className="user-info">
                        <div className="user-avatar">JD</div>
                        <span>John Doe</span>
                      </div>
                    </td>
                    <td>
                      <Badge className={transaction.type === 'credit' ? 'bg-green-100 text-green-700' : transaction.type === 'debit' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}>
                        {transaction.type}
                      </Badge>
                    </td>
                    <td className="font-semibold">{transaction.amount}</td>
                    <td>{transaction.desc}</td>
                    <td>Jan 20, 2026</td>
                    <td>
                      <Badge className={transaction.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                        {transaction.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
