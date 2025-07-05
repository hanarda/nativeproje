// screens/CameraScreen.js
import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Button, Dimensions, Image, ActivityIndicator, Animated, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, getFirestore, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { StatusBar } from 'expo-status-bar';
import { getFunctions, httpsCallable } from 'firebase/functions'; // New import for HTTPS callable functions

// Get screen dimensions
const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

// Define rectangle dimensions
const CIRCLE_DIAMETER = Math.min(windowWidth * 0.6, windowHeight * 0.3); // Changed from 0.8/0.4 to 0.6/0.3

export default function CameraScreen({ navigation }) {
  const [facing, setFacing] = useState('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [isObjectFitted, setIsObjectFitted] = useState(false);
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  const cameraRef = useRef(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [currentSide, setCurrentSide] = useState('left');
  const [bothSideImages, setBothSideImages] = useState({ left: null, right: null });
  const [isLoading, setIsLoading] = useState(false);
  const [overlayOpacity] = useState(new Animated.Value(0));
  const [flash, setFlash] = useState('on'); // Options are 'on', 'off', 'auto'

  React.useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  React.useEffect(() => {
    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  if (!permission) {
    // Camera permissions are still loading.
    return <View />;
  }

  if (!permission.granted) {
    // Camera permissions are not granted yet.
    return (
      <View style={styles.container}>
        <Text style={{ textAlign: 'center' }}>We need your permission to show the camera</Text>
        <Button onPress={requestPermission} title="Grant Permission" />
      </View>
    );
  }

  function toggleCameraFacing() {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          flash: 'on',
        });
        
        // Calculate the center position of the circle
        const screenRatio = photo.width / windowWidth;
        
        // Calculate crop dimensions for a square (will become circle in UI)
        const size = CIRCLE_DIAMETER * screenRatio;
        const originX = ((windowWidth - CIRCLE_DIAMETER) / 2) * screenRatio;
        const originY = ((windowHeight - CIRCLE_DIAMETER) / 1.5) * screenRatio;

        // Crop the image to a square
        const manipResult = await ImageManipulator.manipulateAsync(
          photo.uri,
          [{
            crop: {
              originX,
              originY,
              width: size,
              height: size
            }
          }],
          { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
        );

        setCapturedImage(manipResult);

      } catch (error) {
        console.error('Error taking picture:', error);
      }
    }
  };

  const saveToFirebase = async () => {
    try {
      if (currentSide === 'left') {
        setBothSideImages(prev => ({ ...prev, left: capturedImage }));
        setCurrentSide('right');
        setCapturedImage(null);
        return;
      }

      setIsLoading(true);

      // Check for internet connection before proceeding
      const response = await fetch('https://www.google.com', { 
        method: 'HEAD',
        timeout: 5000
      }).catch(() => null);

      if (!response) {
        throw new Error('No internet connection');
      }

      const bothImages = {
        left: bothSideImages.left,
        right: capturedImage
      };

      const storage = getStorage();
      const db = getFirestore();
      const auth = getAuth();
      const timestamp = Date.now();

      // Upload original images first
      const leftBlob = await (await fetch(bothImages.left.uri)).blob();
      const leftFilename = `original_images/${auth.currentUser.uid}/${timestamp}_left.jpg`;
      const leftStorageRef = ref(storage, leftFilename);
      await uploadBytes(leftStorageRef, leftBlob);
      const leftDownloadURL = await getDownloadURL(leftStorageRef);

      const rightBlob = await (await fetch(bothImages.right.uri)).blob();
      const rightFilename = `original_images/${auth.currentUser.uid}/${timestamp}_right.jpg`;
      const rightStorageRef = ref(storage, rightFilename);
      await uploadBytes(rightStorageRef, rightBlob);
      const rightDownloadURL = await getDownloadURL(rightStorageRef);

      // Get the most recent incomplete test
      const testsRef = collection(db, 'Tests');
      const q = query(testsRef, where('testSuccessful', '==', false));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const sortedDocs = querySnapshot.docs.sort((a, b) => 
          b.data().scannedAt.localeCompare(a.data().scannedAt)
        );
        const mostRecentTest = sortedDocs[0];
        const testData = mostRecentTest.data();
        
        // Save original images document
        const imagesDoc = await addDoc(collection(db, 'Images'), {
          userId: auth.currentUser.uid,
          productId: testData.productId,
          leftImage: {
            imageUrl: leftDownloadURL,
            filename: leftFilename,
            width: bothImages.left.width,
            height: bothImages.left.height
          },
          rightImage: {
            imageUrl: rightDownloadURL,
            filename: rightFilename,
            width: bothImages.right.width,
            height: bothImages.right.height
          },
          createdAt: new Date().toISOString()
        });

        // Immediately call the HTTPS function to process/crop the images
        const functions = getFunctions();
        const cropImages = httpsCallable(functions, 'crop_images');
        const cropResponse = await cropImages({
          leftImageUrl: leftDownloadURL,
          rightImageUrl: rightDownloadURL,
          userId: auth.currentUser.uid,
          productId: testData.productId
        });

        // Extract all returned data
        const { croppedUrls, analysisResults, docId } = cropResponse.data;

        // Update the test document
        await updateDoc(doc(db, 'Tests', mostRecentTest.id), {
          testSuccessful: true,
          analysisComplete: true,
          analysisResultsId: docId
        });

        // Reset everything
        setCapturedImage(null);
        setBothSideImages({ left: null, right: null });
        setCurrentSide('left');
        setIsLoading(false);

        // First reset to MainApp
        navigation.reset({
          index: 0,
          routes: [{ 
            name: 'MainApp',
            params: {
              screen: 'History',
              params: {
                newImageData: {
                  leftImage: { imageUrl: croppedUrls.left },
                  rightImage: { imageUrl: croppedUrls.right },
                  analysisResults: analysisResults,
                  createdAt: new Date().toISOString(),
                  docId: docId
                }
              }
            }
          }],
        });
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Error saving to Firebase:', error);
      
      Alert.alert(
        'Error',
        error.message === 'No internet connection' 
          ? 'No internet connection detected. Please check your connection.'
          : 'An error occurred while saving the images.',
        [
          {
            text: 'Start Over',
            onPress: () => {
              setCapturedImage(null);
              setBothSideImages({ left: null, right: null });
              setCurrentSide('left');
            }
          },
          {
            text: 'Cancel',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainApp' }],
              });
            },
            style: 'cancel'
          }
        ]
      );
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
  };

  const handleCancel = () => {
    Alert.alert(
      'Close Camera',
      'Are you sure you want to close this screen? You will have to start the whole process from the very beginning.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Yes, Close',
          onPress: () => {
            navigation.reset({
              index: 0,
              routes: [{ name: 'MainApp' }],
            });
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      {!capturedImage ? (
        <CameraView 
          style={styles.camera} 
          facing={facing}
          ref={cameraRef}
          flash={flash}
        >
          <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
            <Text style={styles.sideIndicator}>
              {currentSide === 'left' ? 'Left Side' : 'Right Side'}
            </Text>
            <Text style={styles.instructionText}>
              Please adjust the surface to fit inside the circle below and take a photo
            </Text>
            <View style={styles.overlayContent}>
              <View style={[
                styles.transparentCircle,
                {
                  top: (windowHeight - CIRCLE_DIAMETER) / 1.5,
                  left: (windowWidth - CIRCLE_DIAMETER) / 2,
                }
              ]} />
            </View>
          </Animated.View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={handleCancel}>
              <Ionicons name="close-circle" size={32} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.captureButton}
              onPress={takePicture}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.iconButton} onPress={toggleCameraFacing}>
              <Ionicons name="camera-reverse" size={32} color="white" />
            </TouchableOpacity>
          </View>
        </CameraView>
      ) : (
        <View style={styles.previewContainer}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#8c52ff" />
              <Text style={styles.loadingText}>Saving images...</Text>
            </View>
          ) : (
            <>
              <View style={styles.previewHeader}>
                <Text style={styles.previewTitle}>
                  {currentSide === 'left' ? 'Left Side Preview' : 'Right Side Preview'}
                </Text>
              </View>
              
              <View style={styles.previewImageContainer}>
                <Text style={styles.sideConfirmation}>
                  Are you sure you took the {currentSide === 'left' ? 'left' : 'right'} side?
                </Text>
                <Image 
                  source={{ uri: capturedImage.uri }} 
                  style={styles.preview} 
                  resizeMode="contain"
                />
                <View style={styles.imageOverlay}>
                  <Text style={styles.previewGuide}>
                    Make sure the image is clear and well-centered
                  </Text>
                </View>
              </View>

              <View style={styles.previewButtons}>
                <TouchableOpacity 
                  style={[styles.previewButton, styles.secondaryButton]} 
                  onPress={retakePhoto}
                >
                  <Ionicons name="refresh" size={24} color="white" />
                  <Text style={styles.previewButtonText}>Retake</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.previewButton, styles.primaryButton]} 
                  onPress={saveToFirebase}
                >
                  <Ionicons name="checkmark" size={24} color="white" />
                  <Text style={styles.previewButtonText}>
                    {currentSide === 'left' ? 'Next Side' : 'Save'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlayContent: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  transparentCircle: {
    position: 'absolute',
    width: CIRCLE_DIAMETER,
    height: CIRCLE_DIAMETER,
    borderWidth: 3,
    borderColor: 'white',
    borderRadius: CIRCLE_DIAMETER / 2,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'transparent',
    marginBottom: 50,
    paddingHorizontal: 30,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconButton: {
    padding: 12,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'white',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a', // Darker background for better contrast
  },
  previewHeader: {
    padding: 20,
    paddingTop: 60, // Account for status bar
    backgroundColor: '#2a2a2a',
  },
  previewTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    fontFamily: 'Baloo2-ExtraBold',
  },
  previewImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    position: 'relative',
  },
  preview: {
    width: CIRCLE_DIAMETER,
    height: CIRCLE_DIAMETER,
    borderRadius: CIRCLE_DIAMETER / 2, // Make preview circular
    borderWidth: 2,
    borderColor: '#8c52ff',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    padding: 15,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
  },
  previewGuide: {
    color: 'white',
    textAlign: 'center',
    fontSize: 14,
    fontFamily: 'Baloo2-ExtraBold',
  },
  previewButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    paddingBottom: 40, // More padding at bottom
    backgroundColor: '#2a2a2a',
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 12,
    width: 150,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#8c52ff',
  },
  secondaryButton: {
    backgroundColor: '#4B5563',
  },
  previewButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Baloo2-ExtraBold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  loadingText: {
    color: 'white',
    marginTop: 15,
    fontSize: 16,
    fontWeight: '500',
    fontFamily: 'Baloo2-ExtraBold',
  },
  sideIndicator: {
    position: 'absolute',
    top: 60,
    width: '100%',
    textAlign: 'center',
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
    zIndex: 1,
    fontFamily: 'Baloo2-ExtraBold',
  },
  cornerTL: {
    display: 'none',
  },
  cornerTR: {
    display: 'none',
  },
  cornerBL: {
    display: 'none',
  },
  cornerBR: {
    display: 'none',
  },
  instructionText: {
    position: 'absolute',
    top: ((windowHeight - CIRCLE_DIAMETER) / 1.5) / 2, // Position halfway between top and circle
    width: '100%',
    textAlign: 'center',
    color: 'white',
    fontSize: 20, // Increased from 16 to 20
    fontWeight: '500', // Added for better visibility
    paddingHorizontal: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
    zIndex: 1,
    fontFamily: 'Baloo2-ExtraBold',
  },
  sideConfirmation: {
    color: 'white',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 25,
    marginTop: -70,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
    fontFamily: 'Baloo2-ExtraBold',
  },
});
