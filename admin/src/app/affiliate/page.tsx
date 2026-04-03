'use client';

import { useState } from 'react';
import { Search, DollarSign, Users, TrendingUp, Download } from 'lucide-react';

const affiliates = [
  { code: 'ABC123', referrals: 45, totalVolume: '$125,000', commission: '$312.50', tier: 'GOLD', paid: '$250.00', pending: '$62.50' },
  { code: 'DEF456', referrals: 12, totalVolume: '$28,500', commission: '$71.25', tier: 'SILVER', paid: '$50.00', pending: '$21.25' },
  { code: 'GHI789', referrals: 3, totalVolume: '$5,200', commission: '$13.00', tier: 'BRONZE', paid: '$0.00', pending: '$13.00' },
  { code: 'JKL012', referrals: 128, totalVolume: '$850,000', commission: '$2,125.00', tier: 'DIAMOND', paid: '$1,800.00', pending: '$325.00' },
  { code: 'MNO345', referrals: 67, totalVolume: '$420,000', commission: '$1,050.00', tier: 'PLATINUM', paid: '$900.00', pending: '$150.00' },
];

const tierColors: Record<string, string> = {
  BRONZE: 'text-amber-700',
  SILVER: 'text-gray-400',
  GOLD: 'text-yellow-400',
  PLATINUM: 'text-cyan-400',
  DIAMOND: 'text-purple-400',
};

export default function AffiliateAdminPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [payoutFilter, setPayoutFilter] = useState<'all' | 'pending'>('all');

  const filteredAffiliates = affiliates.filter(aff => 
    aff.code.toLowerCase().includes(searchQuery.toLowerCase()) &&
    (payoutFilter === 'all' || parseFloat(aff.pending) > 0)
  );

  const totalPending = affiliates.reduce((sum, aff) => sum + parseFloat(aff.pending.replace('$', '')), 0);
  const totalPaid = affiliates.reduce((sum, aff) => sum + parseFloat(aff.paid.replace('$', '')), 0);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Affiliate Program</h1>
          <p className="text-gray-400 mt-1">Manage affiliates and process payouts</p>
        </div>
        <button className="flex items-center gap-2 bg-green-600 hover:bg-green-700 px-4 py-2 rounded-xl transition-all">
          <Download className="w-4 h-4" />
          Export Report
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span className="text-gray-400">Total Affiliates</span>
          </div>
          <div className="text-3xl font-bold">1,247</div>
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            <span className="text-gray-400">Total Referrals</span>
          </div>
          <div className="text-3xl font-bold">8,932</div>
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-5 h-5 text-yellow-400" />
            <span className="text-gray-400">Total Paid</span>
          </div>
          <div className="text-3xl font-bold">${totalPaid.toFixed(2)}</div>
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-5 h-5 text-orange-400" />
            <span className="text-gray-400">Pending Payouts</span>
          </div>
          <div className="text-3xl font-bold text-orange-400">${totalPending.toFixed(2)}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-900 rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by affiliate code..."
            className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-12 pr-4 py-3 text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPayoutFilter('all')}
            className={`px-4 py-2 rounded-xl transition-all ${payoutFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            All
          </button>
          <button
            onClick={() => setPayoutFilter('pending')}
            className={`px-4 py-2 rounded-xl transition-all ${payoutFilter === 'pending' ? 'bg-orange-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            Pending Payouts
          </button>
        </div>
      </div>

      {/* Affiliates Table */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-800/50">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Code</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Tier</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Referrals</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Volume</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Total Commission</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Paid</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Pending</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filteredAffiliates.map((aff) => (
              <tr key={aff.code} className="hover:bg-gray-800/50">
                <td className="px-6 py-4 font-mono font-medium">{aff.code}</td>
                <td className="px-6 py-4">
                  <span className={`font-semibold ${tierColors[aff.tier]}`}>
                    {aff.tier}
                  </span>
                </td>
                <td className="px-6 py-4">{aff.referrals}</td>
                <td className="px-6 py-4 font-medium">{aff.totalVolume}</td>
                <td className="px-6 py-4 text-green-400">{aff.commission}</td>
                <td className="px-6 py-4 text-gray-400">{aff.paid}</td>
                <td className="px-6 py-4">
                  <span className={parseFloat(aff.pending) > 0 ? 'text-orange-400 font-medium' : 'text-gray-500'}>
                    {aff.pending}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button className="text-blue-400 hover:text-blue-300 text-sm">Details</button>
                    {parseFloat(aff.pending) > 0 && (
                      <>
                        <span className="text-gray-600">|</span>
                        <button className="text-green-400 hover:text-green-300 text-sm">Pay</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
