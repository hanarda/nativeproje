// screens/ProductConfirmationScreen.js
import React, { useState, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, Alert, Button } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getFirestore, collection, getDocs, addDoc, query, where, doc, updateDoc } from 'firebase/firestore';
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

    console.log(`QR code scanned. Type: ${type} Data: "${data}"`);

    // Prevent the same QR code from being scanned multiple times in quick succession
    const now = Date.now();
    if (
      lastScannedRef.current &&
      lastScannedRef.current.data === data &&
      now - lastScannedRef.current.timestamp < 5000
    ) {
      return;
    }

    // Update last scanned info
    lastScannedRef.current = { data, timestamp: now };

    setScanned(true);
    setIsProcessing(true);

    try {
      // Use trim() and split by any whitespace (spaces, newlines, tabs, etc.)
      // Expected QR code format: "www.bakircay.edu.tr 1 19.08.2026"
      const qrParts = data.trim().split(/\s+/);
      console.log("Parsed QR parts:", qrParts);

      if (qrParts.length !== 3) {
        console.error("QR code parsing error, expected 3 parts but got:", qrParts.length);
        throw new Error(
          "Invalid QR code format. Expected format: 'link productId productExpirationDate'"
        );
      }

      const [link, productId, productExpirationDate] = qrParts;

      // Validate productExpirationDate
      // Expected format: "dd.mm.yyyy", e.g., "19.08.2026"
      const dateParts = productExpirationDate.split(".");
      if (dateParts.length !== 3) {
        throw new Error("Invalid product expiration date format. Expected format: 'dd.mm.yyyy'");
      }
      const [dayStr, monthStr, yearStr] = dateParts;
      const day = parseInt(dayStr, 10);
      const month = parseInt(monthStr, 10);
      const year = parseInt(yearStr, 10);

      // Create a Date object for the expiration date
      const expirationDateObj = new Date(year, month - 1, day);
      const currentDate = new Date();

      // If expiration date is in the past, warn the user and exit
      if (expirationDateObj.getTime() < currentDate.getTime()) {
        Alert.alert(
          "Expired Product",
          "This product is expired and cannot be used.",
          [
            {
              text: "OK",
              onPress: () => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: "MainApp" }],
                });
              }
            }
          ],
          { cancelable: false }
        );
        setScanned(false);
        setIsProcessing(false);
        // Do not reset lastScannedRef to prevent triggering the alert repeatedly.
        return;
      }

      const db = getFirestore();
      const testsRef = collection(db, "Tests");

      // Check if this productId exists
      const q = query(testsRef, where("productId", "==", productId));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        // Get the existing document
        const existingDoc = querySnapshot.docs[0];
        const testData = existingDoc.data();

        if (testData.testSuccessful) {
          Alert.alert(
            "Product Already Used",
            "This product was already successfully used.",
            [
              {
                text: "OK",
                onPress: () => {
                  navigation.reset({
                    index: 0,
                    routes: [{ name: "MainApp" }],
                  });
                }
              }
            ],
            { cancelable: false }
          );
        } else {
          // Update the existing document's scannedAt
          await updateDoc(doc(db, "Tests", existingDoc.id), {
            scannedAt: new Date().toISOString()
          });

          Alert.alert(
            "Success",
            "Product verified successfully!",
            [
              {
                text: "OK",
                onPress: () => {
                  navigation.reset({
                    index: 0,
                    routes: [{ name: "Timer" }],
                  });
                }
              }
            ],
            { cancelable: false }
          );
        }
      } else {
        // Create new document only if productId doesn't exist
        await addDoc(testsRef, {
          link,
          productId,
          productExpirationDate,
          scannedAt: new Date().toISOString(),
          testSuccessful: false
        });

        Alert.alert(
          "Success",
          "Product verified successfully!",
          [
            {
              text: "OK",
              onPress: () => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: "Timer" }],
                });
              }
            }
          ],
          { cancelable: false }
        );
      }
    } catch (error) {
      console.error("Error processing QR code:", error);
      Alert.alert(
        "Error",
        "There was an error processing the QR code. Please try again.",
        [
          {
            text: "OK",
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
    fontFamily: 'Baloo2-ExtraBold',
  },
  text: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 40,
    fontFamily: 'Baloo2-ExtraBold',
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