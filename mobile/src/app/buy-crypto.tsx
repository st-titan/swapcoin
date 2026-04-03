import { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

const fiatOptions = [
  { code: 'USD', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', flag: '🇬🇧' },
];

const cryptoOptions = [
  { code: 'ETH', name: 'Ethereum', icon: '🔷' },
  { code: 'BTC', name: 'Bitcoin', icon: '🟠' },
  { code: 'USDC', name: 'USD Coin', icon: '💲' },
];

export default function BuyCryptoScreen() {
  const [fiat, setFiat] = useState('USD');
  const [crypto, setCrypto] = useState('ETH');
  const [amount, setAmount] = useState('100');
  const [address, setAddress] = useState('');
  const [provider, setProvider] = useState('moonpay');

  const fiatInfo = fiatOptions.find(f => f.code === fiat);
  const cryptoInfo = cryptoOptions.find(c => c.code === crypto);
  const fee = 4.5;
  const networkFee = 3;
  
  const calculateReceive = () => {
    const amt = parseFloat(amount) || 0;
    const totalFee = amt * fee / 100 + networkFee;
    const net = amt - totalFee;
    const price = crypto === 'ETH' ? 3500 : crypto === 'BTC' ? 65000 : 1;
    return (net / price).toFixed(6);
  };

  const handleBuy = () => {
    if (!address) {
      Toast.show({ type: 'error', text1: 'Please enter wallet address' });
      return;
    }
    Toast.show({ type: 'success', text1: 'Redirecting to payment...' });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Buy Crypto</Text>
          <Text style={styles.subtitle}>Purchase with card or bank</Text>
        </View>

        {/* Currency Selection */}
        <View style={styles.card}>
          <Text style={styles.label}>You Pay</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.currencyScroll}>
            {fiatOptions.map(f => (
              <TouchableOpacity
                key={f.code}
                style={[styles.currencyChip, fiat === f.code && styles.currencyChipActive]}
                onPress={() => setFiat(f.code)}
              >
                <Text style={styles.flag}>{f.flag}</Text>
                <Text style={[styles.currencyCode, fiat === f.code && styles.currencyCodeActive]}>
                  {f.code}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.label, { marginTop: 16 }]}>You Receive</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.currencyScroll}>
            {cryptoOptions.map(c => (
              <TouchableOpacity
                key={c.code}
                style={[styles.cryptoChip, crypto === c.code && styles.cryptoChipActive]}
                onPress={() => setCrypto(c.code)}
              >
                <Text style={styles.cryptoIcon}>{c.icon}</Text>
                <Text style={[styles.cryptoCode, crypto === c.code && styles.cryptoCodeActive]}>
                  {c.code}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Amount */}
        <View style={styles.card}>
          <Text style={styles.label}>Amount ({fiatInfo?.code})</Text>
          <View style={styles.amountInputContainer}>
            <Text style={styles.symbol}>{fiatInfo?.symbol}</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.quickAmounts}>
            {['50', '100', '250', '500'].map(amt => (
              <TouchableOpacity
                key={amt}
                style={[styles.quickBtn, amount === amt && styles.quickBtnActive]}
                onPress={() => setAmount(amt)}
              >
                <Text style={[styles.quickText, amount === amt && styles.quickTextActive]}>
                  {fiatInfo?.symbol}{amt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Wallet Address */}
        <View style={styles.card}>
          <Text style={styles.label}>Wallet Address</Text>
          <TextInput
            style={styles.addressInput}
            value={address}
            onChangeText={setAddress}
            placeholder={`Enter ${crypto} address`}
            placeholderTextColor="#64748b"
            multiline
          />
        </View>

        {/* Provider */}
        <View style={styles.card}>
          <Text style={styles.label}>Payment Provider</Text>
          <TouchableOpacity
            style={[styles.providerBtn, provider === 'moonpay' && styles.providerBtnActive]}
            onPress={() => setProvider('moonpay')}
          >
            <View style={styles.providerLeft}>
              <Text style={styles.providerIcon}>🌙</Text>
              <View>
                <Text style={styles.providerName}>MoonPay</Text>
                <Text style={styles.providerDesc}>Card, Bank Transfer</Text>
              </View>
            </View>
            <Text style={styles.feeText}>{fee}% fee</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.providerBtn, provider === 'transak' && styles.providerBtnActive]}
            onPress={() => setProvider('transak')}
          >
            <View style={styles.providerLeft}>
              <Text style={styles.providerIcon}>🔄</Text>
              <View>
                <Text style={styles.providerName}>Transak</Text>
                <Text style={styles.providerDesc}>Card, Apple Pay</Text>
              </View>
            </View>
            <Text style={styles.feeText}>3.9% fee</Text>
          </TouchableOpacity>
        </View>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Order Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>You Pay</Text>
            <Text style={styles.summaryValue}>{fiatInfo?.symbol}{amount}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Provider Fee</Text>
            <Text style={styles.summaryFee}>-{fiatInfo?.symbol}{((parseFloat(amount) || 0) * fee / 100).toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Network Fee</Text>
            <Text style={styles.summaryFee}>-{fiatInfo?.symbol}{networkFee}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>You Receive</Text>
            <Text style={styles.receiveValue}>{calculateReceive()} {crypto}</Text>
          </View>
        </View>

        {/* Buy Button */}
        <TouchableOpacity style={styles.buyButton} onPress={handleBuy}>
          <Ionicons name="card-outline" size={20} color="#fff" />
          <Text style={styles.buyText}>Continue to Payment</Text>
        </TouchableOpacity>

        {/* Security Note */}
        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark" size={16} color="#22c55e" />
          <Text style={styles.securityText}>Secure SSL Encryption</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollView: {
    padding: 16,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 12,
  },
  currencyScroll: {
    flexDirection: 'row',
  },
  currencyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
  },
  currencyChipActive: {
    backgroundColor: '#22c55e',
  },
  flag: {
    fontSize: 20,
    marginRight: 8,
  },
  currencyCode: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
  },
  currencyCodeActive: {
    color: '#fff',
  },
  cryptoChip: {
    alignItems: 'center',
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 12,
    marginRight: 10,
    minWidth: 70,
  },
  cryptoChipActive: {
    backgroundColor: '#3b82f6',
  },
  cryptoIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  cryptoCode: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  cryptoCodeActive: {
    color: '#fff',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
  },
  symbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#94a3b8',
    marginRight: 12,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  quickBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  quickBtnActive: {
    backgroundColor: '#3b82f6',
  },
  quickText: {
    fontSize: 14,
    color: '#94a3b8',
  },
  quickTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  addressInput: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    color: '#fff',
    fontFamily: 'monospace',
    minHeight: 80,
  },
  providerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  providerBtnActive: {
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  providerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  providerIcon: {
    fontSize: 28,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  providerDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  feeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f59e0b',
  },
  summaryCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#94a3b8',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  summaryFee: {
    fontSize: 14,
    color: '#ef4444',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  receiveValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#22c55e',
  },
  buyButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  buyText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 20,
  },
  securityText: {
    fontSize: 12,
    color: '#64748b',
  },
});
