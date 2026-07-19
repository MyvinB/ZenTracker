import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { FinanceProvider, useFinance } from './src/context/FinanceContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AddExpenseScreen } from './src/screens/AddExpenseScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ReceiptScannerModal } from './src/components/ReceiptScannerModal';
import { StatusBar } from 'expo-status-bar';
import * as Lucide from 'lucide-react-native';

const AppContent: React.FC = () => {
  const { token, isLoading: authLoading } = useAuth();
  const { isLoading: financeLoading } = useFinance();
  const [currentScreen, setCurrentScreen] = useState<string>('dashboard');
  const [scannerVisible, setScannerVisible] = useState<boolean>(false);

  if (authLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Lucide.Wallet color="#00E575" size={48} />
        <Text style={styles.loadingText}>ZenBudget loading...</Text>
      </View>
    );
  }

  // Router: If not logged in, force AuthScreen
  if (!token) {
    return <AuthScreen />;
  }

  // Render active screen
  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return (
          <DashboardScreen
            onNavigate={setCurrentScreen}
            onOpenReceiptScan={() => setScannerVisible(true)}
          />
        );
      case 'add':
        return <AddExpenseScreen onNavigate={setCurrentScreen} />;
      case 'history':
        return <HistoryScreen onNavigate={setCurrentScreen} />;
      case 'settings':
        return <SettingsScreen onNavigate={setCurrentScreen} />;
      default:
        return (
          <DashboardScreen
            onNavigate={setCurrentScreen}
            onOpenReceiptScan={() => setScannerVisible(true)}
          />
        );
    }
  };

  return (
    <View style={styles.container}>
      {/* Active Screen Area */}
      <View style={styles.screenContainer}>{renderScreen()}</View>

      {/* OCR Scanner Modal */}
      <ReceiptScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onNavigate={setCurrentScreen}
      />

      {/* Floating Scan Button (Optional, or just Tabs) */}
      
      {/* Bottom Custom Navigation Bar */}
      {currentScreen !== 'add' && (
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setCurrentScreen('dashboard')}
          >
            <Lucide.Home
              color={currentScreen === 'dashboard' ? '#00E575' : '#8E8E93'}
              size={22}
            />
            <Text style={[styles.tabLabel, currentScreen === 'dashboard' && styles.activeTabLabel]}>
              Home
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setCurrentScreen('history')}
          >
            <Lucide.FileText
              color={currentScreen === 'history' ? '#00E575' : '#8E8E93'}
              size={22}
            />
            <Text style={[styles.tabLabel, currentScreen === 'history' && styles.activeTabLabel]}>
              Ledger
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setScannerVisible(true)}
          >
            <View style={styles.scanTabBtn}>
              <Lucide.Camera color="#0A0E17" size={20} />
            </View>
            <Text style={[styles.tabLabel, { color: '#8E8E93' }]}>Scan</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setCurrentScreen('add')}
          >
            <Lucide.PlusCircle
              color={currentScreen === 'add' ? '#00E575' : '#8E8E93'}
              size={22}
            />
            <Text style={[styles.tabLabel, currentScreen === 'add' && styles.activeTabLabel]}>
              Log
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setCurrentScreen('settings')}
          >
            <Lucide.Settings
              color={currentScreen === 'settings' ? '#00E575' : '#8E8E93'}
              size={22}
            />
            <Text style={[styles.tabLabel, currentScreen === 'settings' && styles.activeTabLabel]}>
              Settings
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <FinanceProvider>
        <StatusBar style="light" />
        {Platform.OS === 'ios' && <SafeAreaView style={{ flex: 0, backgroundColor: '#0A0E17' }} />}
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0E17' }}>
          <AppContent />
        </SafeAreaView>
      </FinanceProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E17'
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0A0E17',
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16
  },
  screenContainer: {
    flex: 1
  },
  tabBar: {
    flexDirection: 'row',
    height: 72,
    backgroundColor: '#161F30',
    borderTopWidth: 1,
    borderTopColor: '#24344F',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: Platform.OS === 'ios' ? 10 : 0
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },
  tabLabel: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 4,
    fontWeight: '500'
  },
  activeTabLabel: {
    color: '#00E575',
    fontWeight: 'bold'
  },
  scanTabBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FF7A00',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF7A00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2
  }
});
