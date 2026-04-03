'use client';

import { useState } from 'react';
import { SwapForm } from '@/components/swap-form';
import { PriceChart } from '@/components/price-chart';
import { Shield, Zap, Lock } from 'lucide-react';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<'standard' | 'privacy'>('standard');

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Exchange Crypto <span className="gradient-text">Privately</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-12">
            Instant swaps with optional coin mixing. No KYC, no registration, 
            your keys - your coins.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-16">
            <div className="p-6 rounded-xl bg-dark-surface border border-white/5">
              <Shield className="w-8 h-8 text-primary-500 mx-auto mb-4" />
              <div className="text-2xl font-bold">3</div>
              <div className="text-gray-400">Privacy Levels</div>
            </div>
            <div className="p-6 rounded-xl bg-dark-surface border border-white/5">
              <Zap className="w-8 h-8 text-primary-500 mx-auto mb-4" />
              <div className="text-2xl font-bold">1500+</div>
              <div className="text-gray-400">Supported Coins</div>
            </div>
            <div className="p-6 rounded-xl bg-dark-surface border border-white/5">
              <Lock className="w-8 h-8 text-primary-500 mx-auto mb-4" />
              <div className="text-2xl font-bold">500+</div>
              <div className="text-gray-400">Max Anonymity Set</div>
            </div>
          </div>
        </div>
      </section>

      {/* Swap Section */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Swap Form */}
            <div>
              {/* Tabs */}
              <div className="flex gap-2 mb-6 p-1 bg-dark-surface rounded-xl">
                <button
                  onClick={() => setActiveTab('standard')}
                  className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'standard'
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Standard Swap
                </button>
                <button
                  onClick={() => setActiveTab('privacy')}
                  className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'privacy'
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  🔒 Privacy Swap
                </button>
              </div>

              {activeTab === 'privacy' && (
                <div className="mb-6 p-4 rounded-xl bg-primary-950/30 border border-primary-500/20">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-primary-400 mt-0.5" />
                    <div>
                      <h3 className="font-medium text-primary-100">Privacy Protection</h3>
                      <p className="text-sm text-primary-200/70 mt-1">
                        Your transaction will be mixed with others to break the on-chain link.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <SwapForm enablePrivacy={activeTab === 'privacy'} />
            </div>

            {/* Price Chart */}
            <div className="hidden lg:block">
              <PriceChart symbol="ETH" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
