import React from 'react';
import { 
  StyleSheet, 
  View, 
  Image, 
  Text, 
  ScrollView, 
  Dimensions 
} from 'react-native';
import { format } from 'date-fns';

const windowWidth = Dimensions.get('window').width;

export default function ImageDetailScreen({ route }) {
  const { imageData } = route.params;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.date}>
        {format(new Date(imageData.createdAt), 'MMMM d, yyyy')}
      </Text>
      
      <View style={styles.imageSection}>
        <Text style={styles.sideTitle}>Left Side</Text>
        <Image 
          source={{ uri: imageData.leftImage.imageUrl }}
          style={styles.image}
          resizeMode="contain"
        />
      </View>

      <View style={styles.imageSection}>
        <Text style={styles.sideTitle}>Right Side</Text>
        <Image 
          source={{ uri: imageData.rightImage.imageUrl }}
          style={styles.image}
          resizeMode="contain"
        />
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
  },
  sideTitle: {
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  image: {
    width: windowWidth,
    height: windowWidth,
    backgroundColor: '#f0f0f0',
  },
});