import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Alert
} from 'react-native';
import { useFinance } from '../context/FinanceContext';
import { CategoryIcon } from './CategoryIcon';
import * as ImagePicker from 'expo-image-picker';
import * as Lucide from 'lucide-react-native';

interface ReceiptScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigate: (screen: string) => void;
}

export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({
  visible,
  onClose,
  onNavigate
}) => {
  const { scanReceipt, categories, addTransaction } = useFinance();
  const [loading, setLoading] = useState<boolean>(false);
  const [extractedData, setExtractedData] = useState<{
    amount: string;
    merchant: string;
    date: string;
    categoryId: number | null;
  } | null>(null);

  const [description, setDescription] = useState<string>('');
  const [amountStr, setAmountStr] = useState<string>('');
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [dateStr, setDateStr] = useState<string>('');

  const requestPermissions = async (): Promise<boolean> => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'ZenBudget needs camera and gallery permissions to scan receipt bills.'
      );
      return false;
    }
    return true;
  };

  const handlePickImage = async (useCamera: boolean) => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    let result;
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8
    };

    if (useCamera) {
      result = await ImagePicker.launchCameraAsync(options);
    } else {
      result = await ImagePicker.launchImageLibraryAsync(options);
    }

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const selectedUri = result.assets[0].uri;
      processReceipt(selectedUri);
    }
  };

  const processReceipt = async (imageUri: string) => {
    setLoading(true);
    setExtractedData(null);

    const parsedResult = await scanReceipt(imageUri);
    setLoading(false);

    if (parsedResult) {
      setExtractedData({
        amount: parsedResult.amount.toString(),
        merchant: parsedResult.merchant,
        date: parsedResult.date,
        categoryId: parsedResult.category_id
      });
      // Pre-fill editable state
      setDescription(parsedResult.merchant);
      setAmountStr(parsedResult.amount.toString());
      setSelectedCatId(parsedResult.category_id);
      setDateStr(parsedResult.date);
    } else {
      Alert.alert(
        'Scan Failed',
        'Could not extract details from this receipt. Would you like to enter it manually?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Manual Log',
            onPress: () => {
              onClose();
              onNavigate('add');
            }
          }
        ]
      );
    }
  };

  const handleConfirmSave = async () => {
    const amountVal = parseFloat(amountStr);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    if (!selectedCatId) {
      alert('Please select a category');
      return;
    }

    setLoading(true);
    const success = await addTransaction(
      amountVal,
      selectedCatId,
      description.trim() || 'Receipt scanned expense',
      dateStr || new Date().toISOString().split('T')[0]
    );
    setLoading(false);

    if (success) {
      setExtractedData(null);
      onClose();
      onNavigate('dashboard');
    } else {
      alert('Failed to log receipt expense. Please try again.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>AI Receipt Scanner</Text>
            <TouchableOpacity onPress={onClose} disabled={loading} style={styles.closeBtn}>
              <Lucide.X color="#8E8E93" size={24} />
            </TouchableOpacity>
          </View>

          {/* Body */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#00E575" />
              <Text style={styles.loadingText}>Processing receipt image...</Text>
              <Text style={styles.loadingSubtext}>Gemini AI is reading and extracting amount, vendor, date, and category.</Text>
            </View>
          ) : !extractedData ? (
            /* Upload Action Selection */
            <View style={styles.selectorContainer}>
              <Lucide.FileText color="#24344F" size={80} style={{ marginBottom: 20 }} />
              <Text style={styles.selectorDesc}>
                Take a photo of your receipt bill or select a screenshot from your photo library.
              </Text>

              <TouchableOpacity style={styles.cameraOption} onPress={() => handlePickImage(true)}>
                <Lucide.Camera color="#0A0E17" size={22} />
                <Text style={styles.cameraOptionText}>Take Receipt Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.galleryOption} onPress={() => handlePickImage(false)}>
                <Lucide.Image color="#FFFFFF" size={22} />
                <Text style={styles.galleryOptionText}>Select from Photos</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Confirmation Panel */
            <ScrollView contentContainerStyle={styles.confirmContainer} keyboardShouldPersistTaps="handled">
              <View style={styles.banner}>
                <Lucide.CheckCircle color="#00E575" size={24} />
                <Text style={styles.bannerText}>AI Extraction Successful! Please review:</Text>
              </View>

              {/* Amount Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Total Expense Amount ($)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={amountStr}
                  onChangeText={setAmountStr}
                />
              </View>

              {/* Merchant / Vendor Description */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Merchant / Vendor</Text>
                <TextInput
                  style={styles.textInput}
                  value={description}
                  onChangeText={setDescription}
                />
              </View>

              {/* Date */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Transaction Date</Text>
                <TextInput
                  style={styles.textInput}
                  value={dateStr}
                  onChangeText={setDateStr}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#48484A"
                />
              </View>

              {/* Category Picker */}
              <Text style={styles.inputLabel}>Category Match</Text>
              <View style={styles.categoriesRow}>
                {categories.map((cat) => {
                  const isSelected = selectedCatId === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.catPill,
                        isSelected && { borderColor: cat.color, backgroundColor: `${cat.color}15` }
                      ]}
                      onPress={() => setSelectedCatId(cat.id)}
                    >
                      <CategoryIcon name={cat.icon} color={cat.color} size={16} />
                      <Text style={[styles.catPillText, isSelected && { color: cat.color, fontWeight: 'bold' }]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Actions */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setExtractedData(null)}
                >
                  <Text style={styles.cancelBtnText}>Rescan</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmBtn}
                  onPress={handleConfirmSave}
                >
                  <Text style={styles.confirmBtnText}>Save Expense</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}

        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 12, 0.85)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#161F30',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: '90%',
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#24344F'
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF'
  },
  closeBtn: {
    padding: 4
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 20
  },
  loadingSubtext: {
    color: '#8E8E93',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18
  },
  selectorContainer: {
    padding: 30,
    alignItems: 'center'
  },
  selectorDesc: {
    color: '#8E8E93',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 20
  },
  cameraOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00E575',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 12
  },
  cameraOptionText: {
    color: '#0A0E17',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10
  },
  galleryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D2A40',
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  galleryOptionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10
  },
  confirmContainer: {
    padding: 24
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 229, 117, 0.1)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 20
  },
  bannerText: {
    color: '#00E575',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 10
  },
  inputGroup: {
    marginBottom: 16
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8
  },
  textInput: {
    backgroundColor: '#0A0E17',
    color: '#FFFFFF',
    fontSize: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  categoriesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
    marginTop: 8
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0E17',
    borderWidth: 1,
    borderColor: '#1D2A40',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    marginRight: 8,
    marginBottom: 8
  },
  catPillText: {
    color: '#8E8E93',
    fontSize: 12,
    marginLeft: 6
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#1D2A40',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#24344F'
  },
  cancelBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold'
  },
  confirmBtn: {
    flex: 2,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#00E575',
    marginLeft: 8
  },
  confirmBtnText: {
    color: '#0A0E17',
    fontSize: 15,
    fontWeight: 'bold'
  }
});
