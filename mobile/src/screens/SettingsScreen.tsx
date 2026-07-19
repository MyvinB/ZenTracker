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
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import * as Lucide from 'lucide-react-native';

interface SettingsScreenProps {
  onNavigate: (screen: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onNavigate }) => {
  const { logout, apiUrl, setApiUrl, user } = useAuth();
  const { monthlyLimit, updateBudget, transactions } = useFinance();
  
  const [tempApiUrl, setTempApiUrl] = useState<string>(apiUrl);
  const [budgetLimitStr, setBudgetLimitStr] = useState<string>(
    monthlyLimit === 0 ? '' : monthlyLimit.toString()
  );
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    const limit = budgetLimitStr.trim() === '' ? 0 : parseFloat(budgetLimitStr);
    
    if (isNaN(limit) || limit < 0) {
      alert('Please enter a valid monthly budget limit (or 0/empty for plain tracking)');
      setIsSaving(false);
      return;
    }

    try {
      // 1. Update backend API URL
      await setApiUrl(tempApiUrl.trim());

      // 2. Update monthly budget limit
      const budgetSuccess = await updateBudget(limit);
      if (budgetSuccess) {
        Alert.alert('Settings Saved', 'Monthly budget and Server settings updated successfully.');
      } else {
        alert('Saved API URL, but failed to sync budget limit with server.');
      }
    } catch (e) {
      console.error(e);
      alert('An error occurred while saving settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) {
      alert('No transactions to export.');
      return;
    }
    
    // Generate CSV string
    const headers = 'ID,Date,Amount,Category,Description\n';
    const rows = transactions
      .map(
        (t) =>
          `${t.id},"${t.date}",${t.amount},"${t.category_name}","${t.description.replace(/"/g, '""')}"`
      )
      .join('\n');
    const csvContent = headers + rows;

    // In a real app we'd use Share API or FileSystem to write and share this.
    // For this demonstration, we'll alert the CSV content or simulate save.
    Alert.alert(
      'Export Data (CSV)',
      `CSV file generated containing ${transactions.length} items.\n\nSimulating download to your device storage...`,
      [{ text: 'Close' }]
    );
    console.log('Exported CSV content:\n', csvContent);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of ZenBudget?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => onNavigate('dashboard')}>
          <Lucide.ChevronLeft color="#FFFFFF" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          
          {/* User Info Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Lucide.User color="#00E575" size={28} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.emailText}>{user?.email || 'user@example.com'}</Text>
              <Text style={styles.roleText}>ZenBudget Account Active</Text>
            </View>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Configuration</Text>

            {/* Monthly Budget Setup */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Monthly Budget Goal ($)</Text>
              <View style={styles.inputWrapper}>
                <Lucide.Wallet color="#8E8E93" size={20} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={budgetLimitStr}
                  onChangeText={setBudgetLimitStr}
                  placeholder="2000"
                  placeholderTextColor="#48484A"
                />
              </View>
              <Text style={styles.inputHelp}>
                Set your monthly calorie-style spending limit. Remaining allowance is tracked in real-time.
              </Text>
            </View>

            {/* Sync Server URL */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Sync Server URL</Text>
              <View style={styles.inputWrapper}>
                <Lucide.Globe color="#8E8E93" size={20} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  autoCapitalize="none"
                  value={tempApiUrl}
                  onChangeText={setTempApiUrl}
                  placeholder="http://192.168.1.XX:5001"
                  placeholderTextColor="#48484A"
                />
              </View>
              <Text style={styles.inputHelp}>
                Required for sync with other devices. Android emulator defaults to http://10.0.2.2:5001.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.disabledBtn]}
              onPress={handleSaveSettings}
              disabled={isSaving}
            >
              <Text style={styles.saveBtnText}>{isSaving ? 'Saving...' : 'Save Settings'}</Text>
            </TouchableOpacity>
          </View>

          {/* Data Tools */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Data Portability</Text>
            <Text style={styles.cardDesc}>
              Export your expense history in standard format for accounting or backups.
            </Text>

            <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV}>
              <Lucide.FileText color="#FFFFFF" size={20} />
              <Text style={styles.exportBtnText}>Export to CSV</Text>
            </TouchableOpacity>
          </View>

          {/* Account Actions */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Lucide.LogOut color="#FF3366" size={20} />
            <Text style={styles.logoutBtnText}>Sign Out Account</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContainer: {
    padding: 24,
    paddingBottom: 60
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161F30',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 229, 117, 0.1)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  profileInfo: {
    marginLeft: 16
  },
  emailText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  roleText: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2
  },
  card: {
    backgroundColor: '#161F30',
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16
  },
  cardDesc: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 16,
    lineHeight: 18
  },
  inputContainer: {
    marginBottom: 16
  },
  label: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8E8E93',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E17',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#24344F',
    paddingHorizontal: 12
  },
  inputIcon: {
    marginRight: 10
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    paddingVertical: 12
  },
  inputHelp: {
    fontSize: 11,
    color: '#636366',
    marginTop: 6,
    lineHeight: 14
  },
  saveBtn: {
    backgroundColor: '#00E575',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8
  },
  disabledBtn: {
    backgroundColor: '#1D2A40'
  },
  saveBtnText: {
    color: '#0A0E17',
    fontSize: 15,
    fontWeight: 'bold'
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D2A40',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  exportBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    marginLeft: 8
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 51, 102, 0.1)',
    borderRadius: 20,
    paddingVertical: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 51, 102, 0.2)'
  },
  logoutBtnText: {
    color: '#FF3366',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8
  }
});
