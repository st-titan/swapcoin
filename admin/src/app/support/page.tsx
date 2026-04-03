'use client';

import { useState } from 'react';
import { Search, Clock, MessageSquare, CheckCircle, AlertCircle } from 'lucide-react';

const tickets = [
  { id: 'TKT-001', subject: 'Order not received', user: 'user@example.com', category: 'ORDER_ISSUE', priority: 'HIGH', status: 'open', assigned: 'John D.', created: '2 hours ago' },
  { id: 'TKT-002', subject: 'Wrong amount deposited', user: 'user2@example.com', category: 'PAYMENT_ISSUE', priority: 'URGENT', status: 'open', assigned: 'Jane S.', created: '4 hours ago' },
  { id: 'TKT-003', subject: 'How to use bridge?', user: 'user3@example.com', category: 'GENERAL', priority: 'LOW', status: 'pending', assigned: null, created: '1 day ago' },
  { id: 'TKT-004', subject: 'Affiliate payout question', user: 'user4@example.com', category: 'ACCOUNT', priority: 'MEDIUM', status: 'resolved', assigned: 'John D.', created: '2 days ago' },
  { id: 'TKT-005', subject: 'Swap failed', user: 'user5@example.com', category: 'TECHNICAL', priority: 'HIGH', status: 'open', assigned: null, created: '5 hours ago' },
];

const priorityColors: Record<string, string> = {
  LOW: 'bg-gray-500/20 text-gray-400',
  MEDIUM: 'bg-blue-500/20 text-blue-400',
  HIGH: 'bg-orange-500/20 text-orange-400',
  URGENT: 'bg-red-500/20 text-red-400',
};

const statusColors: Record<string, string> = {
  open: 'bg-green-500/20 text-green-400',
  pending: 'bg-yellow-500/20 text-yellow-400',
  resolved: 'bg-gray-500/20 text-gray-400',
  closed: 'bg-gray-600/20 text-gray-500',
};

export default function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         ticket.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openTickets = tickets.filter(t => t.status === 'open').length;
  const urgentTickets = tickets.filter(t => t.priority === 'URGENT' && t.status === 'open').length;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Support Tickets</h1>
        <p className="text-gray-400 mt-1">Manage customer support requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <MessageSquare className="w-5 h-5 text-blue-400" />
            <span className="text-gray-400">Open Tickets</span>
          </div>
          <div className="text-3xl font-bold">{openTickets}</div>
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="w-5 h-5 text-red-400" />
            <span className="text-gray-400">Urgent</span>
          </div>
          <div className="text-3xl font-bold text-red-400">{urgentTickets}</div>
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-5 h-5 text-yellow-400" />
            <span className="text-gray-400">Avg. Response</span>
          </div>
          <div className="text-3xl font-bold">12m</div>
        </div>
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-gray-400">Resolved Today</span>
          </div>
          <div className="text-3xl font-bold">28</div>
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
            placeholder="Search tickets..."
            className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-12 pr-4 py-3 text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          {['all', 'open', 'pending', 'resolved'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-xl capitalize transition-all ${
                statusFilter === status ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-800/50">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Ticket</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Subject</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">User</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Priority</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Status</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Assigned</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Created</th>
              <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {filteredTickets.map((ticket) => (
              <tr key={ticket.id} className="hover:bg-gray-800/50">
                <td className="px-6 py-4 font-mono text-sm">{ticket.id}</td>
                <td className="px-6 py-4 font-medium">{ticket.subject}</td>
                <td className="px-6 py-4 text-sm">{ticket.user}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${priorityColors[ticket.priority]}`}>
                    {ticket.priority}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusColors[ticket.status]}`}>
                    {ticket.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">{ticket.assigned || <span className="text-gray-500">Unassigned</span>}</td>
                <td className="px-6 py-4 text-sm text-gray-400">{ticket.created}</td>
                <td className="px-6 py-4">
                  <button className="text-blue-400 hover:text-blue-300 text-sm">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
