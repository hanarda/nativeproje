// screens/ProductConfirmationScreen.js
import React, { useState, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, Alert, Button } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getFirestore, collection, getDocs, addDoc, query, where } from 'firebase/firestore';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProductConfirmationScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const cameraRef = useRef(null);
  const lastScannedRef = useRef(null);

  React.useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  const handleBarcodeScanned = useCallback(async ({ type, data }) => {
    // Prevent multiple scans
    if (scanned || isProcessing) return;

    // Prevent the same QR code from being scanned multiple times in quick succession
    const now = Date.now();
    if (lastScannedRef.current && lastScannedRef.current.data === data && 
        now - lastScannedRef.current.timestamp < 5000) { // 5 seconds cooldown
      return;
    }

    // Update last scanned info
    lastScannedRef.current = {
      data,
      timestamp: now
    };

    setScanned(true);
    setIsProcessing(true);

    try {
      const db = getFirestore();
      const testsRef = collection(db, 'Tests');
      
      // Check if QR code already exists in Firestore
      const q = query(testsRef, where('qrLink', '==', data));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        Alert.alert(
          'Product Already Used',
          'This product was already used.',
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'MainApp' }],
                });
              }
            }
          ],
          { cancelable: false }
        );
      } else {
        // Disable the camera view while processing
        setScanned(true);
        
        // New QR code - add to Firestore
        await addDoc(testsRef, {
          qrLink: data,
          scannedAt: new Date().toISOString()
        });

        Alert.alert(
          'Success',
          'Product verified successfully!',
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Timer' }],
                });
              }
            }
          ],
          { cancelable: false }
        );
      }
    } catch (error) {
      console.error('Error processing QR code:', error);
      Alert.alert(
        'Error',
        'There was an error processing the QR code. Please try again.',
        [
          {
            text: 'OK',
            onPress: () => {
              setScanned(false);
              setIsProcessing(false);
              lastScannedRef.current = null;
            }
          }
        ],
        { cancelable: false }
      );
    }
  }, [scanned, isProcessing, navigation]);

  const renderCamera = () => {
    if (!permission) {
      return <View />;
    }

    if (!permission.granted) {
      return (
        <View style={styles.container}>
          <Text style={styles.text}>We need your permission to show the camera</Text>
          <Button onPress={requestPermission} title="Grant Permission" />
        </View>
      );
    }

    return (
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFillObject}
        onBarcodeScanned={!isProcessing ? handleBarcodeScanned : undefined}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
        enableZoomGesture
      >
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>
            Scan the QR code on your product
          </Text>
        </View>
        <View style={styles.scanArea}>
          <View style={styles.scanFrame} />
        </View>
      </CameraView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {renderCamera()}
      {scanned && !isProcessing && (
        <Button
          title="Tap to Scan Again"
          onPress={() => {
            setScanned(false);
            lastScannedRef.current = null;
          }}
          style={styles.rescanButton}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    position: 'absolute',
    top: '10%',
    left: 0,
    right: 0,
    alignItems: 'center',
    padding: 20,
  },
  overlayText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 15,
    borderRadius: 10,
  },
  text: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 40,
  },
  scanArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'transparent',
    borderRadius: 20,
  },
  rescanButton: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
  },
});