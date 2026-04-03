'use client';

import { useState, useEffect } from 'react';
import { ArrowRight, Clock, DollarSign, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface BridgeQuote {
  from_chain: string;
  to_chain: string;
  from_token: string;
  to_token: string;
  amount: string;
  bridge_fee: string;
  gas_fee: string;
  estimated_time_minutes: number;
  provider: string;
}

const chains = [
  { id: 'ethereum', name: 'Ethereum', icon: '🔷', color: '#627EEA' },
  { id: 'bsc', name: 'BSC', icon: '🟡', color: '#F3BA2F' },
  { id: 'polygon', name: 'Polygon', icon: '🟣', color: '#8247E5' },
  { id: 'arbitrum', name: 'Arbitrum', icon: '🔵', color: '#28A0F0' },
  { id: 'optimism', name: 'Optimism', icon: '🔴', color: '#FF0420' },
  { id: 'avalanche', name: 'Avalanche', icon: '🔺', color: '#E84142' },
  { id: 'base', name: 'Base', icon: '🔵', color: '#0052FF' },
  { id: 'zksync', name: 'zkSync', icon: '⚡', color: '#8C8DFC' },
];

const providers = [
  { id: 'LayerZero', name: 'LayerZero', description: 'Fast & secure cross-chain messaging' },
  { id: 'Wormhole', name: 'Wormhole', description: 'Support for Solana & EVM chains' },
  { id: 'Stargate', name: 'Stargate', description: 'Native asset transfers' },
];

export default function BridgePage() {
  const [fromChain, setFromChain] = useState('ethereum');
  const [toChain, setToChain] = useState('polygon');
  const [amount, setAmount] = useState('');
  const [token, setToken] = useState('USDC');
  const [loading, setLoading] = useState(false);
  const [quote, setQuote] = useState<BridgeQuote | null>(null);
  const [selectedProvider, setSelectedProvider] = useState('LayerZero');

  const getBridgeQuote = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      // Mock API call - replace with real endpoint
      await new Promise(r => setTimeout(r, 1000));
      
      setQuote({
        from_chain: fromChain,
        to_chain: toChain,
        from_token: token,
        to_token: token,
        amount,
        bridge_fee: (parseFloat(amount) * 0.001).toString(),
        gas_fee: '5',
        estimated_time_minutes: fromChain === toChain ? 1 : 15,
        provider: selectedProvider,
      });
    } catch (error) {
      toast.error('Failed to get bridge quote');
    } finally {
      setLoading(false);
    }
  };

  const switchChains = () => {
    const temp = fromChain;
    setFromChain(toChain);
    setToChain(temp);
    setQuote(null);
  };

  const fromChainInfo = chains.find(c => c.id === fromChain);
  const toChainInfo = chains.find(c => c.id === toChain);

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Cross-Chain Bridge
            </span>
          </h1>
          <p className="text-gray-400">Transfer assets securely across 8+ blockchains</p>
        </div>

        {/* Bridge Form */}
        <div className="bg-gray-800 rounded-2xl p-6 mb-6">
          {/* Chain Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* From Chain */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">From Chain</label>
              <div className="grid grid-cols-4 gap-2">
                {chains.map((chain) => (
                  <button
                    key={chain.id}
                    onClick={() => setFromChain(chain.id)}
                    className={`p-3 rounded-xl border transition-all ${
                      fromChain === chain.id
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="text-2xl mb-1">{chain.icon}</div>
                    <div className="text-xs">{chain.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* To Chain */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">To Chain</label>
              <div className="grid grid-cols-4 gap-2">
                {chains.map((chain) => (
                  <button
                    key={chain.id}
                    onClick={() => setToChain(chain.id)}
                    disabled={chain.id === fromChain}
                    className={`p-3 rounded-xl border transition-all ${
                      toChain === chain.id
                        ? 'border-green-500 bg-green-500/10'
                        : chain.id === fromChain
                        ? 'opacity-30 cursor-not-allowed'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="text-2xl mb-1">{chain.icon}</div>
                    <div className="text-xs">{chain.name}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Switch Button */}
          <div className="flex justify-center -my-3 relative z-10">
            <button
              onClick={switchChains}
              className="p-2 bg-gray-700 rounded-full hover:bg-gray-600 transition-all"
            >
              <ArrowRight className="w-5 h-5 rotate-90" />
            </button>
          </div>

          {/* Token & Amount */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Token</label>
              <select
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="USDC">USDC</option>
                <option value="USDT">USDT</option>
                <option value="ETH">ETH</option>
                <option value="WBTC">WBTC</option>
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
          </div>

          {/* Provider Selection */}
          <div className="mt-6">
            <label className="block text-sm text-gray-400 mb-2">Bridge Provider</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {providers.map((provider) => (
                <button
                  key={provider.id}
                  onClick={() => setSelectedProvider(provider.id)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selectedProvider === provider.id
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <div className="font-semibold mb-1">{provider.name}</div>
                  <div className="text-xs text-gray-400">{provider.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Get Quote Button */}
          <button
            onClick={getBridgeQuote}
            disabled={loading || fromChain === toChain}
            className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed py-4 rounded-xl font-semibold transition-all"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                Getting Quote...
              </div>
            ) : fromChain === toChain ? (
              'Select different chains'
            ) : (
              'Get Bridge Quote'
            )}
          </button>
        </div>

        {/* Quote Result */}
        {quote && (
          <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-2xl p-6 mb-6">
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle2 className="w-6 h-6 text-green-400" />
              <h2 className="text-xl font-semibold">Bridge Quote Ready</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-gray-900/50 rounded-xl p-4">
                <div className="text-gray-400 text-sm mb-1">Bridge Fee</div>
                <div className="text-2xl font-bold">${parseFloat(quote.bridge_fee).toFixed(2)}</div>
                <div className="text-xs text-gray-500">0.1% of amount</div>
              </div>
              <div className="bg-gray-900/50 rounded-xl p-4">
                <div className="text-gray-400 text-sm mb-1">Gas Fee (est.)</div>
                <div className="text-2xl font-bold">${quote.gas_fee}</div>
                <div className="text-xs text-gray-500">Network fees</div>
              </div>
              <div className="bg-gray-900/50 rounded-xl p-4">
                <div className="text-gray-400 text-sm mb-1">Estimated Time</div>
                <div className="text-2xl font-bold flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  {quote.estimated_time_minutes} min
                </div>
                <div className="text-xs text-gray-500">May vary by network</div>
              </div>
            </div>

            {/* Route Visualization */}
            <div className="bg-gray-900/50 rounded-xl p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="text-center">
                  <div className="text-3xl mb-2">{fromChainInfo?.icon}</div>
                  <div className="font-medium">{fromChainInfo?.name}</div>
                  <div className="text-sm text-gray-400">{amount} {token}</div>
                </div>
                <div className="flex-1 px-8">
                  <div className="h-0.5 bg-gradient-to-r from-blue-500 to-green-500 relative">
                    <div className="absolute -top-1.5 left-1/2 transform -translate-x-1/2">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="text-center text-xs text-gray-400 mt-2">
                    via {quote.provider}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-3xl mb-2">{toChainInfo?.icon}</div>
                  <div className="font-medium">{toChainInfo?.name}</div>
                  <div className="text-sm text-gray-400">
                    {(parseFloat(amount) - parseFloat(quote.bridge_fee)).toFixed(4)} {token}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => toast.success('Bridge initiated! Check your wallet.')}
              className="w-full bg-green-600 hover:bg-green-700 py-4 rounded-xl font-semibold transition-all"
            >
              Confirm Bridge Transfer
            </button>
          </div>
        )}

        {/* Info Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-800 rounded-xl p-6">
            <Shield className="w-8 h-8 text-green-400 mb-3" />
            <h3 className="font-semibold mb-2">Secure Transfers</h3>
            <p className="text-sm text-gray-400">
              Powered by LayerZero, Wormhole, and Stargate for maximum security.
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <DollarSign className="w-8 h-8 text-blue-400 mb-3" />
            <h3 className="font-semibold mb-2">Low Fees</h3>
            <p className="text-sm text-gray-400">
              Compare fees across providers to get the best deal.
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <Clock className="w-8 h-8 text-purple-400 mb-3" />
            <h3 className="font-semibold mb-2">Fast Settlement</h3>
            <p className="text-sm text-gray-400">
              Most transfers complete within 15 minutes.
            </p>
          </div>
        </div>

        {/* Warning */}
        <div className="mt-6 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-gray-300">
            <strong className="text-yellow-400">Important:</strong> Make sure the destination address supports the 
            selected token on {toChainInfo?.name}. Sending to unsupported addresses may result in permanent loss of funds.
          </div>
        </div>
      </div>
    </div>
  );
}
