import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  SafeAreaView
} from 'react-native';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import { CategoryIcon } from '../components/CategoryIcon';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as Lucide from 'lucide-react-native';

const { width } = Dimensions.get('window');

interface DashboardScreenProps {
  onNavigate: (screen: string) => void;
  onOpenReceiptScan: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigate, onOpenReceiptScan }) => {
  const { user } = useAuth();
  const { transactions, monthlyLimit, isLoading } = useFinance();

  // Helper date calculations
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0-indexed
  const dayOfMonth = today.getDate();

  // Get total days in current month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthName = today.toLocaleString('default', { month: 'long' });

  // Calculate current month's expenses
  const currentMonthTransactions = transactions.filter(t => {
    const txDate = new Date(t.date);
    return txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth;
  });

  const totalSpentThisMonth = currentMonthTransactions.reduce((sum, t) => sum + t.amount, 0);
  const isPlainTracking = monthlyLimit === 0;
  const remainingBudget = isPlainTracking ? 0 : Math.max(0, monthlyLimit - totalSpentThisMonth);

  // Daily Allowance Calorie-Style Velocity Tracker
  const dailyAllowance = isPlainTracking ? 0 : monthlyLimit / daysInMonth;
  const targetSpentToDate = dailyAllowance * dayOfMonth;
  const pacingDifference = targetSpentToDate - totalSpentThisMonth; // Positive is good (ahead), Negative is bad (over budget)

  // Calculations for today's specific spending
  const todayStr = today.toISOString().split('T')[0];
  const spentToday = transactions
    .filter(t => t.date === todayStr)
    .reduce((sum, t) => sum + t.amount, 0);
  const remainingToday = isPlainTracking ? 0 : Math.max(0, dailyAllowance - spentToday);

  // SVG circular progress parameters
  const ringSize = 180;
  const strokeWidth = 14;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = isPlainTracking ? 0 : Math.min(1, totalSpentThisMonth / (monthlyLimit || 1));
  const strokeDashoffset = circumference - percentage * circumference;

  // Format currency helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerWelcome}>Hello,</Text>
          <Text style={styles.headerUser}>{user?.email.split('@')[0] || 'User'}</Text>
        </View>
        <TouchableOpacity style={styles.syncBtn} onPress={() => onNavigate('settings')}>
          <Lucide.RefreshCw color="#00E575" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Progress Ring Card */}
        <View style={styles.ringCard}>
          <View style={styles.ringContainer}>
            <Svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
              <Defs>
                <LinearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#00E575" />
                  <Stop offset="100%" stopColor="#00B2FE" />
                </LinearGradient>
                <LinearGradient id="warningGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FFCC00" />
                  <Stop offset="100%" stopColor="#FF7A00" />
                </LinearGradient>
                <LinearGradient id="dangerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FF3366" />
                  <Stop offset="100%" stopColor="#FF0040" />
                </LinearGradient>
              </Defs>
              {/* Background Circle */}
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke="#1B293F"
                strokeWidth={strokeWidth}
                fill="none"
              />
              {/* Progress Circle */}
              {!isPlainTracking && (
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={
                    percentage > 0.9
                      ? 'url(#dangerGrad)'
                      : percentage > 0.75
                      ? 'url(#warningGrad)'
                      : 'url(#progressGrad)'
                  }
                  strokeWidth={strokeWidth}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                  transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                />
              )}
            </Svg>

            {/* Centered Ring Text */}
            <View style={styles.ringTextContainer}>
              <Text style={styles.remainingVal}>
                {isPlainTracking ? formatCurrency(totalSpentThisMonth) : formatCurrency(remainingBudget)}
              </Text>
              <Text style={styles.remainingLabel}>
                {isPlainTracking ? 'Spent this Month' : 'Remaining'}
              </Text>
            </View>
          </View>

          <View style={styles.ringCardStats}>
            {isPlainTracking ? (
              <>
                <View style={styles.statCol}>
                  <Text style={styles.statLabel}>Daily Average</Text>
                  <Text style={styles.statVal}>
                    {formatCurrency(totalSpentThisMonth / (dayOfMonth || 1))}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statCol}>
                  <Text style={styles.statLabel}>Transactions</Text>
                  <Text style={styles.statVal}>
                    {currentMonthTransactions.length}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.statCol}>
                  <Text style={styles.statLabel}>Monthly Budget</Text>
                  <Text style={styles.statVal}>{formatCurrency(monthlyLimit)}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statCol}>
                  <Text style={styles.statLabel}>Spent so far</Text>
                  <Text style={[styles.statVal, { color: percentage > 0.9 ? '#FF3366' : '#FFFFFF' }]}>
                    {formatCurrency(totalSpentThisMonth)}
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Velocity / Pacing Card OR Setup Budget Card */}
        {isPlainTracking ? (
          <View style={styles.setupBudgetCard}>
            <View style={styles.setupBudgetHeader}>
              <Lucide.Info color="#00E575" size={20} />
              <Text style={styles.setupBudgetTitle}>Plain Tracking Mode</Text>
            </View>
            <Text style={styles.setupBudgetDesc}>
              You are currently using plain tracking. Set a monthly budget later to track your daily allowance and spending pacing.
            </Text>
            <TouchableOpacity style={styles.setupBudgetBtn} onPress={() => onNavigate('settings')}>
              <Text style={styles.setupBudgetBtnText}>Set Monthly Budget</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.velocityCard}>
            <View style={styles.velocityHeader}>
              <View style={styles.velocityTitleIcon}>
                <Lucide.Zap color="#FFCC00" size={20} />
                <Text style={styles.velocityTitle}>Spending Pacing</Text>
              </View>
              <Text style={styles.monthDisplay}>{monthName} {dayOfMonth}/{daysInMonth}</Text>
            </View>

            {/* Calorie Stats */}
            <View style={styles.paceStatRow}>
              <View style={styles.paceCol}>
                <Text style={styles.paceLabel}>Daily Allowance</Text>
                <Text style={styles.paceVal}>{formatCurrency(dailyAllowance)}/day</Text>
              </View>
              <View style={styles.paceCol}>
                <Text style={styles.paceLabel}>Today's Remaining</Text>
                <Text style={[styles.paceVal, { color: remainingToday > 0 ? '#00E575' : '#FF3366' }]}>
                  {formatCurrency(remainingToday)}
                </Text>
              </View>
            </View>

            {/* Burn rate bar indicator */}
            <View style={styles.paceIndicator}>
              <View style={styles.paceBarBackground}>
                <View
                  style={[
                    styles.paceBarFill,
                    {
                      width: `${Math.min(100, (totalSpentThisMonth / (targetSpentToDate || 1)) * 100)}%`,
                      backgroundColor: pacingDifference >= 0 ? '#00E575' : '#FF3366'
                    }
                  ]}
                />
              </View>
              <View style={styles.paceLabels}>
                <Text style={styles.paceLabelText}>Start</Text>
                <Text style={styles.paceLabelText}>Today Target</Text>
                <Text style={styles.paceLabelText}>Limit</Text>
              </View>
            </View>

            {/* Status text */}
            <View style={[styles.paceStatusBox, { backgroundColor: pacingDifference >= 0 ? 'rgba(0,229,117,0.1)' : 'rgba(255,51,102,0.1)' }]}>
              <Lucide.Activity color={pacingDifference >= 0 ? '#00E575' : '#FF3366'} size={18} />
              <Text style={[styles.paceStatusText, { color: pacingDifference >= 0 ? '#00E575' : '#FF3366' }]}>
                {pacingDifference >= 0
                  ? `${formatCurrency(pacingDifference)} ahead of your spending target!`
                  : `${formatCurrency(Math.abs(pacingDifference))} over budget for today. Slow down!`
                }
              </Text>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FF7A00' }]} onPress={onOpenReceiptScan}>
            <Lucide.Camera color="#FFFFFF" size={24} />
            <Text style={styles.actionBtnText}>Scan Bill</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#00E575' }]} onPress={() => onNavigate('add')}>
            <Lucide.Plus color="#0A0E17" size={24} />
            <Text style={[styles.actionBtnText, { color: '#0A0E17' }]}>Log Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions Section */}
        <View style={styles.recentContainer}>
          <View style={styles.recentHeader}>
            <Text style={styles.sectionTitle}>Recent Spending</Text>
            <TouchableOpacity onPress={() => onNavigate('history')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Lucide.Wallet color="#24344F" size={48} />
              <Text style={styles.emptyText}>No spending logged this month.</Text>
            </View>
          ) : (
            transactions.slice(0, 3).map((item) => (
              <View key={item.id} style={styles.txRow}>
                <View style={[styles.txIconBox, { backgroundColor: `${item.category_color}1A` }]}>
                  <CategoryIcon name={item.category_icon} color={item.category_color} size={20} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txMerchant} numberOfLines={1}>{item.description || item.category_name}</Text>
                  <Text style={styles.txDate}>{item.date}</Text>
                </View>
                <Text style={styles.txAmount}>-{formatCurrency(item.amount)}</Text>
              </View>
            ))
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E17'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8
  },
  headerWelcome: {
    fontSize: 14,
    color: '#8E8E93'
  },
  headerUser: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'capitalize'
  },
  syncBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#161F30',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#24344F'
  },
  scrollContainer: {
    padding: 24,
    paddingBottom: 100
  },
  ringCard: {
    backgroundColor: '#161F30',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  ringContainer: {
    width: 180,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative'
  },
  ringTextContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center'
  },
  remainingVal: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  remainingLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2
  },
  ringCardStats: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 20,
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#24344F',
    paddingTop: 20
  },
  statCol: {
    alignItems: 'center'
  },
  statLabel: {
    fontSize: 11,
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4
  },
  statVal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  divider: {
    width: 1,
    height: '100%',
    backgroundColor: '#24344F'
  },
  velocityCard: {
    backgroundColor: '#161F30',
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  velocityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  velocityTitleIcon: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  velocityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 8
  },
  monthDisplay: {
    fontSize: 12,
    color: '#FFCC00',
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  paceStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  paceCol: {
    flex: 1
  },
  paceLabel: {
    fontSize: 11,
    color: '#8E8E93',
    marginBottom: 4
  },
  paceVal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  paceIndicator: {
    marginBottom: 16
  },
  paceBarBackground: {
    height: 8,
    backgroundColor: '#0A0E17',
    borderRadius: 4,
    overflow: 'hidden'
  },
  paceBarFill: {
    height: '100%',
    borderRadius: 4
  },
  paceLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6
  },
  paceLabelText: {
    fontSize: 10,
    color: '#48484A'
  },
  paceStatusBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 14,
    alignItems: 'center'
  },
  paceStatusText: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 8,
    flex: 1
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    marginLeft: 8
  },
  recentContainer: {
    marginBottom: 20
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  viewAllText: {
    fontSize: 14,
    color: '#00E575',
    fontWeight: '500'
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    backgroundColor: '#161F30',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#24344F',
    borderStyle: 'dashed'
  },
  emptyText: {
    color: '#8E8E93',
    fontSize: 14,
    marginTop: 10
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161F30',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  txIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  txInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center'
  },
  txMerchant: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  txDate: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2
  },
  txAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  setupBudgetCard: {
    backgroundColor: '#161F30',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  setupBudgetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  setupBudgetTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00E575',
    marginLeft: 8
  },
  setupBudgetDesc: {
    fontSize: 14,
    color: '#8E8E93',
    lineHeight: 20,
    marginBottom: 16
  },
  setupBudgetBtn: {
    backgroundColor: 'rgba(0, 229, 117, 0.1)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00E575'
  },
  setupBudgetBtnText: {
    color: '#00E575',
    fontSize: 14,
    fontWeight: 'bold'
  }
});
