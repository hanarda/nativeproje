import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Image, 
  Text, 
  ScrollView, 
  Dimensions, 
  ActivityIndicator,
  SafeAreaView,
  TouchableOpacity,
  Modal,
  Pressable
} from 'react-native';
import { format } from 'date-fns';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Svg, Circle } from 'react-native-svg';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';

// ============================================================================
// Constants
// ============================================================================
const windowWidth = Dimensions.get('window').width;
const IMAGE_SIZE = (windowWidth - 48) / 2;

// ============================================================================
// Sub-Components
// ============================================================================

/**
 * Circular indicator showing the similarity percentage between two images
 */
const SimilarityIndicator = ({ percentage }) => {
  const size = IMAGE_SIZE * 0.8;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <Animated.View 
      entering={FadeInDown.delay(400).duration(800)}
      style={styles.similarityContainer}
    >
      <View style={styles.similarityHeader}>
        <View style={styles.similarityIconContainer}>
          <Feather name="git-merge" size={24} color="#8c52ff" />
        </View>
        <Text style={styles.similarityTitle}>Similarity Score</Text>
      </View>
      <View style={styles.circleContainer}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#8c52ff"
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={styles.percentageContainer}>
          <Text style={styles.percentageText}>{percentage}%</Text>
          <Text style={styles.similarityLabel}>Match</Text>
        </View>
      </View>
    </Animated.View>
  );
};

