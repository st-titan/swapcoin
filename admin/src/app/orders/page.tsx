'use client';

import { useState } from 'react';
import { Search, Filter, Download, MoreHorizontal } from 'lucide-react';

const orders = [
  { id: 'SWP-ABC123', user: '0x1234...5678', from: 'ETH', to: 'BTC', amount: '2.5', status: 'completed', date: '2024-03-05 14:30', profit: '$12.50' },
  { id: 'SWP-DEF456', user: '0x9876...5432', from: 'BTC', to: 'USDT', amount: '0.5', status: 'pending', date: '2024-03-05 14:25', profit: '$8.20' },
  { id: 'SWP-GHI789', user: '0xABCD...EF01', from: 'USDC', to: 'ETH', amount: '5000', status: 'processing', date: '2024-03-05 14:18', profit: '$45.00' },
  { id: 'SWP-JKL012', user: '0x2468...1357', from: 'BNB', to: 'BTC', amount: '10', status: 'completed', date: '2024-03-05 14:10', profit: '$22.30' },
  { id: 'SWP-MNO345', user: '0x1357...2468', from: 'ETH', to: 'USDC', amount: '1.2', status: 'failed', date: '2024-03-05 14:05', profit: '$0.00' },
];

const statusColors: Record<string, string> = {
  completed: 'bg-green-500/20 text-green-400',
  pending: 'bg-yellow-500/20 text-yellow-400',
  processing: 'bg-blue-500/20 text-blue-400',
  failed: 'bg-red-500/20 text-red-400',
  refunded: 'bg-gray-500/20 text-gray-400',
};

export default function OrdersPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         order.user.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Orders</h1>
          <p className="text-gray-400 mt-1">Manage and monitor all swap orders</p>
        </div>
        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl transition-all">
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-gray-900 rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order ID or user..."
            className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-12 pr-4 py-3 text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-800/50">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Order ID</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">User</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Swap</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Amount</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Status</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Date</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Profit</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filteredOrders.map((order) => (
              <tr key={order.id} className="hover:bg-gray-800/50">
                <td className="px-6 py-4 font-mono text-sm">{order.id}</td>
                <td className="px-6 py-4 text-sm">{order.user}</td>
                <td className="px-6 py-4">
                  <span className="font-medium">{order.from}</span>
                  <span className="text-gray-400 mx-2">→</span>
                  <span className="font-medium">{order.to}</span>
                </td>
                <td className="px-6 py-4 font-medium">{order.amount}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">{order.date}</td>
                <td className="px-6 py-4 font-medium text-green-400">{order.profit}</td>
                <td className="px-6 py-4">
                  <button className="p-2 hover:bg-gray-700 rounded-lg transition-all">
                    <MoreHorizontal className="w-5 h-5 text-gray-400" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredOrders.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p>No orders found matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-6">
        <div className="text-sm text-gray-400">
          Showing {filteredOrders.length} of {orders.length} orders
        </div>
        <div className="flex items-center gap-2">
          <button className="px-4 py-2 bg-gray-800 rounded-lg text-sm hover:bg-gray-700 transition-all disabled:opacity-50" disabled>
            Previous
          </button>
          <button className="px-4 py-2 bg-gray-800 rounded-lg text-sm hover:bg-gray-700 transition-all">
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
