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

const chains = [
  { id: 'ethereum', name: 'Ethereum', icon: '🔷' },
  { id: 'bsc', name: 'BSC', icon: '🟡' },
  { id: 'polygon', name: 'Polygon', icon: '🟣' },
  { id: 'arbitrum', name: 'Arbitrum', icon: '🔵' },
];

export default function BridgeScreen() {
  const [fromChain, setFromChain] = useState('ethereum');
  const [toChain, setToChain] = useState('polygon');
  const [amount, setAmount] = useState('');
  const [showQuote, setShowQuote] = useState(false);

  const fromChainInfo = chains.find(c => c.id === fromChain);
  const toChainInfo = chains.find(c => c.id === toChain);

  const getQuote = () => {
    if (!amount) {
      Toast.show({ type: 'error', text1: 'Please enter amount' });
      return;
    }
    setShowQuote(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>Cross-Chain Bridge</Text>
          <Text style={styles.subtitle}>Transfer assets across chains</Text>
        </View>

        {/* Chain Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>From</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chainScroll}>
            {chains.map(chain => (
              <TouchableOpacity
                key={chain.id}
                style={[styles.chainButton, fromChain === chain.id && styles.chainButtonActive]}
                onPress={() => setFromChain(chain.id)}
              >
                <Text style={styles.chainIcon}>{chain.icon}</Text>
                <Text style={[styles.chainName, fromChain === chain.id && styles.chainNameActive]}>
                  {chain.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.divider}>
            <TouchableOpacity style={styles.swapIcon}>
              <Ionicons name="swap-vertical" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>To</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chainScroll}>
            {chains.map(chain => (
              <TouchableOpacity
                key={chain.id}
                style={[styles.chainButton, toChain === chain.id && styles.chainButtonActive, fromChain === chain.id && styles.chainButtonDisabled]}
                onPress={() => fromChain !== chain.id && setToChain(chain.id)}
                disabled={fromChain === chain.id}
              >
                <Text style={[styles.chainIcon, fromChain === chain.id && styles.chainIconDisabled]}>
                  {chain.icon}
                </Text>
                <Text style={[styles.chainName, toChain === chain.id && styles.chainNameActive, fromChain === chain.id && styles.chainNameDisabled]}>
                  {chain.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Amount Input */}
        <View style={styles.card}>
          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.0"
            placeholderTextColor="#64748b"
          />
          <Text style={styles.balanceText}>Balance: 1.5 ETH</Text>
        </View>

        {/* Get Quote Button */}
        <TouchableOpacity style={styles.quoteButton} onPress={getQuote}>
          <Text style={styles.quoteButtonText}>Get Bridge Quote</Text>
        </TouchableOpacity>

        {/* Quote Result */}
        {showQuote && (
          <View style={styles.quoteCard}>
            <Text style={styles.quoteTitle}>Bridge Quote</Text>
            
            <View style={styles.routeContainer}>
              <View style={styles.chainInfo}>
                <Text style={styles.chainEmoji}>{fromChainInfo?.icon}</Text>
                <Text style={styles.chainLabel}>{fromChainInfo?.name}</Text>
              </View>
              <View style={styles.arrow}>
                <Ionicons name="arrow-forward" size={24} color="#3b82f6" />
                <Text style={styles.providerText}>LayerZero</Text>
              </View>
              <View style={styles.chainInfo}>
                <Text style={styles.chainEmoji}>{toChainInfo?.icon}</Text>
                <Text style={styles.chainLabel}>{toChainInfo?.name}</Text>
              </View>
            </View>

            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Bridge Fee</Text>
              <Text style={styles.feeValue}>$2.50</Text>
            </View>
            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Gas Fee</Text>
              <Text style={styles.feeValue}>$5.00</Text>
            </View>
            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Estimated Time</Text>
              <Text style={styles.feeValue}>~15 min</Text>
            </View>

            <TouchableOpacity style={styles.confirmButton}>
              <Text style={styles.confirmText}>Confirm Transfer</Text>
            </TouchableOpacity>
          </View>
        )}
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
    marginBottom: 24,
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
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
    marginBottom: 12,
  },
  chainScroll: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  chainButton: {
    alignItems: 'center',
    padding: 12,
    marginRight: 12,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    minWidth: 80,
  },
  chainButtonActive: {
    backgroundColor: '#3b82f6',
  },
  chainButtonDisabled: {
    opacity: 0.3,
  },
  chainIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  chainIconDisabled: {
    opacity: 0.5,
  },
  chainName: {
    fontSize: 12,
    color: '#94a3b8',
  },
  chainNameActive: {
    color: '#fff',
    fontWeight: '600',
  },
  chainNameDisabled: {
    color: '#64748b',
  },
  divider: {
    alignItems: 'center',
    marginVertical: 16,
  },
  swapIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  balanceText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
  },
  quoteButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  quoteButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  quoteCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  quoteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  routeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  chainInfo: {
    alignItems: 'center',
  },
  chainEmoji: {
    fontSize: 36,
    marginBottom: 4,
  },
  chainLabel: {
    fontSize: 12,
    color: '#94a3b8',
  },
  arrow: {
    alignItems: 'center',
    flex: 1,
  },
  providerText: {
    fontSize: 10,
    color: '#3b82f6',
    marginTop: 4,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  feeLabel: {
    fontSize: 14,
    color: '#94a3b8',
  },
  feeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  confirmButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  confirmText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
