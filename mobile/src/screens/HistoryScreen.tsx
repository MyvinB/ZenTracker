import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert
} from 'react-native';
import { useFinance } from '../context/FinanceContext';
import { CategoryIcon } from '../components/CategoryIcon';
import * as Lucide from 'lucide-react-native';

interface HistoryScreenProps {
  onNavigate: (screen: string) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ onNavigate }) => {
  const { transactions, categories, deleteTransaction } = useFinance();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  // Filter transactions
  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch =
      tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.category_name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === null || tx.category_id === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleDelete = (id: number, merchant: string, amount: number) => {
    Alert.alert(
      'Delete Transaction',
      `Are you sure you want to delete the expense of $${amount} at "${merchant || 'Unknown'}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteTransaction(id);
            if (!success) {
              alert('Failed to delete transaction. Please check your connection.');
            }
          }
        }
      ]
    );
  };

  // Group transactions by date for header display
  const groupTransactionsByDate = (txList: typeof transactions) => {
    const groups: { [key: string]: typeof transactions } = {};
    txList.forEach((tx) => {
      if (!groups[tx.date]) {
        groups[tx.date] = [];
      }
      groups[tx.date].push(tx);
    });
    return groups;
  };

  const groupedTransactions = groupTransactionsByDate(filteredTransactions);
  const sortedDates = Object.keys(groupedTransactions).sort((a, b) => b.localeCompare(a));

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(val);
  };

  const formatDateHeader = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) {
      return 'Today';
    }
    if (dateStr === yesterday.toISOString().split('T')[0]) {
      return 'Yesterday';
    }

    return d.toLocaleDateString('default', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => onNavigate('dashboard')}>
          <Lucide.ChevronLeft color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction Log</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchWrapper}>
          <Lucide.Search color="#8E8E93" size={18} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search vendor or category..."
            placeholderTextColor="#48484A"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Lucide.X color="#8E8E93" size={18} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Horizontal Filter */}
      <View style={styles.filterSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <TouchableOpacity
            style={[
              styles.filterPill,
              selectedCategory === null && styles.activeFilterPill
            ]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={[
              styles.filterPillText,
              selectedCategory === null && styles.activeFilterPillText
            ]}>
              All
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.filterPill,
                  isSelected && { backgroundColor: `${cat.color}20`, borderColor: cat.color }
                ]}
                onPress={() => setSelectedCategory(isSelected ? null : cat.id)}
              >
                <Text style={[
                  styles.filterPillText,
                  isSelected && { color: cat.color, fontWeight: 'bold' }
                ]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Transactions List */}
      <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
        {sortedDates.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Lucide.Search color="#161F30" size={64} />
            <Text style={styles.emptyTitle}>No Transactions Found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search filters.</Text>
          </View>
        ) : (
          sortedDates.map((date) => (
            <View key={date} style={styles.dateGroup}>
              <Text style={styles.dateHeader}>{formatDateHeader(date)}</Text>
              {groupedTransactions[date].map((tx) => (
                <View key={tx.id} style={styles.txRow}>
                  <View style={[styles.txIconBox, { backgroundColor: `${tx.category_color}1A` }]}>
                    <CategoryIcon name={tx.category_icon} color={tx.category_color} size={20} />
                  </View>
                  <View style={styles.txInfo}>
                    <Text style={styles.txMerchant} numberOfLines={1}>
                      {tx.description || tx.category_name}
                    </Text>
                    <Text style={styles.txCategory}>{tx.category_name}</Text>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={styles.txAmount}>-{formatCurrency(tx.amount)}</Text>
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(tx.id, tx.description, tx.amount)}
                    >
                      <Lucide.Trash2 color="#FF3366" size={16} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ))
        )}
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#161F30',
    justifyContent: 'center',
    alignItems: 'center'
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginTop: 12,
    marginBottom: 8
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161F30',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#24344F',
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    marginLeft: 8,
    padding: 0
  },
  filterSection: {
    marginTop: 8,
    marginBottom: 16
  },
  filterScroll: {
    paddingHorizontal: 24
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#161F30',
    borderWidth: 1,
    borderColor: '#24344F',
    marginRight: 8,
    justifyContent: 'center'
  },
  activeFilterPill: {
    backgroundColor: '#00E575',
    borderColor: '#00E575'
  },
  filterPillText: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: '500'
  },
  activeFilterPillText: {
    color: '#0A0E17',
    fontWeight: 'bold'
  },
  listContainer: {
    paddingHorizontal: 24,
    paddingBottom: 60
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16
  },
  emptySubtitle: {
    color: '#8E8E93',
    fontSize: 14,
    marginTop: 6
  },
  dateGroup: {
    marginBottom: 20
  },
  dateHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10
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
  txCategory: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  txAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginRight: 12
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 51, 102, 0.1)',
    justifyContent: 'center',
    alignItems: 'center'
  }
});
