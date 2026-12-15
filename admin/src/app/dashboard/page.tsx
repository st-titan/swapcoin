'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  ArrowLeftRight,
  DollarSign,
  Activity,
} from 'lucide-react';

const statsCards = [
  { title: 'Total Volume (24h)', value: '$2.4M', change: '+12.5%', icon: DollarSign, color: 'blue' },
  { title: 'Total Swaps (24h)', value: '1,247', change: '+8.2%', icon: ArrowLeftRight, color: 'green' },
  { title: 'Active Users', value: '3,482', change: '+15.3%', icon: Users, color: 'purple' },
  { title: 'Avg. Order Value', value: '$1,925', change: '-2.1%', icon: Activity, color: 'orange' },
];

const recentOrders = [
  { id: 'SWP-ABC123', from: 'ETH', to: 'BTC', amount: '2.5', status: 'completed', time: '2 min ago' },
  { id: 'SWP-DEF456', from: 'BTC', to: 'USDT', amount: '0.5', status: 'pending', time: '5 min ago' },
  { id: 'SWP-GHI789', from: 'USDC', to: 'ETH', amount: '5000', status: 'processing', time: '12 min ago' },
  { id: 'SWP-JKL012', from: 'BNB', to: 'BTC', amount: '10', status: 'completed', time: '18 min ago' },
  { id: 'SWP-MNO345', from: 'ETH', to: 'USDC', amount: '1.2', status: 'completed', time: '25 min ago' },
];

export default function DashboardPage() {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">DashboardPage</h1>
        <p className="text-gray-400 mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statsCards.map((card, index) => {
          const Icon = card.icon;
          const isPositive = card.change.startsWith('+');
          
          return (
            <div key={index} className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-${card.color}-500/20`}>
                  <Icon className={`w-6 h-6 text-${card.color}-400`} />
                </div>
                <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                  {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {card.change}
                </div>
              </div>
              <div className="text-2xl font-bold">{card.value}</div>
              <div className="text-sm text-gray-400 mt-1">{card.title}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800">
          <div className="p-6 border-b border-gray-800 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent Orders</h2>
            <a href="/orders" className="text-blue-400 hover:text-blue-300 text-sm">View All</a>
          </div>
          <div className="divide-y divide-gray-800">
            {recentOrders.map((order) => (
              <div key={order.id} className="p-4 flex items-center justify-between hover:bg-gray-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center font-mono text-sm">
                    {order.from}/{order.to}
                  </div>
                  <div>
                    <div className="font-medium">{order.id}</div>
                    <div className="text-sm text-gray-400">{order.time}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">{order.amount} {order.from}</div>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    order.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                    order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Status */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800">
          <div className="p-6 border-b border-gray-800">
            <h2 className="text-xl font-semibold">System Status</h2>
          </div>
          <div className="p-6 space-y-4">
            {[
              { name: 'API Service', status: 'operational', uptime: '99.99%' },
              { name: 'Database', status: 'operational', uptime: '99.95%' },
              { name: 'Price Aggregators', status: 'operational', uptime: '99.90%' },
              { name: 'Bridge Providers', status: 'degraded', uptime: '98.50%' },
              { name: 'Fiat Providers', status: 'operational', uptime: '99.85%' },
            ].map((service, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    service.status === 'operational' ? 'bg-green-500' : 'bg-yellow-500'
                  }`} />
                  <span>{service.name}</span>
                </div>
                <div className="text-right">
                  <span className={`text-sm ${service.status === 'operational' ? 'text-green-400' : 'text-yellow-400'}`}>
                    {service.status}
                  </span>
                  <span className="text-gray-500 text-sm ml-3">{service.uptime}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: 'View Pending Orders', href: '/orders?status=pending', color: 'blue' },
            { label: 'Manage Support Tickets', href: '/support', color: 'purple' },
            { label: 'Affiliate Payouts', href: '/affiliate', color: 'green' },
            { label: 'System Settings', href: '/settings', color: 'gray' },
          ].map((action, i) => (
            <a
              key={i}
              href={action.href}
              className={`p-4 bg-${action.color}-600/20 border border-${action.color}-500/30 rounded-xl text-center hover:bg-${action.color}-600/30 transition-all`}
            >
              <span className={`text-${action.color}-400 font-medium`}>{action.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
