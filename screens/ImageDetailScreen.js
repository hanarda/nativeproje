import React from 'react';
import { 
  StyleSheet, 
  View, 
  Image, 
  Text, 
  ScrollView, 
  Dimensions, 
  ActivityIndicator 
} from 'react-native';
import { format } from 'date-fns';
import { useState } from 'react';

const windowWidth = Dimensions.get('window').width;
const IMAGE_SIZE = windowWidth * 0.8; // Match the camera screen circle size

export default function ImageDetailScreen({ route }) {
  const { imageData } = route.params;
  const [leftImageLoading, setLeftImageLoading] = useState(true);
  const [rightImageLoading, setRightImageLoading] = useState(true);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.date}>
        {format(new Date(imageData.createdAt), 'MMMM d, yyyy')}
      </Text>
      
      <View style={styles.imageSection}>
        <View style={styles.imageSideContainer}>
          <View style={styles.imageWrapper}>
            <Image 
              source={{ uri: imageData.leftImage.imageUrl }}
              style={styles.image}
              resizeMode="cover"
              onLoadStart={() => setLeftImageLoading(true)}
              onLoadEnd={() => setLeftImageLoading(false)}
            />
            {leftImageLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#8B5CF6" />
              </View>
            )}
          </View>
          <Text style={styles.sideTitle}>Left Side</Text>
        </View>
      </View>

      <View style={styles.imageSection}>
        <View style={styles.imageSideContainer}>
          <View style={styles.imageWrapper}>
            <Image 
              source={{ uri: imageData.rightImage.imageUrl }}
              style={styles.image}
              resizeMode="cover"
              onLoadStart={() => setRightImageLoading(true)}
              onLoadEnd={() => setRightImageLoading(false)}
            />
            {rightImageLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#8B5CF6" />
              </View>
            )}
          </View>
          <Text style={styles.sideTitle}>Right Side</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  date: {
    fontSize: 20,
    fontWeight: '600',
    padding: 16,
    textAlign: 'center',
  },
  imageSection: {
    marginBottom: 24,
    alignItems: 'center',
  },
  imageSideContainer: {
    alignItems: 'center',
    gap: 8,
  },
  imageWrapper: {
    width: IMAGE_SIZE,
    aspectRatio: 1,
    borderRadius: IMAGE_SIZE / 2,
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  sideTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#666',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});