// screens/CameraScreen.js
import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Button, Dimensions, Image, ActivityIndicator, Animated } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Get screen dimensions
const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

// Define rectangle dimensions
const RECT_WIDTH = windowWidth * 0.8; // 80% of screen width
const RECT_HEIGHT = windowHeight * 0.4; // 40% of screen height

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
        const photo = await cameraRef.current.takePictureAsync();
        
        // Calculate the center position of the rectangle
        const screenRatio = photo.width / windowWidth;
        
        // Calculate crop dimensions
        const originX = ((windowWidth - RECT_WIDTH) / 2) * screenRatio;
        const originY = ((windowHeight - RECT_HEIGHT) / 2) * screenRatio;
        const width = RECT_WIDTH * screenRatio;
        const height = RECT_HEIGHT * screenRatio;

        // Crop the image
        const manipResult = await ImageManipulator.manipulateAsync(
          photo.uri,
          [{
            crop: {
              originX,
              originY,
              width,
              height
            }
          }],
          { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
        );

        // Store the manipulated image temporarily
        setCapturedImage(manipResult);

      } catch (error) {
        console.error('Error taking picture:', error);
      }
    }
  };

  const saveToFirebase = async () => {
    try {
      if (currentSide === 'left') {
        // Store left image and switch to right side
        setBothSideImages(prev => ({ ...prev, left: capturedImage }));
        setCurrentSide('right');
        setCapturedImage(null);
        return;
      }

      // Show loading indicator
      setIsLoading(true);

      // If we're here, we're saving the right side and both images are ready
      const bothImages = {
        left: bothSideImages.left,
        right: capturedImage
      };

      // Upload both images
      const storage = getStorage();
      const db = getFirestore();
      const auth = getAuth();
      const timestamp = Date.now();

      // Upload left image
      const leftBlob = await (await fetch(bothImages.left.uri)).blob();
      const leftFilename = `images/${auth.currentUser.uid}/${timestamp}_left.jpg`;
      const leftStorageRef = ref(storage, leftFilename);
      const leftUploadTask = await uploadBytes(leftStorageRef, leftBlob);
      const leftDownloadURL = await getDownloadURL(leftUploadTask.ref);

      // Upload right image
      const rightBlob = await (await fetch(bothImages.right.uri)).blob();
      const rightFilename = `images/${auth.currentUser.uid}/${timestamp}_right.jpg`;
      const rightStorageRef = ref(storage, rightFilename);
      const rightUploadTask = await uploadBytes(rightStorageRef, rightBlob);
      const rightDownloadURL = await getDownloadURL(rightUploadTask.ref);

      // Save both images' data in the same document
      await addDoc(collection(db, 'Images'), {
        userId: auth.currentUser.uid,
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

      // Reset everything and navigate back
      setCapturedImage(null);
      setBothSideImages({ left: null, right: null });
      setCurrentSide('left');
      setIsLoading(false);
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainApp' }],
      });

    } catch (error) {
      setIsLoading(false);
      console.error('Error saving to Firebase:', error);
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
  };

  const handleCancel = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainApp' }],
    });
  };

  return (
    <View style={styles.container}>
      {!capturedImage ? (
        <CameraView 
          style={styles.camera} 
          facing={facing}
          ref={cameraRef}
        >
          <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
            <Text style={styles.sideIndicator}>
              {currentSide === 'left' ? 'Left Side' : 'Right Side'}
            </Text>
            <View style={styles.overlaySection} />
            <View style={styles.rectangleSection}>
              <View style={styles.overlaySection} />
              <View style={[
                styles.rectangle,
                { borderColor: isObjectFitted ? '#8B5CF6' : 'white' }
              ]}>
                <View style={styles.cornerTL} />
                <View style={styles.cornerTR} />
                <View style={styles.cornerBL} />
                <View style={styles.cornerBR} />
              </View>
              <View style={styles.overlaySection} />
            </View>
            <View style={styles.overlaySection} />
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
              <ActivityIndicator size="large" color="#8B5CF6" />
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
    backgroundColor: 'transparent',
  },
  overlaySection: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)', // Semi-transparent black
  },
  rectangleSection: {
    flexDirection: 'row',
    height: RECT_HEIGHT,
  },
  rectangle: {
    width: RECT_WIDTH,
    borderWidth: 3,
    borderColor: 'white',
    backgroundColor: 'transparent',
    position: 'relative',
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
  },
  previewImageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    position: 'relative',
  },
  preview: {
    width: RECT_WIDTH,
    height: RECT_HEIGHT,
    borderRadius: 12, // Rounded corners
    borderWidth: 2,
    borderColor: '#8B5CF6',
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
    backgroundColor: '#8B5CF6',
  },
  secondaryButton: {
    backgroundColor: '#4B5563',
  },
  previewButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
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
    zIndex: 1
  },
  cornerTL: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 20,
    height: 20,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#8B5CF6',
  },
  cornerTR: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: '#8B5CF6',
  },
  cornerBL: {
    position: 'absolute',
    bottom: -2,
    left: -2,
    width: 20,
    height: 20,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: '#8B5CF6',
  },
  cornerBR: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: '#8B5CF6',
  },
});