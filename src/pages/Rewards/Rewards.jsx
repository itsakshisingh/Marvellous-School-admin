import { Trophy, Medal, Award, Gift } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import './Rewards.css';

export default function Rewards() {
  return (
    <div className="rewards-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Rewards Management</h1>
          <p className="page-description">Configure and manage exam rewards</p>
        </div>
        <Button className="btn-primary">
          <Gift className="w-4 h-4" />
          Create Reward
        </Button>
      </div>

      <div className="rewards-grid">
        {[
          { rank: '1st', icon: Trophy, color: 'gold', amount: '₹5,000' },
          { rank: '2nd', icon: Medal, color: 'silver', amount: '₹3,000' },
          { rank: '3rd', icon: Award, color: 'bronze', amount: '₹2,000' },
        ].map((reward, idx) => (
          <Card key={idx} className={`reward-card reward-${reward.color}`}>
            <CardHeader>
              <div className={`reward-icon reward-icon-${reward.color}`}>
                <reward.icon className="w-8 h-8" />
              </div>
            </CardHeader>
            <CardContent className="text-center">
              <h3 className="reward-rank">{reward.rank} Place</h3>
              <p className="reward-amount">{reward.amount}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recent Winners</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="winners-list">
            {[1, 2, 3].map((item) => (
              <div key={item} className="winner-item">
                <div className="winner-info">
                  <div className="winner-avatar">👤</div>
                  <div>
                    <div className="winner-name">Student Name {item}</div>
                    <div className="winner-exam">Mathematics Exam</div>
                  </div>
                </div>
                <div className="winner-reward">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span>₹5,000</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
