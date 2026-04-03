'use client';

import { useState } from 'react';
import { CreditCard, Shield, Clock, AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

const fiatCurrencies = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦' },
];

const cryptoCurrencies = [
  { code: 'ETH', name: 'Ethereum', icon: '🔷', color: '#627EEA' },
  { code: 'BTC', name: 'Bitcoin', icon: '🟠', color: '#F7931A' },
  { code: 'USDC', name: 'USD Coin', icon: '💲', color: '#2775CA' },
  { code: 'USDT', name: 'Tether', icon: '💵', color: '#26A17B' },
];

const providers = [
  {
    id: 'moonpay',
    name: 'MoonPay',
    fee: 4.5,
    minAmount: 30,
    maxAmount: 12000,
    logo: '🌙',
    features: ['Credit Card', 'Debit Card', 'Bank Transfer'],
  },
  {
    id: 'transak',
    name: 'Transak',
    fee: 3.9,
    minAmount: 25,
    maxAmount: 20000,
    logo: '🔄',
    features: ['Credit Card', 'Apple Pay', 'Google Pay'],
  },
];

export default function BuyCryptoPage() {
  const [fiatCurrency, setFiatCurrency] = useState('USD');
  const [cryptoCurrency, setCryptoCurrency] = useState('ETH');
  const [amount, setAmount] = useState('100');
  const [provider, setProvider] = useState('moonpay');
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [showProviders, setShowProviders] = useState(false);

  const fiat = fiatCurrencies.find(c => c.code === fiatCurrency);
  const crypto = cryptoCurrencies.find(c => c.code === cryptoCurrency);
  const selectedProvider = providers.find(p => p.id === provider);

  const calculateReceive = () => {
    const amt = parseFloat(amount) || 0;
    const fee = amt * (selectedProvider?.fee || 4.5) / 100;
    const networkFee = 3;
    const netAmount = amt - fee - networkFee;
    // Mock price: ETH = $3500
    const cryptoPrice = cryptoCurrency === 'ETH' ? 3500 : cryptoCurrency === 'BTC' ? 65000 : 1;
    return (netAmount / cryptoPrice).toFixed(6);
  };

  const handlePurchase = async () => {
    if (!walletAddress) {
      toast.error('Please enter your wallet address');
      return;
    }
    if (parseFloat(amount) < (selectedProvider?.minAmount || 30)) {
      toast.error(`Minimum amount is $${selectedProvider?.minAmount}`);
      return;
    }

    setLoading(true);
    try {
      // Mock API call
      await new Promise(r => setTimeout(r, 1500));
      toast.success('Redirecting to secure payment...');
      // In real implementation, redirect to provider widget
    } catch (error) {
      toast.error('Payment initiation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
              Buy Crypto
            </span>
          </h1>
          <p className="text-gray-400">Purchase cryptocurrency with your credit card or bank transfer</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Currency Selection */}
            <div className="bg-gray-800 rounded-2xl p-6">
              <h2 className="text-lg font-semibold mb-4">Select Currencies</h2>
              <div className="grid grid-cols-2 gap-4">
                {/* Fiat */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">You Pay (Fiat)</label>
                  <div className="relative">
                    <select
                      value={fiatCurrency}
                      onChange={(e) => setFiatCurrency(e.target.value)}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white appearance-none focus:border-green-500 focus:outline-none"
                    >
                      {fiatCurrencies.map(c => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
                {/* Crypto */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">You Receive (Crypto)</label>
                  <div className="relative">
                    <select
                      value={cryptoCurrency}
                      onChange={(e) => setCryptoCurrency(e.target.value)}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white appearance-none focus:border-green-500 focus:outline-none"
                    >
                      {cryptoCurrencies.map(c => (
                        <option key={c.code} value={c.code}>
                          {c.icon} {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Amount Input */}
            <div className="bg-gray-800 rounded-2xl p-6">
              <label className="block text-sm text-gray-400 mb-2">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                  {fiat?.symbol}
                </span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="100"
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-4 text-2xl font-bold text-white focus:border-green-500 focus:outline-none"
                />
              </div>
              <div className="flex gap-2 mt-3">
                {['50', '100', '250', '500', '1000'].map(amt => (
                  <button
                    key={amt}
                    onClick={() => setAmount(amt)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      amount === amt
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {fiat?.symbol}{amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Wallet Address */}
            <div className="bg-gray-800 rounded-2xl p-6">
              <label className="block text-sm text-gray-400 mb-2">Wallet Address</label>
              <input
                type="text"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                placeholder={`Enter your ${crypto?.code} address`}
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white font-mono text-sm focus:border-green-500 focus:outline-none"
              />
              <p className="text-xs text-gray-500 mt-2">
                Make sure the address supports {crypto?.code}. Sending to wrong address may result in loss.
              </p>
            </div>

            {/* Provider Selection */}
            <div className="bg-gray-800 rounded-2xl p-6">
              <label className="block text-sm text-gray-400 mb-3">Payment Provider</label>
              <div className="space-y-3">
                {providers.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setProvider(p.id)}
                    className={`w-full p-4 rounded-xl border text-left transition-all ${
                      provider === p.id
                        ? 'border-green-500 bg-green-500/10'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{p.logo}</span>
                        <div>
                          <div className="font-semibold">{p.name}</div>
                          <div className="text-sm text-gray-400">
                            {p.features.join(' • ')}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">{p.fee}%</div>
                        <div className="text-xs text-gray-500">fee</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-2xl p-6 sticky top-6">
              <h2 className="text-lg font-semibold mb-6">Order Summary</h2>
              
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">You Pay</span>
                  <span className="font-medium">{fiat?.symbol}{amount} {fiatCurrency}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Provider Fee ({selectedProvider?.fee}%)</span>
                  <span className="font-medium text-red-400">
                    -{fiat?.symbol}{((parseFloat(amount) || 0) * (selectedProvider?.fee || 0) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Network Fee</span>
                  <span className="font-medium text-red-400">-{fiat?.symbol}3.00</span>
                </div>
                <div className="border-t border-gray-700 pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-400">You Receive</span>
                    <span className="text-2xl font-bold text-green-400">
                      {calculateReceive()} {crypto?.code}
                    </span>
                  </div>
                  <div className="text-right text-sm text-gray-500 mt-1">
                    Rate: 1 {crypto?.code} ≈ {fiat?.symbol}
                    {crypto?.code === 'ETH' ? '3,500' : crypto?.code === 'BTC' ? '65,000' : '1.00'}
                  </div>
                </div>
              </div>

              <button
                onClick={handlePurchase}
                disabled={loading || !walletAddress}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    Continue to Payment
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-500">
                <Shield className="w-4 h-4" />
                <span>Secure SSL Encryption</span>
              </div>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <div className="bg-gray-800 rounded-xl p-6">
            <Clock className="w-8 h-8 text-blue-400 mb-3" />
            <h3 className="font-semibold mb-2">Fast Delivery</h3>
            <p className="text-sm text-gray-400">
              Most purchases complete within 10 minutes
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <Shield className="w-8 h-8 text-green-400 mb-3" />
            <h3 className="font-semibold mb-2">Secure Payment</h3>
            <p className="text-sm text-gray-400">
              PCI compliant payment processing
            </p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6">
            <CheckCircle2 className="w-8 h-8 text-purple-400 mb-3" />
            <h3 className="font-semibold mb-2">24/7 Support</h3>
            <p className="text-sm text-gray-400">
              Our team is here to help anytime
            </p>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-8 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-gray-300">
            <strong className="text-yellow-400">Important:</strong> Cryptocurrency purchases may take a few minutes to process. 
            Prices are locked for 10 minutes. By proceeding, you agree to our Terms of Service and Privacy Policy.
          </div>
        </div>
      </div>
    </div>
  );
}
