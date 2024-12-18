// screens/CameraScreen.js
import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Button, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';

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

        // Crop the image to the rectangle area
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
        
        // Save cropped image to gallery
        if (mediaPermission.granted) {
          await MediaLibrary.saveToLibraryAsync(manipResult.uri);
        } else {
          await requestMediaPermission();
        }
      } catch (error) {
        console.error('Error taking picture:', error);
      }
    }
  };

  return (
    <View style={styles.container}>
      <CameraView 
        style={styles.camera} 
        facing={facing}
        ref={cameraRef}
      >
        <View style={styles.overlay}>
          <View style={styles.overlaySection} />
          <View style={styles.rectangleSection}>
            <View style={styles.overlaySection} />
            <View style={[
              styles.rectangle,
              { borderColor: isObjectFitted ? '#8B5CF6' : 'white' }
            ]} />
            <View style={styles.overlaySection} />
          </View>
          <View style={styles.overlaySection} />
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              navigation.goBack();
            }}>
            <Text style={styles.text}>Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.captureButton}
            onPress={takePicture}>
            <Ionicons name="camera" size={36} color="white" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={toggleCameraFacing}>
            <Text style={styles.text}>Flip Camera</Text>
          </TouchableOpacity>
        </View>
      </CameraView>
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
    pointerEvents: 'none',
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
    borderWidth: 2,
    borderColor: 'white',
    backgroundColor: 'transparent',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: 'transparent',
    margin: 64,
    justifyContent: 'space-between',
  },
  button: {
    alignSelf: 'flex-end',
    alignItems: 'center',
    padding: 10,
  },
  text: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
  },
  captureButton: {
    alignSelf: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: 15,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: 'white',
  },
});