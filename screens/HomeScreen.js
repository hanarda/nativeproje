// screens/HomeScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  FlatList,
  Dimensions,
  Alert,
  Image,
} from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { Feather } from '@expo/vector-icons';
import { Camera } from 'expo-camera';
import Animated, { 
  FadeInDown, 
  FadeInRight, 
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import TipDetailModal from '../components/TipDetailModal';
import { formatDistanceToNow } from 'date-fns';

export default function HomeScreen({ navigation }) {
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const auth = getAuth();
  const user = auth.currentUser;
  const [hasPermission, setHasPermission] = useState(null);
  const scrollY = useSharedValue(0);
  const [lastTestDate, setLastTestDate] = useState('2 days ago');
  const [healthScore, setHealthScore] = useState('92');
  const [weeklyTests, setWeeklyTests] = useState('5');
  const [streak, setStreak] = useState('3');
  const [nextTest, setNextTest] = useState('2h');
  const [accuracy, setAccuracy] = useState('95%');
  const [selectedTip, setSelectedTip] = useState(null);
  const [tipModalVisible, setTipModalVisible] = useState(false);
  const [photoURL, setPhotoURL] = useState(null);

  const cardsData = [
    {
      id: '1',
      title: 'Your Health Status',
      text: 'Regular health monitoring helps maintain your well-being. Start a new test to check your current status.',
      icon: 'activity',
      gradient: ['#8c52ff', '#7C3AED']
    },
    {
      id: '2',
      title: 'Recent Activity',
      text: 'Track your testing history and monitor your progress over time to better understand your health patterns.',
      icon: 'clock',
      gradient: ['#EC4899', '#BE185D']
    },
    {
      id: '3',
      title: 'Health Insights',
      text: 'Get personalized recommendations and insights based on your test results and health data.',
      icon: 'bar-chart-2',
      gradient: ['#10B981', '#059669']
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const windowWidth = Dimensions.get('window').width;

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: 1 - (scrollY.value * 0.01),
      transform: [{ translateY: -scrollY.value * 0.2 }],
    };
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        if (user) {
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, 'Users', user.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const { firstName, lastName, photoURL: userPhotoURL } = userData;
            const fullName = `${firstName || ''} ${lastName || ''}`.trim();
            setUserName(fullName);
            setPhotoURL(userPhotoURL || null);
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  useEffect(() => {
    const fetchLastTestDate = async () => {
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
          createdAt: new Date(doc.data().createdAt)
        }));

        if (imageData.length > 0) {
          // Sort by date descending to get the most recent test
          imageData.sort((a, b) => b.createdAt - a.createdAt);
          const mostRecentTest = imageData[0].createdAt;
          
          // Format the date using date-fns
          const timeAgo = formatDistanceToNow(mostRecentTest, { addSuffix: true });
          setLastTestDate(timeAgo);
        } else {
          setLastTestDate('Take your first test today!');
        }
      } catch (error) {
        console.error('Error fetching last test date:', error);
        setLastTestDate('Error loading');
      }
    };

    fetchLastTestDate();
  }, []);

  const requestCameraPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
    return status === 'granted';
  };

  const handleNewTest = async () => {
    Alert.alert(
      "New Test",
      "Would you like to see instructions on how to take a test?",
      [
        {
          text: "Yes",
          onPress: () => navigation.navigate('TestInstructions', {
            nextScreen: 'ProductConfirmation'
          }),
          style: "default"
        },
        {
          text: "No",
          onPress: async () => {
            const permitted = await requestCameraPermission();
            if (permitted) {
              navigation.navigate('ProductConfirmation', {
                presentation: 'fullScreenModal'
              });
            } else {
              Alert.alert('Permission Required', 'Camera permission is required to take a test');
            }
          }
        }
      ],
      { cancelable: false }
    );
  };

  const tipData = [
    {
      id: '1',
      icon: 'heart',
      text: 'Regular testing improves health tracking',
      longDescription: 'Consistent health monitoring helps identify patterns and early warning signs. By testing regularly, you create a reliable baseline for your health metrics and can better detect any concerning changes. We recommend testing at least 3 times per week for optimal tracking.',
      gradient: ['#F472B6', '#EC4899']
    },
    {
      id: '2',
      icon: 'clock',
      text: 'Best to test at the same time daily',
      longDescription: "Your body's metrics naturally fluctuate throughout the day due to circadian rhythms. Testing at consistent times helps eliminate these variables and provides more comparable results. Morning tests, particularly before eating, often provide the most consistent readings.",
      gradient: ['#818CF8', '#6366F1']
    },
    {
      id: '3',
      icon: 'sun',
      text: 'Natural lighting gives best results',
      longDescription: 'Natural daylight provides the most accurate color representation for our analysis algorithms. When testing, face a window or use outdoor lighting when possible, avoiding harsh artificial lights that can create glare or color distortion. This ensures the most accurate results from your tests.',
      gradient: ['#34D399', '#10B981']
    }
  ];

  const handleTipPress = (tip) => {
    setSelectedTip(tip);
    setTipModalVisible(true);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigation.replace('Login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          onPress={handleLogout}
          style={{ marginRight: 16 }}
        >
          <Feather name="log-out" size={24} color="#fff" />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <Animated.ScrollView 
        style={styles.scrollView}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.15)', 'rgba(139, 92, 246, 0.05)', 'transparent']}
          style={styles.gradientHeader}
        >
          <Animated.View style={[styles.header, headerAnimatedStyle]}>
            {loading ? (
              <ActivityIndicator color="#8c52ff" size="small" />
            ) : (
              <View style={styles.welcomeContainer}>
                <View style={styles.welcomeRow}>
                  <TouchableOpacity 
                    onPress={() => navigation.navigate('Profile')}
                    style={styles.iconContainer}
                  >
                    <Animated.View 
                      entering={FadeInDown.duration(800).springify()} 
                    >
                      {photoURL ? (
                        <Image 
                          source={{ uri: photoURL }} 
                          style={styles.profileImage} 
                        />
                      ) : (
                        <Feather name="smile" size={24} color="#8c52ff" />
                      )}
                    </Animated.View>
                  </TouchableOpacity>
                  <Animated.Text 
                    entering={FadeInDown.duration(800).springify()} 
                    style={styles.greetingText}
                  >
                    Welcome back
                  </Animated.Text>
                </View>
                <Animated.Text 
                  entering={FadeInDown.delay(200).duration(800).springify()} 
                  style={styles.nameText}
                >
                  {userName || 'User'}
                </Animated.Text>
                <Animated.View 
                  entering={FadeInDown.delay(400).duration(800).springify()}
                  style={styles.lastTestContainer}
                >
                  <View style={styles.lastTestIconContainer}>
                    <Feather name="clock" size={14} color="#8c52ff" />
                  </View>
                  <Text style={styles.lastTestText}>Last test: {lastTestDate}</Text>
                </Animated.View>
              </View>
            )}
          </Animated.View>
        </LinearGradient>

        <View style={styles.contentContainer}>
          <View>
            <FlatList
              data={cardsData}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20 }}
              ItemSeparatorComponent={() => <View style={{ width: 20 }} />}
              onMomentumScrollEnd={(event) => {
                const newIndex = Math.round(
                  event.nativeEvent.contentOffset.x / (windowWidth - 40)
                );
                setActiveIndex(newIndex);
              }}
              renderItem={({ item }) => (
                <Animated.View 
                  entering={FadeInRight.delay(parseInt(item.id) * 200).duration(800)}
                  style={[styles.card, { width: windowWidth - 80 }]}
                >
                  <LinearGradient
                    colors={item.gradient}
                    style={styles.cardIconContainer}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Feather name={item.icon} size={24} color="white" />
                  </LinearGradient>
                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardText}>{item.text}</Text>
                  </View>
                </Animated.View>
              )}
              keyExtractor={(item) => item.id}
            />
            <View style={styles.paginationDots}>
              {cardsData.map((_, index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.dot,
                    activeIndex === index && styles.activeDot,
                    {
                      transform: [{ scale: activeIndex === index ? 1 : 0.8 }]
                    }
                  ]}
                />
              ))}
            </View>
          </View>

          <TouchableOpacity 
            style={styles.addButton}
            onPress={handleNewTest}
          >
            <LinearGradient
              colors={['#8c52ff', '#7C3AED']}
              style={styles.buttonGradient}
            >
              <View style={styles.buttonContent}>
                <Feather name="plus-circle" size={24} color="white" />
                <Text style={styles.buttonText}>Add New Test</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.helpButton}
            onPress={() => navigation.navigate('TestInstructions')}
          >
            <View style={styles.helpButtonContent}>
              <Feather name="help-circle" size={20} color="#8c52ff" />
              <Text style={styles.helpButtonText}>How to take a test?</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>Quick Tips</Text>
            {tipData.map((tip, index) => (
              <Animated.View 
                key={tip.id}
                entering={FadeInRight.delay(index * 200).duration(800)}
              >
                <TouchableOpacity 
                  style={styles.tipContainer}
                  onPress={() => handleTipPress(tip)}
                >
                  <LinearGradient
                    colors={tip.gradient}
                    style={styles.tipIconContainer}
                  >
                    <Feather name={tip.icon} size={24} color="white" />
                  </LinearGradient>
                  <View style={styles.tipTextContainer}>
                    <Text style={styles.tipText}>{tip.text}</Text>
                  </View>
                  <Feather name="chevron-right" size={20} color="#8c52ff" style={styles.chevron} />
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>

          <Animated.View 
            entering={FadeInRight.delay(400).duration(800)} 
            style={styles.statsContainer}
          >
            <Text style={styles.infoTitle}>Your Stats</Text>
            <View style={styles.statsRow}>
              <BlurView intensity={20} style={styles.statCard}>
                <Feather name="activity" size={20} color="#8c52ff" />
                <Text style={styles.statTitle}>Health Score</Text>
                <Text style={styles.statValue}>{healthScore}</Text>
              </BlurView>
              <BlurView intensity={20} style={styles.statCard}>
                <Feather name="calendar" size={20} color="#EC4899" />
                <Text style={styles.statTitle}>Last Test</Text>
                <Text style={styles.statValue}>{lastTestDate}</Text>
              </BlurView>
            </View>
            <View style={styles.statsRow}>
              <BlurView intensity={20} style={styles.statCard}>
                <Feather name="check-circle" size={20} color="#10B981" />
                <Text style={styles.statTitle}>Weekly Tests</Text>
                <Text style={styles.statValue}>{weeklyTests}</Text>
              </BlurView>
              <BlurView intensity={20} style={styles.statCard}>
                <Feather name="trending-up" size={20} color="#F59E0B" />
                <Text style={styles.statTitle}>Streak</Text>
                <Text style={styles.statValue}>{streak}d</Text>
              </BlurView>
            </View>
            <View style={styles.statsRow}>
              <BlurView intensity={20} style={styles.statCard}>
                <Feather name="clock" size={20} color="#6366F1" />
                <Text style={styles.statTitle}>Next Test</Text>
                <Text style={styles.statValue}>{nextTest}</Text>
              </BlurView>
              <BlurView intensity={20} style={styles.statCard}>
                <Feather name="target" size={20} color="#EF4444" />
                <Text style={styles.statTitle}>Accuracy</Text>
                <Text style={styles.statValue}>{accuracy}</Text>
              </BlurView>
            </View>
          </Animated.View>
        </View>
      </Animated.ScrollView>
      <TipDetailModal
        visible={tipModalVisible}
        tip={selectedTip}
        onClose={() => setTipModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 10,
    minHeight: 120,
  },
  welcomeContainer: {
    marginTop: 0,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconContainer: {
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 12,
    padding: 8,
    marginRight: 12,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingText: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: '600',
    fontFamily: 'Baloo2-ExtraBold',
  },
  nameText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#8c52ff',
    marginBottom: 12,
    letterSpacing: 0.5,
    fontFamily: 'Baloo2-ExtraBold',
  },
  lastTestContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  lastTestIconContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 6,
    marginRight: 8,
  },
  lastTestText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'Baloo2-ExtraBold',
  },
  contentContainer: {
    padding: 20,
    marginTop: -30,
  },
  card: {
    backgroundColor: '#FAF3E8',
    borderRadius: 20,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.1)',
  },
  cardContent: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    flex: 1,
    height: '100%',
  },
  cardIconContainer: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  cardText: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    fontFamily: 'Baloo2-ExtraBold',
  },
  addButton: {
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#8c52ff',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  infoSection: {
    marginTop: 30,
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  infoTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
    letterSpacing: 0.5,
    fontFamily: 'Baloo2-ExtraBold',
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 8,
  },
  tipIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  tipTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  tipText: {
    fontSize: 17,
    color: '#374151',
    fontWeight: '500',
    letterSpacing: 0.3,
    lineHeight: 24,
    fontFamily: 'Baloo2-ExtraBold',
  },
  chevron: {
    opacity: 0.6,
  },
  paginationDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
    backgroundColor: '#E5E7EB',
    transform: [{ scale: 0.8 }],
  },
  activeDot: {
    backgroundColor: '#8c52ff',
    transform: [{ scale: 1 }],
  },
  gradientHeader: {
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  statsContainer: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 16,
    padding: 15,
    width: '48%',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.1)',
  },
  statTitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 5,
    fontFamily: 'Baloo2-ExtraBold',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#8c52ff',
    marginTop: 5,
    fontFamily: 'Baloo2-ExtraBold',
  },
  buttonGradient: {
    borderRadius: 12,
    padding: 16,
  },
  helpButton: {
    marginHorizontal: 20,
    marginBottom: 30,
    backgroundColor: 'rgba(140, 82, 255, 0.1)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  helpButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpButtonText: {
    color: '#8c52ff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 36,
  },
});