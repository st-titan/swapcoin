'use client';

import { useState } from 'react';
import { Save, Shield, DollarSign, AlertTriangle, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface SystemConfig {
  mixingEnabled: boolean;
  tornadoEnabled: boolean;
  coinjoinEnabled: boolean;
  coinpartyEnabled: boolean;
  minMixingAmount: string;
  maxMixingAmount: string;
  serviceFee: string;
  maxSlippage: string;
  maintenanceMode: boolean;
}

export default function SettingsPage() {
  const [config, setConfig] = useState<SystemConfig>({
    mixingEnabled: true,
    tornadoEnabled: true,
    coinjoinEnabled: true,
    coinpartyEnabled: false,
    minMixingAmount: '100',
    maxMixingAmount: '100000',
    serviceFee: '0.5',
    maxSlippage: '1.0',
    maintenanceMode: false,
  });
  const [saving, setSaving] = useState(false);

  const saveSettings = async () => {
    setSaving(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      toast.success('Settings saved successfully!');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const ToggleSwitch = ({ 
    checked, 
    onChange, 
    label, 
    description 
  }: { 
    checked: boolean; 
    onChange: (v: boolean) => void; 
    label: string; 
    description?: string;
  }) => (
    <div className="flex items-center justify-between py-4">
      <div>
        <div className="font-medium">{label}</div>
        {description && <div className="text-sm text-gray-400 mt-1">{description}</div>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-14 h-8 rounded-full transition-all ${
          checked ? 'bg-green-500' : 'bg-gray-700'
        }`}
      >
        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${
          checked ? 'left-7' : 'left-1'
        }`} />
      </button>
    </div>
  );

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">System Settings</h1>
          <p className="text-gray-400 mt-1">Configure platform settings and features</p>
        </div>
        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-3 rounded-xl transition-all"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Mixing Settings */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Shield className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Privacy Mixing</h2>
              <p className="text-sm text-gray-400">Configure coin mixing features</p>
            </div>
          </div>

          <div className="space-y-2 divide-y divide-gray-800">
            <ToggleSwitch
              checked={config.mixingEnabled}
              onChange={(v) => setConfig({ ...config, mixingEnabled: v })}
              label="Enable Mixing"
              description="Master switch for all mixing functionality"
            />
            
            {config.mixingEnabled && (
              <>
                <ToggleSwitch
                  checked={config.tornadoEnabled}
                  onChange={(v) => setConfig({ ...config, tornadoEnabled: v })}
                  label="Tornado Cash"
                  description="zk-SNARKs based privacy protocol"
                />
                <ToggleSwitch
                  checked={config.coinjoinEnabled}
                  onChange={(v) => setConfig({ ...config, coinjoinEnabled: v })}
                  label="CoinJoin"
                  description="Bitcoin transaction mixing"
                />
                <ToggleSwitch
                  checked={config.coinpartyEnabled}
                  onChange={(v) => setConfig({ ...config, coinpartyEnabled: v })}
                  label="CoinParty"
                  description="SMPC-based mixing protocol"
                />
              </>
            )}
          </div>

          {config.mixingEnabled && (
            <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-800">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Min Amount (USD)</label>
                <input
                  type="number"
                  value={config.minMixingAmount}
                  onChange={(e) => setConfig({ ...config, minMixingAmount: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Max Amount (USD)</label>
                <input
                  type="number"
                  value={config.maxMixingAmount}
                  onChange={(e) => setConfig({ ...config, maxMixingAmount: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Fee Settings */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-green-500/20 rounded-xl">
              <DollarSign className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Fee Configuration</h2>
              <p className="text-sm text-gray-400">Set platform fees</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Service Fee (%)</label>
              <input
                type="number"
                step="0.1"
                value={config.serviceFee}
                onChange={(e) => setConfig({ ...config, serviceFee: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-green-500 focus:outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">Fee charged on all swaps</p>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">Max Slippage (%)</label>
              <input
                type="number"
                step="0.1"
                value={config.maxSlippage}
                onChange={(e) => setConfig({ ...config, maxSlippage: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-green-500 focus:outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">Maximum allowed price slippage</p>
            </div>
          </div>
        </div>

        {/* System Maintenance */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 lg:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-red-500/20 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">System Maintenance</h2>
              <p className="text-sm text-gray-400">Emergency controls</p>
            </div>
          </div>

          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
            <ToggleSwitch
              checked={config.maintenanceMode}
              onChange={(v) => setConfig({ ...config, maintenanceMode: v })}
              label="Maintenance Mode"
              description="Enable to show maintenance page to all users. Only admins can access the platform."
            />
          </div>

          {config.maintenanceMode && (
            <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-200">
                <strong>Warning:</strong> Maintenance mode will block all user access. Make sure to notify users in advance.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
