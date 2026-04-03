'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { TrendingUp, TrendingDown, Clock, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Quote {
  from_currency: string;
  to_currency: string;
  from_amount: string;
  to_amount: string;
  exchange_rate: string;
  service_fee: string;
  network_fee: string;
  price_impact: string;
  provider: string;
  valid_until: number;
  estimated_time_seconds: number;
}

interface AggregatedQuote {
  quotes: Quote[];
  best_quote_index: number;
  comparison_time_ms: number;
}

const providers: Record<string, { name: string; color: string; icon: string }> = {
  '1inch': { name: '1inch', color: 'bg-blue-500', icon: '🔵' },
  '0x': { name: '0x', color: 'bg-purple-500', icon: '🟣' },
  'ParaSwap': { name: 'ParaSwap', color: 'bg-green-500', icon: '🟢' },
};

export default function QuotesPage() {
  const searchParams = useSearchParams();
  const [fromCurrency, setFromCurrency] = useState(searchParams.get('from') || 'ETH');
  const [toCurrency, setToCurrency] = useState(searchParams.get('to') || 'BTC');
  const [amount, setAmount] = useState(searchParams.get('amount') || '1');
  const [rateType, setRateType] = useState<'fixed' | 'floating'>('floating');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AggregatedQuote | null>(null);

  const fetchQuotes = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/v1/quotes/compare?from_currency=${fromCurrency}&to_currency=${toCurrency}&amount=${amount}&rate_type=${rateType}`
      );
      const result = await res.json();
      if (result.success) {
        setData(result.data);
      } else {
        toast.error(result.error || 'Failed to fetch quotes');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  const getBestQuote = () => {
    if (!data?.quotes.length) return null;
    return data.quotes[data.best_quote_index];
  };

  const formatNumber = (num: string) => {
    const n = parseFloat(num);
    return n.toLocaleString('en-US', { maximumFractionDigits: 6 });
  };

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Compare Prices
            </span>
          </h1>
          <p className="text-gray-400">Get the best rates from multiple DEX aggregators</p>
        </div>

        {/* Search Form */}
        <div className="bg-gray-800 rounded-2xl p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-sm text-gray-400 mb-2">From</label>
              <select
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="ETH">ETH</option>
                <option value="BTC">BTC</option>
                <option value="USDT">USDT</option>
                <option value="USDC">USDC</option>
                <option value="BNB">BNB</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">To</label>
              <select
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="BTC">BTC</option>
                <option value="ETH">ETH</option>
                <option value="USDT">USDT</option>
                <option value="USDC">USDC</option>
                <option value="BNB">BNB</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Amount</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.0"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Rate Type</label>
              <div className="flex bg-gray-900 rounded-xl p-1">
                <button
                  onClick={() => setRateType('floating')}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                    rateType === 'floating'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Floating
                </button>
                <button
                  onClick={() => setRateType('fixed')}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                    rateType === 'fixed'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Fixed
                </button>
              </div>
            </div>
            <button
              onClick={fetchQuotes}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  Get Quotes
                </>
              )}
            </button>
          </div>
        </div>

        {/* Best Quote Highlight */}
        {getBestQuote() && (
          <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-2xl p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-6 h-6 text-green-400" />
              <h2 className="text-xl font-semibold text-green-400">Best Price Found</h2>
            </div>
            {(() => {
              const best = getBestQuote()!;
              return (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <div className="text-gray-400 text-sm mb-1">Provider</div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{providers[best.provider]?.icon || '🔷'}</span>
                      <span className="text-xl font-bold">{best.provider}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-400 text-sm mb-1">You Receive</div>
                    <div className="text-3xl font-bold text-green-400">
                      {formatNumber(best.to_amount)} {best.to_currency}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-400 text-sm mb-1">Rate</div>
                    <div className="text-xl font-semibold">
                      1 {best.from_currency} = {formatNumber(best.exchange_rate)} {best.to_currency}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-400 text-sm mb-1">Total Fee</div>
                    <div className="text-xl font-semibold">
                      ${(parseFloat(best.service_fee) + parseFloat(best.network_fee)).toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Quote Comparison Table */}
        {data?.quotes && (
          <div className="bg-gray-800 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">All Quotes</h2>
                <span className="text-sm text-gray-400">
                  Compared in {data.comparison_time_ms}ms
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-900/50">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-400">Provider</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-gray-400">You Receive</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-gray-400">Rate</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-gray-400">Fee</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-gray-400">Time</th>
                    <th className="text-center px-6 py-4 text-sm font-medium text-gray-400">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {data.quotes.map((quote, index) => {
                    const isBest = index === data.best_quote_index;
                    const diff = isBest ? 0 : (
                      (parseFloat(getBestQuote()?.to_amount || '0') - parseFloat(quote.to_amount)) /
                      parseFloat(getBestQuote()?.to_amount || '1') * 100
                    );
                    
                    return (
                      <tr key={index} className={isBest ? 'bg-green-500/5' : ''}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{providers[quote.provider]?.icon || '🔷'}</span>
                            <div>
                              <div className="font-medium">{quote.provider}</div>
                              {isBest && (
                                <span className="inline-flex items-center gap-1 text-xs text-green-400">
                                  <CheckCircle2 className="w-3 h-3" /> Best
                                </span>
                              )}
                              {!isBest && diff > 0 && (
                                <span className="text-xs text-red-400">
                                  -{diff.toFixed(2)}%
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className={`font-semibold ${isBest ? 'text-green-400' : ''}`}>
                            {formatNumber(quote.to_amount)} {quote.to_currency}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          {formatNumber(quote.exchange_rate)}
                        </td>
                        <td className="px-6 py-4 text-right text-gray-300">
                          ${(parseFloat(quote.service_fee) + parseFloat(quote.network_fee)).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1 text-gray-300">
                            <Clock className="w-4 h-4" />
                            {Math.round(quote.estimated_time_seconds / 60)} min
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => toast.success(`Selected ${quote.provider}!`)}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              isBest
                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                : 'bg-gray-700 hover:bg-gray-600 text-white'
                            }`}
                          >
                            Select
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <div className="bg-gray-800 rounded-xl p-6">
            <TrendingDown className="w-8 h-8 text-green-400 mb-3" />
            <h3 className="font-semibold mb-2">Best Rates</h3>
            <p className="text-sm text-gray-400">
              We compare prices from 1inch, 0x, and ParaSwap to find you the best deal.
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <Zap className="w-8 h-8 text-yellow-400 mb-3" />
            <h3 className="font-semibold mb-2">Fixed Rate</h3>
            <p className="text-sm text-gray-400">
              Lock in your rate for 2-10 minutes to guarantee the amount you receive.
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <AlertCircle className="w-8 h-8 text-blue-400 mb-3" />
            <h3 className="font-semibold mb-2">No Hidden Fees</h3>
            <p className="text-sm text-gray-400">
              All fees are shown upfront. No surprises, ever.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
