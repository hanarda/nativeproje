import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  FlatList, 
  Image, 
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Dimensions
} from 'react-native';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { format } from 'date-fns';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const windowWidth = Dimensions.get('window').width;

export default function HistoryScreen({ navigation }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingStates, setLoadingStates] = useState({});
  const [stats, setStats] = useState({
    totalTests: 0,
    thisWeek: 0,
    thisMonth: 0,
    streak: 0
  });

  useEffect(() => {
    fetchImages();
  }, []);

  const fetchImages = async () => {
    try {
      const auth = getAuth();
      const db = getFirestore();
      
      const imagesRef = collection(db, 'Images');
      const q = query(
        imagesRef,
        where('userId', '==', auth.currentUser.uid)
      );

      const querySnapshot = await getDocs(q);
      const imageData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: new Date(doc.data().createdAt)
      }));

      imageData.sort((a, b) => b.createdAt - a.createdAt);

      setImages(imageData);
      
      // Calculate stats
      setStats({
        totalTests: imageData.length,
        thisWeek: imageData.filter(img => {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return img.createdAt > weekAgo;
        }).length,
        thisMonth: imageData.filter(img => {
          const monthAgo = new Date();
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          return img.createdAt > monthAgo;
        }).length,
        streak: calculateStreak(imageData)
      });

      setLoading(false);
    } catch (error) {
      console.error('Error fetching images:', error);
      setLoading(false);
    }
  };

  const calculateStreak = (data) => {
    // Basic streak calculation
    return data.length > 0 ? Math.min(data.length, 7) : 0;
  };

  const renderImageCard = ({ item, index }) => {
    return (
      <Animated.View
        entering={FadeInRight.delay(index * 100).duration(600)}
      >
        <TouchableOpacity 
          style={styles.card}
          onPress={() => navigation.navigate('ImageDetail', { imageData: item })}
        >
          <BlurView intensity={40} tint="light" style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={styles.dateTimeContainer}>
                <Text style={styles.dateText}>
                  {format(item.createdAt, 'MMMM d, yyyy')}
                </Text>
                <Text style={styles.timeText}>
                  {format(item.createdAt, 'h:mm a')}
                </Text>
              </View>
              <View style={styles.resultContainer}>
                <Text style={styles.resultText}>Test Result: </Text>
                <Text style={styles.resultValue}>95%</Text>
              </View>
            </View>
            <View style={styles.imageContainer}>
              <View style={styles.imageSideContainer}>
                <View style={styles.imageWrapper}>
                  <Image 
                    source={{ uri: item.leftImage.imageUrl }} 
                    style={styles.image}
                    resizeMode="cover"
                    onLoadStart={() => setLoadingStates(prev => ({ ...prev, [`${item.id}-left`]: true }))}
                    onLoadEnd={() => setLoadingStates(prev => ({ ...prev, [`${item.id}-left`]: false }))}
                  />
                  {loadingStates[`${item.id}-left`] && (
                    <View style={styles.loadingOverlay}>
                      <ActivityIndicator size="large" color="#8c52ff" />
                    </View>
                  )}
                </View>
                <Text style={styles.sideLabelText}>Left</Text>
              </View>
              <View style={styles.imageSideContainer}>
                <View style={styles.imageWrapper}>
                  <Image 
                    source={{ uri: item.rightImage.imageUrl }} 
                    style={styles.image}
                    resizeMode="cover"
                    onLoadStart={() => setLoadingStates(prev => ({ ...prev, [`${item.id}-right`]: true }))}
                    onLoadEnd={() => setLoadingStates(prev => ({ ...prev, [`${item.id}-right`]: false }))}
                  />
                  {loadingStates[`${item.id}-right`] && (
                    <View style={styles.loadingOverlay}>
                      <ActivityIndicator size="large" color="#8c52ff" />
                    </View>
                  )}
                </View>
                <Text style={styles.sideLabelText}>Right</Text>
              </View>
            </View>
            <View style={styles.cardFooter}>
              <Feather name="chevron-right" size={20} color="#8c52ff" />
            </View>
          </BlurView>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8c52ff" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View 
        entering={FadeInDown.duration(800).springify()}
        style={styles.statsContainer}
      >
        <View style={styles.statsRow}>
          <TouchableOpacity style={styles.statCardWrapper}>
            <View style={styles.statCard}>
              <BlurView intensity={40} tint="light" style={styles.statCardContent}>
                <View style={[styles.statIconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
                  <Feather name="camera" size={24} color="#8c52ff" />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={styles.statValue}>{stats.totalTests}</Text>
                  <Text style={styles.statTitle}>Total Tests</Text>
                </View>
              </BlurView>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.statCardWrapper}>
            <View style={styles.statCard}>
              <BlurView intensity={40} tint="light" style={styles.statCardContent}>
                <View style={[styles.statIconContainer, { backgroundColor: 'rgba(236, 72, 153, 0.15)' }]}>
                  <Feather name="calendar" size={24} color="#EC4899" />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={styles.statValue}>{stats.thisWeek}</Text>
                  <Text style={styles.statTitle}>This Week</Text>
                </View>
              </BlurView>
            </View>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <FlatList
        data={images}
        renderItem={renderImageCard}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="camera-off" size={48} color="#8c52ff" />
            <Text style={styles.emptyText}>No images found</Text>
            <Text style={styles.emptySubText}>Start by taking your first test</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  statsContainer: {
    padding: 20,
    paddingTop: 10,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  statCardWrapper: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    height: 120,
    backgroundColor: '#F4F4F5',
  },
  statCard: {
    borderRadius: 24,
    overflow: 'hidden',
    height: '100%',
    backgroundColor: '#ded7e0',
  },
  statCardContent: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: '100%',
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  statTitle: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  listContainer: {
    padding: 20,
  },
  card: {
    marginBottom: 20,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    backgroundColor: '#FFF8F0',
  },
  cardContent: {
    padding: 20,
    backgroundColor: 'rgba(255, 248, 240, 0.9)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dateTimeContainer: {
    flexDirection: 'column',
  },
  dateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  timeText: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  resultContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  resultValue: {
    fontSize: 16,
    color: '#8c52ff',
    fontWeight: '700',
  },
  cardFooter: {
    marginTop: 16,
    alignItems: 'flex-end',
  },
  imageContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 8,
  },
  imageSideContainer: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  imageWrapper: {
    aspectRatio: 1,
    width: '100%',
    borderRadius: windowWidth * 0.4,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
    borderRadius: windowWidth * 0.4,
  },
  sideLabelText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAF3E8',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
    marginTop: 20,
  },
  emptySubText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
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