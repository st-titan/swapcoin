'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { 
  Trophy, 
  Gift, 
  TrendingUp, 
  Clock, 
  CheckCircle2,
  Lock,
  Star,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';

interface LoyaltyDashboard {
  account: {
    total_points: string;
    available_points: string;
    current_tier: string;
    lifetime_swaps: number;
    lifetime_volume_usd: string;
  };
  tier_progress: {
    current_tier: string;
    next_tier: string | null;
    current_points: number;
    points_for_next_tier: number;
    points_needed: number;
    progress_percent: number;
  };
  recent_cashback: Array<{
    id: string;
    order_amount_usd: string;
    cashback_amount_usd: string;
    created_at: string;
  }>;
  available_rewards: Array<{
    id: string;
    name: string;
    description: string;
    points_cost: string;
    discount_percent: number;
  }>;
}

const tiers = [
  { name: 'NONE', color: 'gray', icon: '⚪', minPoints: 0, cashback: 0 },
  { name: 'MEMBER', color: 'blue', icon: '🔵', minPoints: 1, cashback: 0.05 },
  { name: 'SILVER', color: 'gray', icon: '⚪', minPoints: 1000, cashback: 0.10 },
  { name: 'GOLD', color: 'yellow', icon: '🟡', minPoints: 5000, cashback: 0.20 },
  { name: 'PLATINUM', color: 'cyan', icon: '🔷', minPoints: 20000, cashback: 0.30 },
  { name: 'DIAMOND', color: 'purple', icon: '💎', minPoints: 50000, cashback: 0.50 },
];