// ============================================================================
// Main Component
// ============================================================================
export default function ImageDetailScreen({ route, navigation }) {
  const { imageData } = route.params;
  const [leftImageLoading, setLeftImageLoading] = useState(true);
  const [rightImageLoading, setRightImageLoading] = useState(true);
  const [analysisResults, setAnalysisResults] = useState([]);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Fetch analysis results
  useEffect(() => {
    const fetchAnalysisResults = async () => {
      try {
        const db = getFirestore();
        const storage = getStorage();
        const croppedImagesRef = collection(db, 'CroppedImages');
        
        // Create query to find the matching document
        const q = query(
          croppedImagesRef,
          where('userId', '==', imageData.userId),
          where('productId', '==', imageData.productId)
        );
        
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          // Sort by createdAt to get the most recent document
          const docs = querySnapshot.docs.sort((a, b) => 
            b.data().createdAt.localeCompare(a.data().createdAt)
          );
          
          const mostRecentDoc = docs[0].data();
          console.log('Found document:', mostRecentDoc);

          // Get authenticated URLs for each analysis result
          const authenticatedUrls = await Promise.all(
            mostRecentDoc.analysisResults.map(async (url) => {
              try {
                // Extract the path after '/analysis_results/'
                const pathMatch = url.match(/\/analysis_results\/(.*)/);
                if (!pathMatch) {
                  console.error('Invalid URL format:', url);
                  return null;
                }
                const storagePath = `analysis_results/${pathMatch[1]}`;
                const storageRef = ref(storage, storagePath);
                return await getDownloadURL(storageRef);
              } catch (error) {
                console.error('Error getting download URL:', error);
                return null;
              }
            })
          );

          // Filter out any null values from failed URL fetches
          const validUrls = authenticatedUrls.filter(url => url !== null);
          setAnalysisResults(validUrls);
        } else {
          console.log('No analysis results found');
        }
      } catch (error) {
        console.error('Error fetching analysis results:', error);
      } finally {
        setLoadingAnalysis(false);
      }
    };

    if (imageData?.userId && imageData?.productId) {
      fetchAnalysisResults();
    }
  }, [imageData?.userId, imageData?.productId]);

  // Add debugging
  useEffect(() => {
    console.log('ImageData:', imageData);
    console.log('Analysis Results:', analysisResults);
  }, [imageData, analysisResults]);

  // Helper Functions
  const renderImageSection = (imageUrl, side, loading, setLoading) => (
    <Animated.View 
      entering={FadeInDown.delay(side === 'Left' ? 0 : 200).duration(800)}
      style={styles.imageSection}
    >
      <View style={styles.imageSideContainer}>
        {/* Image Container */}
        <View style={styles.imageWrapper}>
          <LinearGradient
            colors={['rgba(139, 92, 246, 0.1)', 'rgba(139, 92, 246, 0.05)']}
            style={styles.imageGradient}
          >
            <Image 
              source={{ uri: imageUrl }}
              style={styles.image}
              resizeMode="cover"
              onLoadStart={() => setLoading(true)}
              onLoadEnd={() => setLoading(false)}
            />
            {loading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#8c52ff" />
              </View>
            )}
          </LinearGradient>
        </View>

        {/* Side Label */}
        <View style={styles.sideInfoContainer}>
          <View style={styles.iconContainer}>
            <Feather name="camera" size={20} color="#8c52ff" />
          </View>
          <Text style={styles.sideTitle}>{side} Side</Text>
        </View>
        
        {/* Scale Bar */}
        <View style={styles.scaleBarContainer}>
          <LinearGradient
            colors={['#22c55e', '#fbbf24', '#ef4444']}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={styles.scaleBar}
          />
          <View style={styles.indicatorContainer}>
            <View style={styles.indicator} />
          </View>
          <View style={styles.scaleLabels}>
            <Text style={styles.scaleText}>Low</Text>
            <Text style={styles.scaleText}>High</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );

  const handleToggleOverlay = () => {
    setShowOverlay(!showOverlay);
  };

  const handleFullScreen = () => {
    setIsFullScreen(true);
  };

  const FullScreenView = () => (
    <Modal
      animationType="fade"
      transparent={false}
      visible={isFullScreen}
      onRequestClose={() => setIsFullScreen(false)}
    >
      <SafeAreaView style={styles.fullScreenContainer}>
        <View style={styles.fullScreenHeader}>
          <TouchableOpacity 
            onPress={() => setIsFullScreen(false)}
            style={styles.closeButton}
          >
            <Feather name="x" size={24} color="#1F2937" />
          </TouchableOpacity>
        </View>
        <View style={styles.fullScreenContent}>
          <Image
            source={{ uri: showOverlay ? imageData.rightImage.imageUrl : imageData.leftImage.imageUrl }}
            style={styles.fullScreenImage}
            resizeMode="contain"
          />
          <Pressable 
            style={styles.overlayToggle}
            onPressIn={() => setShowOverlay(true)}
            onPressOut={() => setShowOverlay(false)}
          >
            <Feather name="eye" size={24} color="#FFF" />
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );

  const AnalysisResults = () => {
    if (loadingAnalysis) {
      return (
        <Animated.View 
          entering={FadeInDown.delay(300).duration(800)}
          style={styles.analysisSection}
        >
          <View style={styles.differenceHeader}>
            <View style={styles.differenceIconContainer}>
              <Feather name="thermometer" size={24} color="#8c52ff" />
            </View>
            <Text style={styles.differenceTitle}>Temperature Analysis</Text>
          </View>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8c52ff" />
            <Text style={styles.loadingText}>Loading analysis...</Text>
          </View>
        </Animated.View>
      );
    }

    if (!analysisResults || analysisResults.length === 0) {
      return (
        <Animated.View 
          entering={FadeInDown.delay(300).duration(800)}
          style={styles.analysisSection}
        >
          <View style={styles.differenceHeader}>
            <View style={styles.differenceIconContainer}>
              <Feather name="thermometer" size={24} color="#8c52ff" />
            </View>
            <Text style={styles.differenceTitle}>Temperature Analysis</Text>
          </View>
          <View style={styles.noAnalysisContainer}>
            <Text style={styles.noAnalysisText}>No analysis results available</Text>
          </View>
        </Animated.View>
      );
    }

    return (
      <Animated.View 
        entering={FadeInDown.delay(300).duration(800)}
        style={styles.analysisSection}
      >
        <View style={styles.differenceHeader}>
          <View style={styles.differenceIconContainer}>
            <Feather name="thermometer" size={24} color="#8c52ff" />
          </View>
          <Text style={styles.differenceTitle}>Temperature Analysis</Text>
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.analysisScroll}
        >
          {analysisResults.map((imageUrl, index) => (
            <View key={index} style={styles.analysisCard}>
              <Image 
                source={{ uri: imageUrl }}
                style={[
                  styles.analysisImage,
                ]}
                resizeMode="contain"
              />
              <Text style={styles.analysisLabel}>Region {index + 1}</Text>
              <Text style={styles.analysisDescription}>
                Temperature distribution analysis
              </Text>
            </View>
          ))}
        </ScrollView>
      </Animated.View>
    );
  };

  // Render
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Feather name="arrow-left" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Animated.Text 
          entering={FadeInDown.duration(800).springify()}
          style={styles.date}
        >
          {format(new Date(imageData.createdAt), 'MMMM d, yyyy')}
        </Animated.Text>
        <TouchableOpacity onPress={() => handleShare()}>
          <Feather name="share-2" size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.scrollView}>
        {/* Image Sections */}
        <View style={styles.comparisonContainer}>
          {/* Side-by-side view for landscape */}
          <View style={styles.imagesRow}>
            <View style={[styles.imageSideContainer, showOverlay && styles.overlayActive]}>
              {renderImageSection(
                imageData.leftImage.imageUrl,
                'Left',
                leftImageLoading,
                setLeftImageLoading
              )}
            </View>
            <View style={styles.divider} />
            <View style={styles.imageSideContainer}>
              {renderImageSection(
                imageData.rightImage.imageUrl,
                'Right',
                rightImageLoading,
                setRightImageLoading
              )}
            </View>
          </View>
          
          {/* Comparison controls */}
          <View style={styles.controlsContainer}>
            <TouchableOpacity 
              style={[styles.controlButton, showOverlay && styles.controlButtonActive]}
              onPress={handleToggleOverlay}
            >
              <Feather name="eye" size={20} color={showOverlay ? "#FFFFFF" : "#8c52ff"} />
              <Text style={[styles.controlText, showOverlay && styles.controlTextActive]}>
                Toggle Overlay
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={handleFullScreen}
            >
              <Feather name="maximize" size={20} color="#8c52ff" />
              <Text style={styles.controlText}>Full Screen</Text>
            </TouchableOpacity>
          </View>
        </View>

        <AnalysisResults />

        {/* Similarity Score */}
        <View style={styles.analysisSection}>
          <SimilarityIndicator percentage={85} />
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Color Difference</Text>
              <Text style={styles.detailValue}>12%</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Pattern Match</Text>
              <Text style={styles.detailValue}>92%</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Texture Analysis</Text>
              <Text style={styles.detailValue}>88%</Text>
            </View>
          </View>
        </View>
      </ScrollView>
      <FullScreenView />
    </SafeAreaView>
  );
}

