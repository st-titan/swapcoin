'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Copy, Check, ExternalLink, Loader2 } from 'lucide-react';
import { getOrder, apiUrl, type Order } from '@/lib/api';
import toast from 'react-hot-toast';

const statusLabels: Record<string, string> = {
  CREATED: 'Created',
  PENDING_PAYMENT: 'Waiting for deposit',
  DEPOSIT_CONFIRMED: 'Deposit confirmed',
  SWAPPING: 'Swapping',
  SENDING: 'Sending',
  COMPLETED: 'Completed',
  EXPIRED: 'Expired',
  REFUNDED: 'Refunded',
  FAILED: 'Failed',
};

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [mixingStatus, setMixingStatus] = useState<{
    status: string;
    current_anonymity_set?: number;
    target_anonymity_set?: number;
    progress_percent?: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const o = await getOrder(id);
        setOrder(o || null);
        if (o?.privacy_level && o.privacy_level !== 'Standard') {
          try {
            const res = await fetch(apiUrl(`/api/v1/privacy-swaps/${id}/mixing-status`));
            const json = await res.json();
            if (json?.success && json?.data) setMixingStatus(json.data);
          } catch {
            // ignore
          }
        }
      } catch {
        toast.error('Failed to load order');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const copyDeposit = () => {
    if (!order?.deposit_address) return;
    navigator.clipboard.writeText(order.deposit_address);
    setCopied(true);
    toast.success('Address copied');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary-500" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <p className="text-gray-400 mb-4">Order not found.</p>
        <Link href="/" className="text-primary-400 hover:underline">
          Back to Swap
        </Link>
      </div>
    );
  }

  const status = String(order.status || '').toUpperCase().replace(/-/g, '_');
  const statusLabel = statusLabels[status] ?? order.status;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Swap
      </Link>

      <div className="p-6 rounded-2xl bg-dark-surface border border-white/5">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Order {order.order_id}</h1>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              order.status === 'COMPLETED'
                ? 'bg-green-500/20 text-green-400'
                : order.status === 'EXPIRED' || order.status === 'FAILED'
                  ? 'bg-red-500/20 text-red-400'
                  : 'bg-primary-500/20 text-primary-400'
            }`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">You send</span>
            <span>
              {order.from_amount} {order.from_currency}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">You get</span>
            <span>
              {order.to_amount ?? '—'} {order.to_currency}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Recipient</span>
            <span className="font-mono truncate max-w-[200px]" title={order.recipient_address}>
              {order.recipient_address}
            </span>
          </div>
        </div>

        {(order.status === 'PENDING_PAYMENT' || order.status === 'CREATED') && order.deposit_address && (
          <div className="mt-6 p-4 rounded-xl bg-dark-surface-high border border-white/5">
            <div className="text-gray-400 text-sm mb-2">Send {order.from_currency} to this address:</div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-dark-bg font-mono text-sm break-all">
              <span className="flex-1">{order.deposit_address}</span>
              <button
                type="button"
                onClick={copyDeposit}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {mixingStatus && (
          <div className="mt-6 p-4 rounded-xl bg-primary-950/30 border border-primary-500/20">
            <div className="font-medium text-primary-200 mb-2">Privacy / Mixing</div>
            <div className="text-sm text-gray-300">
              Status: {mixingStatus.status}
              {mixingStatus.progress_percent != null && (
                <span className="ml-2">Progress: {mixingStatus.progress_percent}%</span>
              )}
              {mixingStatus.current_anonymity_set != null && mixingStatus.target_anonymity_set != null && (
                <span className="ml-2">
                  Anonymity set: {mixingStatus.current_anonymity_set}/{mixingStatus.target_anonymity_set}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-white/5 flex gap-4">
          <Link
            href="/history"
            className="inline-flex items-center gap-2 text-primary-400 hover:underline"
          >
            View all orders
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
