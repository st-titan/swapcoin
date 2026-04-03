'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';
import { apiUrl } from '@/lib/api';
import toast from 'react-hot-toast';

interface OrderRow {
  order_id: string;
  status: string;
  from_currency: string;
  to_currency: string;
  from_amount: string;
  to_amount: string | null;
  created_at: string;
}

export default function HistoryPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(apiUrl('/api/v1/orders/history?limit=50&offset=0'));
        const json = await res.json();
        if (json?.success && Array.isArray(json?.data)) {
          setOrders(json.data);
        }
      } catch {
        toast.error('Failed to load history');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const statusColor = (status: string) => {
    const s = String(status).toUpperCase();
    if (s === 'COMPLETED') return 'text-green-400';
    if (s === 'EXPIRED' || s === 'FAILED') return 'text-red-400';
    return 'text-primary-400';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Swap
      </Link>

      <h1 className="text-2xl font-bold mb-6">Order History</h1>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-10 h-10 animate-spin text-primary-500" />
        </div>
      ) : orders.length === 0 ? (
        <div className="p-8 rounded-2xl bg-dark-surface border border-white/5 text-center text-gray-400">
          No orders yet. Create a swap on the home page.
        </div>
      ) : (
        <div className="rounded-2xl bg-dark-surface border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-4 py-3 text-gray-400 font-medium">Order</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Pair</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Amount</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Status</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Date</th>
                  <th className="px-4 py-3 text-gray-400 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.order_id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 font-mono">{o.order_id}</td>
                    <td className="px-4 py-3">
                      {o.from_currency} → {o.to_currency}
                    </td>
                    <td className="px-4 py-3">
                      {o.from_amount} → {o.to_amount ?? '—'}
                    </td>
                    <td className={`px-4 py-3 ${statusColor(o.status)}`}>
                      {String(o.status).replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {o.created_at ? new Date(o.created_at).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/order/${o.order_id}`}
                        className="inline-flex items-center gap-1 text-primary-400 hover:underline"
                      >
                        View
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