export default function LoyaltyPage() {
  const { address } = useAccount();
  const [data, setData] = useState<LoyaltyDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address) {
      fetchDashboard();
    }
  }, [address]);

  const fetchDashboard = async () => {
    try {
      const res = await fetch(`/api/v1/loyalty/dashboard?address=${address}`);
      const result = await res.json();
      if (result.success) {
        setData(result.data);
      }
    } catch (error) {
      toast.error('Failed to load loyalty data');
    } finally {
      setLoading(false);
    }
  };

  const redeemReward = async (rewardId: string) => {
    try {
      const res = await fetch('/api/v1/loyalty/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: address, reward_id: rewardId }),
      });
      const result = await res.json();
      if (result.success) {
        toast.success('Reward redeemed successfully!');
        fetchDashboard();
      }
    } catch (error) {
      toast.error('Failed to redeem reward');
    }
  };

  if (!address) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Connect Wallet</h1>
          <p className="text-gray-400">Connect your wallet to view your loyalty status</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400" />
      </div>
    );
  }

  const currentTier = tiers.find(t => t.name === data?.account.current_tier) || tiers[0];
  const nextTier = tiers.find(t => t.name === data?.tier_progress.next_tier);

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent">
              Loyalty Rewards
            </span>
          </h1>
          <p className="text-gray-400">Earn points on every swap and unlock exclusive rewards</p>
        </div>

        {/* Points Card */}
        <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 rounded-2xl p-8 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            <div className="text-center md:text-left">
              <div className="text-gray-400 mb-1">Available Points</div>
              <div className="text-5xl font-bold text-yellow-400">
                {Math.floor(parseFloat(data?.account.available_points || '0')).toLocaleString()}
              </div>
              <div className="text-sm text-gray-400 mt-1">
                = ${(parseFloat(data?.account.available_points || '0') / 100).toFixed(2)} USD
              </div>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 mb-4">
                <span className="text-4xl">{currentTier.icon}</span>
              </div>
              <div className="text-2xl font-bold">{currentTier.name}</div>
              <div className="text-sm text-gray-400">{currentTier.cashback}% Cashback</div>
            </div>
            <div className="text-center md:text-right">
              <div className="text-gray-400 mb-1">Lifetime Volume</div>
              <div className="text-3xl font-bold">
                ${parseFloat(data?.account.lifetime_volume_usd || '0').toLocaleString()}
              </div>
              <div className="text-sm text-gray-400 mt-1">
                {data?.account.lifetime_swaps} swaps completed
              </div>
            </div>
          </div>
        </div>

        {/* Tier Progress */}
        {nextTier && (
          <div className="bg-gray-800 rounded-2xl p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold">Progress to {nextTier.name}</h2>
                <p className="text-gray-400 text-sm">
                  {data?.tier_progress.points_needed.toLocaleString()} more points needed
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{data?.tier_progress.progress_percent}%</div>
                <div className="text-sm text-gray-400">Complete</div>
              </div>
            </div>
            <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 transition-all duration-500"
                style={{ width: `${data?.tier_progress.progress_percent}%` }}
              />
            </div>
            <div className="flex justify-between mt-2 text-sm text-gray-400">
              <span>{currentTier.name}</span>
              <span>{nextTier.name}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Rewards Shop */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Gift className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-semibold">Rewards Shop</h2>
            </div>
            <div className="space-y-4">
              {data?.available_rewards.map((reward) => (
                <div
                  key={reward.id}
                  className="bg-gray-900/50 rounded-xl p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold">{reward.name}</div>
                    <div className="text-sm text-gray-400">{reward.description}</div>
                    {reward.discount_percent > 0 && (
                      <div className="text-sm text-green-400 mt-1">
                        {reward.discount_percent * 100}% discount
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-yellow-400">
                      {parseFloat(reward.points_cost).toLocaleString()} pts
                    </div>
                    <button
                      onClick={() => redeemReward(reward.id)}
                      className="mt-2 bg-purple-600 hover:bg-purple-700 px-4 py-1.5 rounded-lg text-sm font-medium transition-all"
                    >
                      Redeem
                    </button>
                  </div>
                </div>
              ))}
              {(!data?.available_rewards || data.available_rewards.length === 0) && (
                <div className="text-center py-8 text-gray-400">
                  <Lock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Earn more points to unlock rewards</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Cashback */}
          <div className="bg-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="w-6 h-6 text-green-400" />
              <h2 className="text-xl font-semibold">Recent Cashback</h2>
            </div>
            <div className="space-y-3">
              {data?.recent_cashback.map((cb) => (
                <div
                  key={cb.id}
                  className="bg-gray-900/50 rounded-xl p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-green-400" />
                    </div>
                    <div>
                      <div className="font-medium">Swap Completed</div>
                      <div className="text-sm text-gray-400">
                        {new Date(cb.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-400">
                      +${parseFloat(cb.cashback_amount_usd).toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      ${parseFloat(cb.order_amount_usd).toFixed(0)} swap
                    </div>
                  </div>
                </div>
              ))}
              {(!data?.recent_cashback || data.recent_cashback.length === 0) && (
                <div className="text-center py-8 text-gray-400">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No cashback yet. Start swapping to earn!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tier Benefits */}
        <div className="mt-8 bg-gray-800 rounded-2xl p-6">
          <h2 className="text-xl font-semibold mb-6">Tier Benefits</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {tiers.slice(1).map((tier) => (
              <div
                key={tier.name}
                className={`p-4 rounded-xl border text-center ${
                  tier.name === currentTier.name
                    ? 'border-yellow-500 bg-yellow-500/10'
                    : 'border-gray-700 opacity-60'
                }`}
              >
                <div className="text-3xl mb-2">{tier.icon}</div>
                <div className="font-semibold">{tier.name}</div>
                <div className="text-sm text-gray-400 mt-1">
                  {tier.cashback}% Cashback
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {tier.minPoints.toLocaleString()} pts
                </div>
                {tier.name === currentTier.name && (
                  <div className="mt-2 inline-flex items-center gap-1 text-xs text-yellow-400">
                    <CheckCircle2 className="w-3 h-3" /> Current
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
