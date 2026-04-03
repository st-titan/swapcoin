import { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  Dimensions 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');

const tiers = [
  { name: 'MEMBER', points: 1, color: '#3b82f6', icon: '🔵' },
  { name: 'SILVER', points: 1000, color: '#9ca3af', icon: '⚪' },
  { name: 'GOLD', points: 5000, color: '#eab308', icon: '🟡' },
  { name: 'PLATINUM', points: 20000, color: '#06b6d4', icon: '🔷' },
  { name: 'DIAMOND', points: 50000, color: '#a855f7', icon: '💎' },
];

export default function LoyaltyScreen() {
  const [points, setPoints] = useState(5230);
  const [currentTier, setCurrentTier] = useState('GOLD');
  const tierInfo = tiers.find(t => t.name === currentTier);
  const nextTier = tiers[tiers.findIndex(t => t.name === currentTier) + 1];

  const progress = nextTier ? (points / nextTier.points) * 100 : 100;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Loyalty Rewards</Text>
        </View>

        {/* Points Card */}
        <View style={styles.pointsCard}>
          <View style={styles.pointsCircle}>
            <Svg width={120} height={120}>
              <Circle
                cx={60}
                cy={60}
                r={55}
                stroke="#1e293b"
                strokeWidth={8}
                fill="none"
              />
              <Circle
                cx={60}
                cy={60}
                r={55}
                stroke={tierInfo?.color || '#eab308'}
                strokeWidth={8}
                fill="none"
                strokeDasharray={`${2 * Math.PI * 55}`}
                strokeDashoffset={`${2 * Math.PI * 55 * (1 - progress / 100)}`}
                strokeLinecap="round"
              />
            </Svg>
            <View style={styles.pointsCenter}>
              <Text style={styles.tierIcon}>{tierInfo?.icon}</Text>
            </View>
          </View>
          
          <View style={styles.pointsInfo}>
            <Text style={styles.pointsValue}>{points.toLocaleString()}</Text>
            <Text style={styles.pointsLabel}>Points</Text>
            <Text style={styles.tierName}>{currentTier}</Text>
          </View>
        </View>

        {/* Progress */}
        {nextTier && (
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressText}>Progress to {nextTier.name}</Text>
              <Text style={styles.progressPercent}>{Math.floor(progress)}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: tierInfo?.color }]} />
            </View>
            <Text style={styles.pointsNeeded}>
              {(nextTier.points - points).toLocaleString()} more points needed
            </Text>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="cash-outline" size={24} color="#22c55e" />
            <Text style={styles.statValue}>$52.30</Text>
            <Text style={styles.statLabel}>Cashback</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="swap-horizontal-outline" size={24} color="#3b82f6" />
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>Swaps</Text>
          </View>
        </View>

        {/* Rewards */}
        <Text style={styles.sectionTitle}>Available Rewards</Text>
        <View style={styles.rewardsList}>
          {[
            { name: '5% Fee Discount', cost: 1000, icon: 'ticket-outline' },
            { name: '2x Cashback Boost', cost: 5000, icon: 'rocket-outline' },
            { name: 'VIP Support', cost: 3000, icon: 'headset-outline' },
          ].map((reward, i) => (
            <View key={i} style={styles.rewardCard}>
              <View style={styles.rewardLeft}>
                <View style={styles.rewardIcon}>
                  <Ionicons name={reward.icon as any} size={24} color="#a855f7" />
                </View>
                <View>
                  <Text style={styles.rewardName}>{reward.name}</Text>
                  <Text style={styles.rewardCost}>{reward.cost.toLocaleString()} points</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.redeemButton}>
                <Text style={styles.redeemText}>Redeem</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Tier Benefits */}
        <Text style={styles.sectionTitle}>Tier Benefits</Text>
        <View style={styles.benefitsCard}>
          {tiers.slice(1).map((tier, i) => (
            <View key={i} style={styles.benefitRow}>
              <Text style={styles.benefitIcon}>{tier.icon}</Text>
              <View style={styles.benefitInfo}>
                <Text style={[styles.benefitName, tier.name === currentTier && styles.activeBenefit]}>
                  {tier.name}
                </Text>
                <Text style={styles.benefitDesc}>{tier.points.toLocaleString()}+ points</Text>
              </View>
              {tier.name === currentTier && (
                <View style={styles.currentBadge}>
                  <Text style={styles.currentText}>Current</Text>
                </View>
              )}
            </View>
          ))}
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
  pointsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  pointsCircle: {
    position: 'relative',
    marginBottom: 16,
  },
  pointsCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierIcon: {
    fontSize: 48,
  },
  pointsInfo: {
    alignItems: 'center',
  },
  pointsValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#eab308',
  },
  pointsLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  tierName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  progressCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  progressText: {
    fontSize: 14,
    color: '#94a3b8',
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#0f172a',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  pointsNeeded: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  rewardsList: {
    marginBottom: 20,
  },
  rewardCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  rewardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rewardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(168, 85, 247, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  rewardCost: {
    fontSize: 14,
    color: '#eab308',
    marginTop: 2,
  },
  redeemButton: {
    backgroundColor: '#a855f7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  redeemText: {
    color: '#fff',
    fontWeight: '600',
  },
  benefitsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  benefitIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  benefitInfo: {
    flex: 1,
  },
  benefitName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94a3b8',
  },
  activeBenefit: {
    color: '#fff',
  },
  benefitDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  currentBadge: {
    backgroundColor: '#eab308',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  currentText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#000',
  },
});
