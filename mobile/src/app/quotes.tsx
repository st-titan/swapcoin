import { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  ActivityIndicator,
  TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

interface Quote {
  provider: string;
  to_amount: string;
  exchange_rate: string;
  service_fee: string;
  network_fee: string;
}

export default function QuotesScreen() {
  const [fromCurrency, setFromCurrency] = useState('ETH');
  const [toCurrency, setToCurrency] = useState('BTC');
  const [amount, setAmount] = useState('1');
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchQuotes = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/v1/quotes/compare?from_currency=${fromCurrency}&to_currency=${toCurrency}&amount=${amount}`
      );
      const data = await res.json();
      if (data.success) {
        setQuotes(data.data.quotes);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Failed to fetch quotes' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case '1inch': return '🔵';
      case '0x': return '🟣';
      case 'ParaSwap': return '🟢';
      default: return '🔷';
    }
  };

  const bestQuote = quotes.length > 0 
    ? quotes.reduce((best, current) => 
        parseFloat(current.to_amount) > parseFloat(best.to_amount) ? current : best
      )
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Compare Prices</Text>
          <Text style={styles.subtitle}>Find the best rates</Text>
        </View>

        {/* Input Card */}
        <View style={styles.card}>
          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>From</Text>
              <TouchableOpacity style={styles.currencySelect}>
                <Text style={styles.currencyText}>{fromCurrency}</Text>
                <Ionicons name="chevron-down" size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.swapButton}>
              <Ionicons name="swap-horizontal" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>To</Text>
              <TouchableOpacity style={styles.currencySelect}>
                <Text style={styles.currencyText}>{toCurrency}</Text>
                <Ionicons name="chevron-down" size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.amountContainer}>
            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.0"
              placeholderTextColor="#64748b"
            />
          </View>

          <TouchableOpacity 
            style={styles.getQuotesButton}
            onPress={fetchQuotes}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Get Quotes</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Best Quote */}
        {bestQuote && (
          <View style={[styles.card, styles.bestCard]}>
            <View style={styles.bestBadge}>
              <Ionicons name="trophy" size={16} color="#fbbf24" />
              <Text style={styles.bestText}>Best Price</Text>
            </View>
            <View style={styles.quoteHeader}>
              <Text style={styles.providerIcon}>{getProviderIcon(bestQuote.provider)}</Text>
              <Text style={styles.providerName}>{bestQuote.provider}</Text>
            </View>
            <Text style={styles.bestAmount}>
              {parseFloat(bestQuote.to_amount).toFixed(6)} {toCurrency}
            </Text>
            <Text style={styles.rateText}>
              1 {fromCurrency} = {parseFloat(bestQuote.exchange_rate).toFixed(6)} {toCurrency}
            </Text>
          </View>
        )}

        {/* All Quotes */}
        <Text style={styles.sectionTitle}>All Quotes</Text>
        {quotes.map((quote, index) => {
          const isBest = quote === bestQuote;
          return (
            <View key={index} style={[styles.quoteCard, isBest && styles.bestQuoteCard]}>
              <View style={styles.quoteRow}>
                <View style={styles.quoteLeft}>
                  <Text style={styles.providerIcon}>{getProviderIcon(quote.provider)}</Text>
                  <View>
                    <Text style={styles.quoteProvider}>{quote.provider}</Text>
                    {isBest && (
                      <View style={styles.bestTag}>
                        <Text style={styles.bestTagText}>Best</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.quoteRight}>
                  <Text style={[styles.quoteAmount, isBest && styles.bestAmountText]}>
                    {parseFloat(quote.to_amount).toFixed(6)}
                  </Text>
                  <Text style={styles.quoteFee}>
                    Fee: ${(parseFloat(quote.service_fee) + parseFloat(quote.network_fee)).toFixed(2)}
                  </Text>
                </View>
              </View>
              <TouchableOpacity style={styles.selectButton}>
                <Text style={styles.selectText}>Select</Text>
              </TouchableOpacity>
            </View>
          );
        })}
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
  bestCard: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: '#22c55e',
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  inputGroup: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
  },
  currencySelect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
  },
  currencyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  swapButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 12,
  },
  amountContainer: {
    marginBottom: 16,
  },
  amountInput: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  getQuotesButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  bestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  bestText: {
    color: '#fbbf24',
    fontWeight: '600',
  },
  quoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  providerIcon: {
    fontSize: 24,
  },
  providerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  bestAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#22c55e',
  },
  rateText: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  quoteCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  bestQuoteCard: {
    backgroundColor: 'rgba(34, 197, 94, 0.05)',
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  quoteLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quoteProvider: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  bestTag: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  bestTagText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  quoteRight: {
    alignItems: 'flex-end',
  },
  quoteAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  bestAmountText: {
    color: '#22c55e',
  },
  quoteFee: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  selectButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  selectText: {
    color: '#fff',
    fontWeight: '600',
  },
});