// ============================================================================
// Styles
// ============================================================================
const styles = StyleSheet.create({
  // Layout Styles
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  scrollView: {
    flex: 1,
  },
  
  // Header Styles
  gradientHeader: {
    paddingVertical: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  date: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    letterSpacing: 0.5,
    fontFamily: 'Baloo2-ExtraBold',
  },

  // Image Section Styles
  imageSection: {
    marginVertical: 20,
    alignItems: 'center',
  },
  imageSideContainer: {
    alignItems: 'center',
    width: IMAGE_SIZE,
  },
  imageWrapper: {
    width: IMAGE_SIZE,
    aspectRatio: 1,
    borderRadius: IMAGE_SIZE / 2,
    overflow: 'hidden',
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  imageGradient: {
    flex: 1,
    padding: 2,
    borderRadius: IMAGE_SIZE / 2,
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: IMAGE_SIZE / 2,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Side Info Styles
  sideInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  iconContainer: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 12,
    padding: 8,
    marginRight: 12,
  },
  sideTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },

  // Scale Bar Styles
  scaleBarContainer: {
    width: IMAGE_SIZE * 0.8,
    marginTop: 16,
  },
  scaleBar: {
    height: 8,
    borderRadius: 4,
  },
  indicatorContainer: {
    width: '100%',
    height: 0,
    position: 'relative',
  },
  indicator: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#1f2937',
    position: 'absolute',
    top: -8,
    left: '30%',
    transform: [{rotate: '180deg'}],
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  scaleText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    fontFamily: 'Baloo2-ExtraBold',
  },

  // Similarity Indicator Styles
  similarityContainer: {
    marginTop: 32,
    marginBottom: 40,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  similarityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  similarityIconContainer: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 14,
    padding: 10,
    marginRight: 14,
  },
  similarityTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },
  circleContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentageContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  percentageText: {
    fontSize: 38,
    fontWeight: 'bold',
    color: '#8c52ff',
    fontFamily: 'Baloo2-ExtraBold',
  },
  similarityLabel: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 4,
    fontFamily: 'Baloo2-ExtraBold',
  },

  // Comparison Styles
  comparisonContainer: {
    marginTop: 20,
    paddingHorizontal: 16,
    width: '100%',
  },
  imagesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  divider: {
    width: 1,
    height: IMAGE_SIZE * 0.8,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 16,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  controlText: {
    marginLeft: 8,
    color: '#8c52ff',
    fontWeight: '600',
    fontFamily: 'Baloo2-ExtraBold',
  },

  analysisSection: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  
  detailsCard: {
    marginTop: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  
  detailLabel: {
    fontSize: 16,
    color: '#4B5563',
    fontFamily: 'Baloo2-ExtraBold',
  },
  
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },

  overlayActive: {
    opacity: 0.5,
  },

  controlButtonActive: {
    backgroundColor: '#8c52ff',
  },

  controlTextActive: {
    color: '#FFFFFF',
  },

  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
  },

  fullScreenHeader: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },

  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  fullScreenContent: {
    flex: 1,
    justifyContent: 'center',
  },

  fullScreenImage: {
    width: '100%',
    height: '100%',
  },

  overlayToggle: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  differenceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },

  differenceIconContainer: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 12,
    padding: 8,
    marginRight: 12,
  },

  differenceTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },

  analysisScroll: {
    paddingLeft: 20,
  },

  analysisCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 12,
    marginRight: 16,
    width: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    alignItems: 'center',
  },

  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },

  hiddenImage: {
    opacity: 0,
  },

  analysisImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },

  analysisLabel: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },

  noAnalysisContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noAnalysisText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    fontFamily: 'Baloo2-ExtraBold',
  },

  analysisDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    fontFamily: 'Baloo2-ExtraBold',
  },

  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'Baloo2-ExtraBold',
  },
});