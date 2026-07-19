import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import * as Lucide from 'lucide-react-native';

export const AuthScreen: React.FC = () => {
  const { login, apiUrl, setApiUrl } = useAuth();
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showConfig, setShowConfig] = useState<boolean>(false);
  const [tempApiUrl, setTempApiUrl] = useState<string>(apiUrl);
  const [localLoading, setLocalLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      // 1. Dynamically append Google Identity Services script
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);

      // 2. Poll for Google client library load and render the button
      const interval = setInterval(() => {
        if ((window as any).google) {
          clearInterval(interval);
          (window as any).google.accounts.id.initialize({
            client_id: '1097893976694-8n6a9n1d2b82a3c7ef9f2b82a3c7ef9f.apps.googleusercontent.com', // Placeholder client ID
            callback: (response: any) => {
              handleGoogleLogin(response.credential);
            },
          });
          (window as any).google.accounts.id.renderButton(
            document.getElementById('google-signin-btn-container'),
            { theme: 'outline', size: 'large', width: 280 }
          );
        }
      }, 500);

      return () => {
        document.body.removeChild(script);
        clearInterval(interval);
      };
    }
  }, [apiUrl]);

  const handleGoogleLogin = async (idToken: string) => {
    setErrorMsg(null);
    setLocalLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json();
      
      if (res.ok) {
        await login(data.user.email, data.token, data.user);
      } else {
        setErrorMsg(data.error || 'Google authentication failed');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Cannot connect to server. Check Server URL.');
    } finally {
      setLocalLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!email || !password) {
      setErrorMsg('Please fill in all fields');
      return;
    }
    setErrorMsg(null);
    setLocalLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    try {
      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password })
      });
      const data = await res.json();
      
      if (res.ok) {
        await login(data.user.email, data.token, data.user);
      } else {
        setErrorMsg(data.error || 'Authentication failed');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Cannot connect to server. Check Server URL.');
    } finally {
      setLocalLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    let formattedUrl = tempApiUrl.trim();
    if (formattedUrl && !/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'http://' + formattedUrl;
    }
    if (formattedUrl.endsWith('/')) {
      formattedUrl = formattedUrl.slice(0, -1);
    }
    setTempApiUrl(formattedUrl);
    await setApiUrl(formattedUrl);
    setShowConfig(false);
    setErrorMsg(null);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {/* Header Branding */}
        <View style={styles.brandContainer}>
          <View style={styles.logoCircle}>
            <Lucide.Wallet color="#00E575" size={32} />
          </View>
          <Text style={styles.title}>ZenBudget</Text>
          <Text style={styles.subtitle}>Calorie-style finance tracking</Text>
        </View>

        {/* Auth Box */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{isLogin ? 'Welcome Back' : 'Create Account'}</Text>
          
          {errorMsg && (
            <View style={styles.errorBox}>
              <Lucide.AlertTriangle color="#FF3366" size={16} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>
            <View style={styles.inputWrapper}>
              <Lucide.Mail color="#8E8E93" size={20} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="#48484A"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Lucide.Lock color="#8E8E93" size={20} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#48484A"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
          </View>

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={localLoading}>
            {localLoading ? (
              <ActivityIndicator color="#0A0E17" />
            ) : (
              <Text style={styles.submitBtnText}>{isLogin ? 'Sign In' : 'Sign Up'}</Text>
            )}
          </TouchableOpacity>

          {Platform.OS === 'web' && (
            <View style={styles.googleContainer}>
              <Text style={styles.dividerText}>─── OR ───</Text>
              
              {/* Google Button Container */}
              <div id="google-signin-btn-container" style={{ display: 'flex', justifyContent: 'center', marginTop: 10, width: '100%' }} />

              {/* Developer Mock login button */}
              <TouchableOpacity
                style={styles.googleMockBtn}
                onPress={() => handleGoogleLogin('mock-google-token')}
              >
                <Lucide.Chrome color="#FFFFFF" size={18} />
                <Text style={styles.googleMockBtnText}>Sign In with Google (Mock)</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={styles.switchModeBtn}
            onPress={() => {
              setIsLogin(!isLogin);
              setErrorMsg(null);
            }}
          >
            <Text style={styles.switchModeText}>
              {isLogin ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Server Config Accordion */}
        <View style={styles.configContainer}>
          {!showConfig ? (
            <TouchableOpacity style={styles.configHeader} onPress={() => setShowConfig(true)}>
              <Lucide.Globe color="#8E8E93" size={16} />
              <Text style={styles.configHeaderText}>Server Settings</Text>
              <Lucide.ChevronDown color="#8E8E93" size={16} />
            </TouchableOpacity>
          ) : (
            <View style={styles.configCard}>
              <Text style={styles.configLabel}>Sync Server URL</Text>
              <TextInput
                style={styles.configInput}
                value={tempApiUrl}
                onChangeText={setTempApiUrl}
                placeholder="http://192.168.1.XX:5001"
                placeholderTextColor="#48484A"
                autoCapitalize="none"
              />
              <Text style={styles.configHelp}>
                Enter the IP and port of your server (e.g., http://192.168.1.100:5001) or cloud hosting URL.
              </Text>
              <View style={styles.configActions}>
                <TouchableOpacity style={styles.configCancel} onPress={() => setShowConfig(false)}>
                  <Text style={styles.configCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.configSave} onPress={handleSaveConfig}>
                  <Text style={styles.configSaveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E17'
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 32
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(0, 229, 117, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4
  },
  card: {
    backgroundColor: '#161F30',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 20
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 51, 102, 0.1)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16
  },
  errorText: {
    color: '#FF3366',
    fontSize: 14,
    marginLeft: 8,
    fontWeight: '500'
  },
  inputContainer: {
    marginBottom: 16
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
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
    fontSize: 16,
    paddingVertical: 14
  },
  submitBtn: {
    backgroundColor: '#00E575',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#00E575',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8
  },
  submitBtnText: {
    color: '#0A0E17',
    fontSize: 16,
    fontWeight: 'bold'
  },
  switchModeBtn: {
    alignItems: 'center',
    marginTop: 16
  },
  switchModeText: {
    color: '#8E8E93',
    fontSize: 14
  },
  configContainer: {
    marginTop: 24,
    alignItems: 'center'
  },
  configHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#161F30'
  },
  configHeaderText: {
    color: '#8E8E93',
    fontSize: 13,
    marginHorizontal: 8,
    fontWeight: '500'
  },
  configCard: {
    width: '100%',
    backgroundColor: '#161F30',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  configLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8E8E93',
    marginBottom: 6
  },
  configInput: {
    backgroundColor: '#0A0E17',
    color: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#24344F',
    fontSize: 14
  },
  configHelp: {
    fontSize: 11,
    color: '#636366',
    marginTop: 6,
    lineHeight: 14
  },
  configActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12
  },
  configCancel: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 8
  },
  configCancelText: {
    color: '#8E8E93',
    fontSize: 14
  },
  configSave: {
    backgroundColor: '#00E575',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16
  },
  configSaveText: {
    color: '#0A0E17',
    fontSize: 14,
    fontWeight: 'bold'
  },
  googleContainer: {
    alignItems: 'center',
    width: '100%',
    marginTop: 8
  },
  dividerText: {
    color: '#48484A',
    fontSize: 12,
    fontWeight: 'bold',
    marginVertical: 12
  },
  googleMockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D2A40',
    borderWidth: 1,
    borderColor: '#24344F',
    borderRadius: 12,
    paddingVertical: 12,
    width: '100%',
    marginTop: 12
  },
  googleMockBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8
  }
});
