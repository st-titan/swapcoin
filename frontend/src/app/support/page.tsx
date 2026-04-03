'use client';

import { useState } from 'react';
import { Search, MessageCircle, FileText, ChevronRight, Clock, Mail, Phone } from 'lucide-react';
import toast from 'react-hot-toast';

const faqCategories = [
  { id: 'getting-started', name: 'Getting Started', icon: '🚀' },
  { id: 'orders', name: 'Orders & Swaps', icon: '🔄' },
  { id: 'fees', name: 'Fees & Pricing', icon: '💰' },
  { id: 'security', name: 'Security', icon: '🔒' },
  { id: 'account', name: 'Account', icon: '👤' },
];

const faqs = [
  {
    id: 1,
    category: 'getting-started',
    question: 'How do I make my first swap?',
    answer: 'To make your first swap: 1) Connect your wallet, 2) Select the currencies you want to swap, 3) Enter the amount, 4) Review the quote, 5) Confirm the transaction.',
  },
  {
    id: 2,
    category: 'orders',
    question: 'How long does a swap take?',
    answer: 'Most swaps complete within 5-30 minutes depending on network congestion. Bitcoin transactions may take longer (30-60 minutes) due to block confirmation times.',
  },
  {
    id: 3,
    category: 'fees',
    question: 'What fees do you charge?',
    answer: 'We charge a 0.5% service fee plus network fees. The exact amount is shown in your quote before you confirm the swap.',
  },
  {
    id: 4,
    category: 'security',
    question: 'Is my crypto safe?',
    answer: 'Yes! We are a non-custodial exchange, meaning we never hold your funds. All swaps happen directly between your wallets.',
  },
  {
    id: 5,
    category: 'orders',
    question: 'What if my swap fails?',
    answer: 'If your swap fails, funds are automatically returned to your wallet. Contact support if you don\'t see them within 2 hours.',
  },
  {
    id: 6,
    category: 'account',
    question: 'Do I need to create an account?',
    answer: 'No account required! Just connect your wallet and start swapping. Optional registration is available for loyalty rewards.',
  },
];

export default function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [ticketForm, setTicketForm] = useState({
    email: '',
    subject: '',
    category: 'GENERAL',
    message: '',
    orderId: '',
  });
  const [showTicketForm, setShowTicketForm] = useState(false);

  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || faq.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Mock API call
      await new Promise(r => setTimeout(r, 1000));
      toast.success('Support ticket created! We\'ll respond within 24 hours.');
      setShowTicketForm(false);
      setTicketForm({ email: '', subject: '', category: 'GENERAL', message: '', orderId: '' });
    } catch (error) {
      toast.error('Failed to create ticket');
    }
  };

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Help Center
            </span>
          </h1>
          <p className="text-gray-400">Find answers or contact our support team</p>
        </div>

        {/* Search */}
        <div className="max-w-2xl mx-auto mb-10">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for answers..."
              className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-12 pr-4 py-4 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <button
            onClick={() => setShowTicketForm(true)}
            className="bg-gray-800 hover:bg-gray-700 rounded-xl p-6 text-left transition-all"
          >
            <MessageCircle className="w-8 h-8 text-blue-400 mb-3" />
            <h3 className="font-semibold mb-1">Create Ticket</h3>
            <p className="text-sm text-gray-400">Get help from our support team</p>
          </button>
          <button className="bg-gray-800 hover:bg-gray-700 rounded-xl p-6 text-left transition-all">
            <FileText className="w-8 h-8 text-green-400 mb-3" />
            <h3 className="font-semibold mb-1">Documentation</h3>
            <p className="text-sm text-gray-400">Browse our detailed guides</p>
          </button>
          <button className="bg-gray-800 hover:bg-gray-700 rounded-xl p-6 text-left transition-all">
            <Phone className="w-8 h-8 text-purple-400 mb-3" />
            <h3 className="font-semibold mb-1">Live Chat</h3>
            <p className="text-sm text-gray-400">Chat with us in real-time</p>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Categories */}
          <div className="lg:col-span-1">
            <h3 className="font-semibold mb-4">Categories</h3>
            <div className="space-y-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`w-full text-left px-4 py-3 rounded-xl transition-all ${
                  !selectedCategory ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                All Topics
              </button>
              {faqCategories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 ${
                    selectedCategory === cat.id ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <span>{cat.icon}</span>
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Contact Info */}
            <div className="mt-8 bg-gray-800 rounded-xl p-4">
              <h4 className="font-semibold mb-3">Contact Us</h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-gray-400">
                  <Mail className="w-4 h-4" />
                  support@swapcoin.io
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <Clock className="w-4 h-4" />
                  24/7 Support
                </div>
              </div>
            </div>
          </div>

          {/* FAQ List */}
          <div className="lg:col-span-3">
            <h2 className="text-xl font-semibold mb-4">
              {searchQuery ? `Search Results (${filteredFaqs.length})` : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-3">
              {filteredFaqs.map(faq => (
                <div
                  key={faq.id}
                  className="bg-gray-800 rounded-xl overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left"
                  >
                    <span className="font-medium">{faq.question}</span>
                    <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${
                      expandedFaq === faq.id ? 'rotate-90' : ''
                    }`} />
                  </button>
                  {expandedFaq === faq.id && (
                    <div className="px-6 pb-4 text-gray-300">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
              {filteredFaqs.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No results found. Try a different search term.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Ticket Form Modal */}
        {showTicketForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold mb-6">Create Support Ticket</h2>
              <form onSubmit={submitTicket} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Email</label>
                  <input
                    type="email"
                    value={ticketForm.email}
                    onChange={(e) => setTicketForm({...ticketForm, email: e.target.value})}
                    required
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Category</label>
                  <select
                    value={ticketForm.category}
                    onChange={(e) => setTicketForm({...ticketForm, category: e.target.value})}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="GENERAL">General Inquiry</option>
                    <option value="ORDER_ISSUE">Order Issue</option>
                    <option value="PAYMENT_ISSUE">Payment Issue</option>
                    <option value="TECHNICAL">Technical Support</option>
                    <option value="ACCOUNT">Account</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Subject</label>
                  <input
                    type="text"
                    value={ticketForm.subject}
                    onChange={(e) => setTicketForm({...ticketForm, subject: e.target.value})}
                    required
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Order ID (Optional)</label>
                  <input
                    type="text"
                    value={ticketForm.orderId}
                    onChange={(e) => setTicketForm({...ticketForm, orderId: e.target.value})}
                    placeholder="SWP-XXXXXXXX"
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Message</label>
                  <textarea
                    value={ticketForm.message}
                    onChange={(e) => setTicketForm({...ticketForm, message: e.target.value})}
                    required
                    rows={4}
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowTicketForm(false)}
                    className="flex-1 bg-gray-700 hover:bg-gray-600 py-3 rounded-xl font-medium transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 py-3 rounded-xl font-medium transition-all"
                  >
                    Submit Ticket
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
