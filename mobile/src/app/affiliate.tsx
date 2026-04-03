import { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView,
  Share,
  Clipboard 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

interface AffiliateStats {
  code: string;
  referral_link: string;
  stats: {
    total_referrals: number;
    total_commission_usd: string;
    pending_commission_usd: string;
    current_tier: string;
    commission_rate: number;
  };
}

export default function AffiliateScreen() {
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAffiliateStats();
  }, []);

  const fetchAffiliateStats = async () => {
    try {
      const res = await fetch('/api/v1/affiliate/dashboard');
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Failed to load stats' });
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    if (stats?.referral_link) {
      Clipboard.setString(stats.referral_link);
      Toast.show({ type: 'success', text1: 'Link copied!' });
    }
  };

  const shareLink = async () => {
    if (stats?.referral_link) {
      try {
        await Share.share({
          message: `Join SwapCoin and get fee discounts! ${stats.referral_link}`,
        });
      } catch (error) {
        // User cancelled
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Refer & Earn</Text>
          <Text style={styles.subtitle}>
            Invite friends and earn up to 0.75% commission
          </Text>
        </View>

        {/* Referral Link Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your Referral Link</Text>
          <View style={styles.linkContainer}>
            <Text style={styles.linkText} numberOfLines={1}>
              {stats?.referral_link || 'Loading...'}
            </Text>
          </View>
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.button} onPress={copyLink}>
              <Ionicons name="copy-outline" size={20} color="#fff" />
              <Text style={styles.buttonText}>Copy</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.shareButton]} onPress={shareLink}>
              <Ionicons name="share-outline" size={20} color="#fff" />
              <Text style={styles.buttonText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="people-outline" size={24} color="#60a5fa" />
            <Text style={styles.statValue}>{stats?.stats.total_referrals || 0}</Text>
            <Text style={styles.statLabel}>Referrals</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="cash-outline" size={24} color="#4ade80" />
            <Text style={[styles.statValue, styles.greenText]}>
              ${parseFloat(stats?.stats.total_commission_usd || '0').toFixed(2)}
            </Text>
            <Text style={styles.statLabel}>Total Earned</Text>
          </View>
        </View>

        {/* Tier Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current Tier</Text>
          <View style={[styles.tierBadge, { backgroundColor: getTierColor(stats?.stats.current_tier) }]}>
            <Text style={styles.tierText}>{stats?.stats.current_tier || 'BRONZE'}</Text>
          </View>
          <Text style={styles.commissionRate}>
            {(stats?.stats.commission_rate || 0) * 100}% Commission Rate
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getTierColor(tier?: string): string {
  switch (tier) {
    case 'SILVER': return '#9ca3af';
    case 'GOLD': return '#fbbf24';
    case 'PLATINUM': return '#22d3ee';
    case 'DIAMOND': return '#c084fc';
    default: return '#b45309';
  }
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
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  linkContainer: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  linkText: {
    fontSize: 14,
    color: '#94a3b8',
    fontFamily: 'monospace',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareButton: {
    backgroundColor: '#10b981',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginVertical: 8,
  },
  greenText: {
    color: '#4ade80',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  tierBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
  },
  tierText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  commissionRate: {
    fontSize: 14,
    color: '#94a3b8',
  },
});
