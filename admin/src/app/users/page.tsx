'use client';

import { useState } from 'react';
import { Search, Mail, Ban, CheckCircle } from 'lucide-react';

const users = [
  { id: '1', wallet: '0x1234...5678', email: 'user1@example.com', swaps: 45, volume: '$125,000', tier: 'GOLD', status: 'active', joined: '2024-01-15' },
  { id: '2', wallet: '0x9876...5432', email: 'user2@example.com', swaps: 12, volume: '$28,500', tier: 'SILVER', status: 'active', joined: '2024-02-01' },
  { id: '3', wallet: '0xABCD...EF01', email: alexddrer@hotmail.com, swaps: 3, volume: '$5,200', tier: 'MEMBER', status: 'active', joined: '2024-03-01' },
  { id: '4', wallet: '0x2468...1357', email: 'user4@example.com', swaps: 0, volume: '$0', tier: 'NONE', status: 'banned', joined: '2024-02-20' },
  { id: '5', wallet: '0x1357...2468', email: 'user5@example.com', swaps: 128, volume: '$450,000', tier: 'PLATINUM', status: 'active', joined: '2023-12-10' },
];

const tierColors: Record<string, string> = {
  NONE: 'text-gray-400',
  MEMBER: 'text-blue-400',
  SILVER: 'text-gray-300',
  GOLD: 'text-yellow-400',
  PLATINUM: 'text-cyan-400',
  DIAMOND: 'text-purple-400',
};

export default function UsersPage() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = users.filter(user => 
    user.wallet.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Users</h1>
        <p className="text-gray-400 mt-1">Manage user accounts and view activity</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Users', value: '3,482' },
          { label: 'Active Today', value: '247' },
          { label: 'New This Week', value: '156' },
          { label: 'VIP Users', value: '89' },
        ].map((stat, i) => (
          <div key={i} className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
            <div className="text-3xl font-bold">{stat.value}</div>
            <div className="text-gray-400 text-sm mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by wallet or email..."
          className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-12 pr-4 py-4 text-white focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Users Table */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-800/50">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Wallet</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Email</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Tier</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Swaps</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Volume</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Status</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Joined</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-gray-800/50">
                <td className="px-6 py-4 font-mono text-sm">{user.wallet}</td>
                <td className="px-6 py-4">
                  {user.email ? (
                    <span className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      {user.email}
                    </span>
                  ) : (
                    <span className="text-gray-500">Not provided</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className={`font-semibold ${tierColors[user.tier]}`}>
                    {user.tier}
                  </span>
                </td>
                <td className="px-6 py-4">{user.swaps}</td>
                <td className="px-6 py-4 font-medium">{user.volume}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    user.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {user.status === 'active' ? <CheckCircle className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                    {user.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">{user.joined}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button className="text-blue-400 hover:text-blue-300 text-sm">View</button>
                    <span className="text-gray-600">|</span>
                    <button className="text-red-400 hover:text-red-300 text-sm">
                      {user.status === 'active' ? 'Ban' : 'Unban'}
                    </button>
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
