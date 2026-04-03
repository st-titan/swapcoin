'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowUpDown, Loader2, Copy, Check, ExternalLink } from 'lucide-react';
import { useAccount } from 'wagmi';
import toast from 'react-hot-toast';
import { getQuote, createOrder, createPrivacySwap, type Quote as ApiQuote } from '@/lib/api';

interface SwapFormProps {
  enablePrivacy?: boolean;
}

export function SwapForm({ enablePrivacy = false }: SwapFormProps) {
  const { address } = useAccount();
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [fromCurrency, setFromCurrency] = useState('ETH');
  const [toCurrency, setToCurrency] = useState('BTC');
  const [recipientAddress, setRecipientAddress] = useState(address || '');
  const [isLoading, setIsLoading] = useState(false);
  const [isGettingQuote, setIsGettingQuote] = useState(false);
  const [quote, setQuote] = useState<ApiQuote | null>(null);
  const [createdOrder, setCreatedOrder] = useState<{ order_id: string; deposit_address: string } | null>(null);
  const [copiedDeposit, setCopiedDeposit] = useState(false);

  // Sync recipient with wallet when address changes
  useEffect(() => {
    if (address) setRecipientAddress((prev) => (prev === '' ? address : prev));
  }, [address]);

  // Fetch quote from API when amount/currencies change
  const fetchQuote = useCallback(async () => {
    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      setQuote(null);
      setToAmount('');
      return;
    }
    setIsGettingQuote(true);
    setQuote(null);
    try {
      const q = await getQuote({
        from_currency: fromCurrency,
        to_currency: toCurrency,
        amount: fromAmount,
        rate_type: 'floating',
      });
      if (q) {
        setQuote(q);
        setToAmount(q.to_amount);
      } else {
        setToAmount('');
      }
    } catch {
      setQuote(null);
      setToAmount('');
    } finally {
      setIsGettingQuote(false);
    }
  }, [fromAmount, fromCurrency, toCurrency]);

  useEffect(() => {
    const timer = setTimeout(fetchQuote, 400);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  const handleSwap = async () => {
    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      toast.error('Please enter an amount');
      return;
    }
    if (!recipientAddress.trim()) {
      toast.error('Please enter recipient address');
      return;
    }

    setIsLoading(true);
    setCreatedOrder(null);
    try {
      const body = {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        from_amount: fromAmount,
        recipient_address: recipientAddress.trim(),
        from_network: fromCurrency.toLowerCase(),
        to_network: toCurrency.toLowerCase(),
        ...(enablePrivacy && { privacy_level: 'Enhanced' }),
      };
      const order = enablePrivacy
        ? await createPrivacySwap(body)
        : await createOrder(body);

      if (order?.order_id && order?.deposit_address) {
        setCreatedOrder({ order_id: order.order_id, deposit_address: order.deposit_address });
        toast.success('Order created! Send funds to the deposit address.');
      } else {
        toast.error(order ? 'Invalid order response' : 'Failed to create order');
      }
    } catch (error) {
      toast.error('Failed to create order');
    } finally {
      setIsLoading(false);
    }
  };

  const copyDepositAddress = () => {
    if (!createdOrder?.deposit_address) return;
    navigator.clipboard.writeText(createdOrder.deposit_address);
    setCopiedDeposit(true);
    toast.success('Address copied');
    setTimeout(() => setCopiedDeposit(false), 2000);
  };

  const switchCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setFromAmount(toAmount);
    setToAmount(fromAmount);
  };

  return (
    <div className="p-6 rounded-2xl bg-dark-surface border border-white/5">
      {/* From */}
      <div className="mb-4">
        <label className="block text-sm text-gray-400 mb-2">You Send</label>
        <div className="flex gap-3">
          <input
            type="number"
            value={fromAmount}
            onChange={(e) => setFromAmount(e.target.value)}
            placeholder="0.0"
            className="flex-1 bg-dark-bg border border-white/10 rounded-xl px-4 py-3 text-lg focus:outline-none focus:border-primary-500 transition-colors"
          />
          <select
            value={fromCurrency}
            onChange={(e) => setFromCurrency(e.target.value)}
            className="bg-dark-bg border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary-500"
          >
            <option value="ETH">ETH</option>
            <option value="BTC">BTC</option>
            <option value="USDT">USDT</option>
            <option value="USDC">USDC</option>
          </select>
        </div>
      </div>

      {/* Switch Button */}
      <div className="flex justify-center -my-2 relative z-10">
        <button
          onClick={switchCurrencies}
          className="p-2 rounded-xl bg-dark-surface-high border border-white/10 hover:border-primary-500 transition-colors"
        >
          <ArrowUpDown className="w-5 h-5" />
        </button>
      </div>

      {/* To */}
      <div className="mt-4 mb-6">
        <label className="block text-sm text-gray-400 mb-2">You Get</label>
        <div className="flex gap-3">
          <input
            type="text"
            value={toAmount}
            readOnly
            placeholder="0.0"
            className="flex-1 bg-dark-surface-high border border-white/5 rounded-xl px-4 py-3 text-lg text-gray-300"
          />
          <select
            value={toCurrency}
            onChange={(e) => setToCurrency(e.target.value)}
            className="bg-dark-bg border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary-500"
          >
            <option value="BTC">BTC</option>
            <option value="ETH">ETH</option>
            <option value="USDT">USDT</option>
            <option value="USDC">USDC</option>
          </select>
        </div>
        {isGettingQuote && (
          <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            Getting best quote...
          </div>
        )}
      </div>

      {/* Quote Details */}
      {fromAmount && parseFloat(fromAmount) > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-dark-surface-high border border-white/5">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Rate</span>
            <span>
              1 {fromCurrency} = {quote?.exchange_rate ?? '—'} {toCurrency}
            </span>
          </div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Service Fee</span>
            <span>{quote?.service_fee ?? '—'}</span>
          </div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Network Fee</span>
            <span>{quote?.network_fee ?? '—'}</span>
          </div>
          {quote && (
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Provider</span>
              <span>{quote.provider}</span>
            </div>
          )}
          <div className="flex justify-between text-sm pt-2 border-t border-white/5">
            <span className="text-gray-400">You Receive</span>
            <span className="font-medium text-green-400">
              {toAmount || '0'} {toCurrency}
            </span>
          </div>
        </div>
      )}

      {/* Privacy Options */}
      {enablePrivacy && (
        <div className="mb-6">
          <label className="block text-sm text-gray-400 mb-2">Privacy Level</label>
          <div className="space-y-2">
            <label className="flex items-center gap-3 p-3 rounded-xl bg-dark-surface-high border border-primary-500/50 cursor-pointer">
              <input type="radio" name="privacy" defaultChecked className="text-primary-500" />
              <div className="flex-1">
                <div className="font-medium">Enhanced</div>
                <div className="text-xs text-gray-400">Input mixing • 15-30 min • 0.6% fee</div>
              </div>
              <div className="text-sm text-primary-400">Recommended</div>
            </label>
            <label className="flex items-center gap-3 p-3 rounded-xl bg-dark-surface-high border border-white/5 cursor-pointer hover:border-white/10">
              <input type="radio" name="privacy" className="text-primary-500" />
              <div className="flex-1">
                <div className="font-medium">Maximum</div>
                <div className="text-xs text-gray-400">Double mixing • 30-120 min • 1.5% fee</div>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* Recipient Address */}
      <div className="mb-6">
        <label className="block text-sm text-gray-400 mb-2">Recipient Address</label>
        <input
          type="text"
          value={recipientAddress}
          onChange={(e) => setRecipientAddress(e.target.value)}
          placeholder={`Enter ${toCurrency} address`}
          className="w-full bg-dark-bg border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-primary-500 transition-colors"
        />
      </div>

      {/* Created Order: deposit address & link */}
      {createdOrder && (
        <div className="mb-6 p-4 rounded-xl bg-green-950/30 border border-green-500/30">
          <div className="font-medium text-green-400 mb-2">Order created</div>
          <div className="text-sm text-gray-300 mb-2">
            Order ID:{' '}
            <Link
              href={`/order/${createdOrder.order_id}`}
              className="text-primary-400 hover:underline inline-flex items-center gap-1"
            >
              {createdOrder.order_id}
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="text-sm text-gray-400 mb-1">Send {fromCurrency} to this address:</div>
          <div className="flex items-center gap-2 p-2 rounded-lg bg-dark-bg font-mono text-sm break-all">
            <span className="flex-1">{createdOrder.deposit_address}</span>
            <button
              type="button"
              onClick={copyDepositAddress}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              title="Copy address"
            >
              {copiedDeposit ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <button
        onClick={handleSwap}
        disabled={isLoading}
        className="w-full py-4 rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-500 hover:to-primary-600 text-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Creating Order...
          </>
        ) : enablePrivacy ? (
          'Create Private Swap'
        ) : (
          'Swap Now'
        )}
      </button>
    </div>
  );
}
