'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { 
  Share2, 
  Copy, 
  Users, 
  DollarSign, 
  TrendingUp,
  Award,
  Wallet
} from 'lucide-react';
import toast from 'react-hot-toast';

interface AffiliateStats {
  code: string;
  referral_link: string;
  stats: {
    total_referrals: number;
    total_commission_usd: string;
    pending_commission_usd: string;
    current_tier: string;
    commission_rate: number;
    next_tier: string | null;
    referrals_to_next_tier: number;
    progress_percent: number;
  };
}

export default function AffiliatePage() {
  const { address } = useAccount();
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address) {
      fetchAffiliateStats();
    }
  }, [address]);

  const fetchAffiliateStats = async () => {
    try {
      const res = await fetch(`/api/v1/affiliate/dashboard?address=${address}`);
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      toast.error('Failed to load affiliate stats');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    if (stats?.referral_link) {
      navigator.clipboard.writeText(stats.referral_link);
      toast.success('Referral link copied!');
    }
  };

  if (!address) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Connect Wallet</h1>
          <p className="text-gray-400">Please connect your wallet to access affiliate program</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-center">Refer & Earn</h1>
        
        {/* Referral Link */}
        <div className="bg-gray-800 rounded-xl p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Your Referral Link</h2>
          <div className="flex gap-3">
            <div className="flex-1 bg-gray-900 rounded-lg px-4 py-3 font-mono text-sm truncate">
              {stats?.referral_link || 'Loading...'}
            </div>
            <button onClick={copyLink} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg flex items-center gap-2">
              <Copy className="w-4 h-4" /> Copy
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-gray-800 rounded-xl p-6">
            <Users className="w-6 h-6 text-blue-400 mb-2" />
            <div className="text-gray-400 text-sm">Referrals</div>
            <div className="text-2xl font-bold">{stats?.stats.total_referrals || 0}</div>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <DollarSign className="w-6 h-6 text-green-400 mb-2" />
            <div className="text-gray-400 text-sm">Total Earned</div>
            <div className="text-2xl font-bold text-green-400">
              ${parseFloat(stats?.stats.total_commission_usd || '0').toFixed(2)}
            </div>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <TrendingUp className="w-6 h-6 text-yellow-400 mb-2" />
            <div className="text-gray-400 text-sm">Pending</div>
            <div className="text-2xl font-bold text-yellow-400">
              ${parseFloat(stats?.stats.pending_commission_usd || '0').toFixed(2)}
            </div>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <Award className="w-6 h-6 text-purple-400 mb-2" />
            <div className="text-gray-400 text-sm">Commission Rate</div>
            <div className="text-2xl font-bold text-purple-400">
              {(stats?.stats.commission_rate || 0) * 100}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
