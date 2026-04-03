'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

const steps = [
  {
    title: 'Select your pair',
    description: 'Choose the cryptocurrency you want to send (e.g. ETH) and the one you want to receive (e.g. BTC).',
  },
  {
    title: 'Enter amount',
    description: 'Type the amount to exchange. You’ll see the estimated receive amount and fees in real time.',
  },
  {
    title: 'Enter recipient address',
    description: 'Paste the wallet address where you want to receive the swapped coins. Double-check the address and network.',
  },
  {
    title: 'Confirm and send',
    description: 'Review the details, then send your funds to the deposit address we show. Once the blockchain confirms your deposit, we complete the swap—usually within minutes.',
  },
];

export default function HowToPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </Link>

      <h1 className="text-3xl font-bold mb-2">How to swap crypto</h1>
      <p className="text-gray-400 mb-10">
        No signup, no KYC. Follow these steps to exchange in minutes.
      </p>

      <ol className="space-y-8">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-4">
            <span className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center font-bold text-white">
              {i + 1}
            </span>
            <div>
              <h2 className="text-xl font-semibold mb-2">{step.title}</h2>
              <p className="text-gray-400">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 p-6 rounded-2xl bg-dark-surface border border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold mb-1">Ready to swap?</h3>
          <p className="text-sm text-gray-400">Get a quote and create an order in under a minute.</p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-medium transition-colors"
        >
          Exchange now
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
