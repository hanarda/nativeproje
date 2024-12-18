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
} from 'react-native';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { Feather } from '@expo/vector-icons';
import { Camera } from 'expo-camera';

export default function HomeScreen({ navigation }) {
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const auth = getAuth();
  const user = auth.currentUser;
  const [hasPermission, setHasPermission] = useState(null);

  const cardsData = [
    {
      id: '1',
      title: 'Your Health Status',
      text: 'Regular health monitoring helps maintain your well-being. Start a new test to check your current status.',
      icon: 'activity'
    },
    {
      id: '2',
      title: 'Recent Activity',
      text: 'Track your testing history and monitor your progress over time to better understand your health patterns.',
      icon: 'clock'
    },
    {
      id: '3',
      title: 'Health Insights',
      text: 'Get personalized recommendations and insights based on your test results and health data.',
      icon: 'bar-chart-2'
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const windowWidth = Dimensions.get('window').width;

  useEffect(() => {
    const fetchUserName = async () => {
      try {
        if (user) {
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, 'Users', user.uid));
          
          if (userDoc.exists()) {
            setUserName(userDoc.data().fullName);
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserName();
  }, [user]);

  const requestCameraPermission = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
    return status === 'granted';
  };

  const handleNewTest = async () => {
    const permitted = await requestCameraPermission();
    if (permitted) {
      navigation.navigate('Camera');
    } else {
      alert('Camera permission is required to take a test');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          {loading ? (
            <ActivityIndicator color="#8B5CF6" size="small" />
          ) : (
            <Text style={styles.welcomeText}>
              Welcome back,{'\n'}
              <Text style={styles.nameText}>
                {userName || 'User'}
              </Text>
            </Text>
          )}
        </View>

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
                <View style={[styles.card, { width: windowWidth - 80 }]}>
                  <Feather name={item.icon} size={24} color="#8B5CF6" style={styles.cardIcon} />
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardText}>{item.text}</Text>
                </View>
              )}
              keyExtractor={(item) => item.id}
            />
            <View style={styles.paginationDots}>
              {cardsData.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    { backgroundColor: Math.floor(activeIndex) === index ? '#8B5CF6' : '#E5E7EB' }
                  ]}
                />
              ))}
            </View>
          </View>

          <TouchableOpacity 
            style={styles.addButton}
            onPress={handleNewTest}
          >
            <View style={styles.buttonContent}>
              <Feather name="plus-circle" size={24} color="white" />
              <Text style={styles.buttonText}>Add New Test</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>Quick Tips</Text>
            <View style={styles.tipCard}>
              <Feather name="heart" size={20} color="#8B5CF6" />
              <Text style={styles.tipText}>Regular testing improves health tracking</Text>
            </View>
            <View style={styles.tipCard}>
              <Feather name="clock" size={20} color="#8B5CF6" />
              <Text style={styles.tipText}>Best to test at the same time daily</Text>
            </View>
          </View>
        </View>
      </ScrollView>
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
    padding: 20,
    paddingTop: 10,
    minHeight: 80, // Added to prevent layout shift during loading
  },
  welcomeText: {
    fontSize: 24,
    color: '#1F2937',
  },
  nameText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#8B5CF6',
  },
  contentContainer: {
    padding: 20,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
  },
  cardText: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  addButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#8B5CF6',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
    marginBottom: 20,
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
  },
  infoSection: {
    marginTop: 10,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 15,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tipText: {
    fontSize: 16,
    color: '#4B5563',
    marginLeft: 10,
    flex: 1,
  },
  paginationDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  cardIcon: {
    marginBottom: 10,
  },
});