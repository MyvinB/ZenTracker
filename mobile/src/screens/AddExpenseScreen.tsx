import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import { useFinance } from '../context/FinanceContext';
import { CategoryIcon } from '../components/CategoryIcon';
import * as Lucide from 'lucide-react-native';

interface AddExpenseScreenProps {
  onNavigate: (screen: string) => void;
}

export const AddExpenseScreen: React.FC<AddExpenseScreenProps> = ({ onNavigate }) => {
  const { categories, addTransaction } = useFinance();
  const [amountStr, setAmountStr] = useState<string>('0');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(
    categories.length > 0 ? categories[0].id : null
  );
  const [description, setDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Keypad actions
  const handleKeyPress = (val: string) => {
    if (val === 'C') {
      setAmountStr('0');
      return;
    }
    if (val === '⌫') {
      if (amountStr.length <= 1) {
        setAmountStr('0');
      } else {
        setAmountStr(amountStr.slice(0, -1));
      }
      return;
    }
    if (val === '.') {
      if (amountStr.includes('.')) return;
      setAmountStr(prev => prev + '.');
      return;
    }
    // Prevent starting with multiple zeros
    if (amountStr === '0' && val === '0') return;
    
    // Replace default zero
    if (amountStr === '0') {
      setAmountStr(val);
    } else {
      // Limit decimal digits to 2
      const parts = amountStr.split('.');
      if (parts[1] && parts[1].length >= 2) return;
      setAmountStr(prev => prev + val);
    }
  };

  const handleSave = async () => {
    const amountVal = parseFloat(amountStr);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    if (!selectedCategory) {
      alert('Please select a category');
      return;
    }

    setIsSubmitting(true);
    const todayStr = new Date().toISOString().split('T')[0];

    const success = await addTransaction(
      amountVal,
      selectedCategory,
      description.trim(),
      todayStr
    );

    setIsSubmitting(false);

    if (success) {
      // Reset form and head back to dashboard
      setAmountStr('0');
      setDescription('');
      onNavigate('dashboard');
    } else {
      alert('Failed to log expense. Check your connection.');
    }
  };

  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['.', '0', '⌫']
  ];

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => onNavigate('dashboard')}>
            <Lucide.ChevronLeft color="#FFFFFF" size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Log Expense</Text>
          <TouchableOpacity style={styles.clearBtn} onPress={() => handleKeyPress('C')}>
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          {/* Amount Display */}
          <View style={styles.amountDisplayContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <Text style={styles.amountText}>{amountStr}</Text>
          </View>

          {/* Optional Description Input */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.descriptionInput}
              placeholder="Add Note (e.g. Lunch with team, Fuel)"
              placeholderTextColor="#48484A"
              value={description}
              onChangeText={setDescription}
              maxLength={40}
            />
          </View>

          {/* Category Selector */}
          <Text style={styles.sectionTitle}>Select Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContainer}
          >
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryCard,
                    isSelected && { borderColor: cat.color, backgroundColor: `${cat.color}15` }
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <View style={[styles.iconWrapper, { backgroundColor: `${cat.color}20` }]}>
                    <CategoryIcon name={cat.icon} color={cat.color} size={20} />
                  </View>
                  <Text style={[styles.categoryName, isSelected && { color: cat.color, fontWeight: 'bold' }]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Custom Numeric Keypad */}
          <View style={styles.keypadContainer}>
            {keys.map((row, rIdx) => (
              <View key={rIdx} style={styles.keypadRow}>
                {row.map((key) => (
                  <TouchableOpacity
                    key={key}
                    style={styles.keypadButton}
                    onPress={() => handleKeyPress(key)}
                  >
                    <Text style={[
                      styles.keypadButtonText,
                      key === '⌫' && { color: '#FF3366', fontSize: 20 }
                    ]}>
                      {key}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, isSubmitting && styles.disabledButton]}
            onPress={handleSave}
            disabled={isSubmitting}
          >
            <Text style={styles.saveButtonText}>
              {isSubmitting ? 'Saving...' : 'Add Transaction'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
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
  clearBtn: {
    padding: 8
  },
  clearBtnText: {
    color: '#8E8E93',
    fontSize: 14,
    fontWeight: '500'
  },
  scrollContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40
  },
  amountDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingVertical: 24,
    marginBottom: 8
  },
  currencySymbol: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#00E575',
    marginTop: 8,
    marginRight: 4
  },
  amountText: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  inputContainer: {
    backgroundColor: '#161F30',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#24344F',
    paddingHorizontal: 16,
    marginBottom: 20
  },
  descriptionInput: {
    color: '#FFFFFF',
    fontSize: 16,
    paddingVertical: 16
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12
  },
  categoriesContainer: {
    paddingBottom: 16
  },
  categoryCard: {
    backgroundColor: '#161F30',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#24344F',
    padding: 12,
    alignItems: 'center',
    width: 90,
    marginRight: 10
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8
  },
  categoryName: {
    fontSize: 11,
    color: '#8E8E93',
    textAlign: 'center'
  },
  keypadContainer: {
    backgroundColor: '#161F30',
    borderRadius: 24,
    padding: 16,
    marginTop: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12
  },
  keypadButton: {
    width: 68,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#0A0E17',
    borderWidth: 1,
    borderColor: '#1D2A40'
  },
  keypadButtonText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold'
  },
  saveButton: {
    backgroundColor: '#00E575',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#00E575',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3
  },
  disabledButton: {
    backgroundColor: '#1D2A40'
  },
  saveButtonText: {
    color: '#0A0E17',
    fontSize: 16,
    fontWeight: 'bold'
  }
});
