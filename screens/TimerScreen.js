import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Dimensions,
  Alert,
  AppState,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  withTiming,
  useSharedValue,
  FadeIn,
} from 'react-native-reanimated';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CIRCLE_LENGTH = 800; // Smaller circle
const R = CIRCLE_LENGTH / (2 * Math.PI); // Radius
const CIRCLE_STROKE_WIDTH = 8; // Thinner stroke

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function TimerScreen({ navigation }) {
  const [showConfirmation, setShowConfirmation] = useState(true);
  const [timerActive, setTimerActive] = useState(false);
  const [timerComplete, setTimerComplete] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(20);
  const [photoTimeRemaining, setPhotoTimeRemaining] = useState(15);
  const [photoTimerActive, setPhotoTimerActive] = useState(false);
  const progress = useSharedValue(0);
  const appState = useRef(AppState.currentState);
  const notificationScheduled = useRef(false);

  useEffect(() => {
    const requestPermissions = async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please enable notifications to receive timer alerts.');
      }
    };

    requestPermissions();
  }, []);

  useEffect(() => {
    let interval;
    if (photoTimerActive && photoTimeRemaining > 0) {
      interval = setInterval(() => {
        setPhotoTimeRemaining((prev) => {
          const newTime = prev - 1;
          if (newTime <= 0) {
            clearInterval(interval);
            Alert.alert(
              "Time's Up",
              "You did not take the pictures in time. Please start the process from the beginning.",
              [
                {
                  text: "OK",
                  onPress: () => {
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'MainApp' }],
                    });
                  }
                }
              ]
            );
            return 0;
          }
          return newTime;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [photoTimerActive, navigation]);

  useEffect(() => {
    let interval;
    if (timerActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => {
          const newTime = prev - 1;
          if (newTime === 10 && !notificationScheduled.current) {
            Notifications.scheduleNotificationAsync({
              content: {
                title: "Timer Almost Up!",
                body: "Your timer is almost up! Get ready to take pictures.",
                priority: 'high',
              },
              trigger: null,
            });
            notificationScheduled.current = true;
          }
          
          if (newTime <= 0) {
            clearInterval(interval);
            setTimerActive(false);
            setTimerComplete(true);
            setPhotoTimerActive(true);
            return 0;
          }
          return newTime;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive]);

  useEffect(() => {
    if (timerActive) {
      progress.value = withTiming(1, { duration: 20 * 1000 });
      const endTime = Date.now() + timeRemaining * 1000;
      AsyncStorage.setItem('timerEndTime', endTime.toString());
    }
  }, [timerActive]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active' &&
        timerActive
      ) {
        const endTime = await AsyncStorage.getItem('timerEndTime');
        if (endTime) {
          const remaining = Math.max(0, Math.floor((parseInt(endTime) - Date.now()) / 1000));
          setTimeRemaining(remaining);
          if (remaining === 0) {
            setTimerActive(false);
          }
        }
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [timerActive]);

  // Add cleanup for photo timer when navigating away
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', () => {
      setPhotoTimerActive(false);
    });

    return unsubscribe;
  }, [navigation]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCLE_LENGTH * (1 - progress.value),
  }));

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleConfirmation = async (confirmed) => {
    if (confirmed) {
      setTimerActive(true);
      setShowConfirmation(false);
      notificationScheduled.current = false;
    } else {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainApp' }],
      });
    }
  };

  const handleStartCapture = () => {
    if (photoTimeRemaining > 0) {
      setPhotoTimerActive(false); // Stop the timer when navigating to camera
      navigation.navigate('Camera', {});
    }
  };

  const handleBackPress = () => {
    if (timerActive) {
      Alert.alert(
        "Warning",
        "If you go back now, you must redo the entire process from the beginning. Are you sure?",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Yes, Go Back",
            style: "destructive",
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'MainApp' }],
              });
            }
          }
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={handleBackPress}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showConfirmation}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalIcon}>
              <Feather name="clock" size={32} color="#8c52ff" />
            </View>
            <Text style={styles.modalTitle}>Start Timer?</Text>
            <Text style={styles.modalText}>
              Are you sure that you want to use the product right now? If you select "Yes", your 20 seconds timer will begin.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonNo]}
                onPress={() => handleConfirmation(false)}
              >
                <Text style={[styles.modalButtonText, styles.modalButtonTextNo]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonYes]}
                onPress={() => handleConfirmation(true)}
              >
                <Text style={styles.modalButtonText}>Start Timer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {(timerActive || timerComplete) && (
        <Animated.View 
          entering={FadeIn.duration(800)} 
          style={styles.timerScreen}
        >
          <View style={styles.timerContainer}>
            <Svg style={styles.timerCircle} width={R * 2 + CIRCLE_STROKE_WIDTH} height={R * 2 + CIRCLE_STROKE_WIDTH}>
              {/* Background circle */}
              <Circle
                cx={R + CIRCLE_STROKE_WIDTH/2}
                cy={R + CIRCLE_STROKE_WIDTH/2}
                r={R}
                stroke="rgba(140, 82, 255, 0.1)"
                strokeWidth={CIRCLE_STROKE_WIDTH}
                fill="none"
              />
              {/* Animated progress circle */}
              <AnimatedCircle
                cx={R + CIRCLE_STROKE_WIDTH/2}
                cy={R + CIRCLE_STROKE_WIDTH/2}
                r={R}
                stroke="#8c52ff"
                strokeWidth={CIRCLE_STROKE_WIDTH}
                strokeDasharray={CIRCLE_LENGTH}
                animatedProps={animatedProps}
                strokeLinecap="round"
                fill="none"
                transform={`rotate(-90 ${R + CIRCLE_STROKE_WIDTH/2} ${R + CIRCLE_STROKE_WIDTH/2})`}
              />
            </Svg>
            <View style={styles.timerContent}>
              <Text style={styles.timerText}>{formatTime(timeRemaining)}</Text>
              <Text style={styles.timerLabel}>Time Remaining</Text>
            </View>
          </View>
          
          <Text style={styles.warningText}>
            When the timer runs out, you must immediately take the photos!
          </Text>
          
          <TouchableOpacity
            style={[
              styles.captureButton,
              timeRemaining === 0 && photoTimeRemaining > 0 
                ? styles.captureButtonActive 
                : styles.captureButtonDisabled
            ]}
            onPress={handleStartCapture}
            disabled={timeRemaining > 0 || photoTimeRemaining <= 0}
          >
            <View style={styles.buttonContent}>
              <Feather 
                name={timeRemaining > 0 ? "lock" : "camera"} 
                size={20} 
                color="white" 
              />
              <Text style={styles.captureButtonText}>
                {timeRemaining > 0 
                  ? 'Locked' 
                  : photoTimeRemaining > 0 
                    ? `Take Photos (${photoTimeRemaining}s)` 
                    : 'Time Expired'}
              </Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    color: '#8c52ff',
    fontSize: 18,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 24,
    width: '85%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(140, 82, 255, 0.1)',
  },
  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(140, 82, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
    fontFamily: 'Baloo2-ExtraBold',
  },
  modalText: {
    color: '#6B7280',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
    fontFamily: 'Baloo2-ExtraBold',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  modalButtonYes: {
    backgroundColor: '#8c52ff',
  },
  modalButtonNo: {
    backgroundColor: 'rgba(140, 82, 255, 0.1)',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    fontFamily: 'Baloo2-ExtraBold',
  },
  modalButtonTextNo: {
    color: '#8c52ff',
    fontFamily: 'Baloo2-ExtraBold',
  },
  timerScreen: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 40,
  },
  timerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerContent: {
    position: 'absolute',
    alignItems: 'center',
  },
  timerText: {
    color: '#1F2937',
    fontSize: 48,
    fontWeight: 'bold',
    letterSpacing: 2,
    fontFamily: 'Baloo2-ExtraBold',
  },
  timerLabel: {
    color: '#8c52ff',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 8,
    opacity: 0.8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  captureButton: {
    width: SCREEN_WIDTH - 48,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#9CA3AF',
    padding: 16,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  captureButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Baloo2-ExtraBold',
  },
  captureButtonActive: {
    backgroundColor: '#8c52ff',
  },
  captureButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  warningText: {
    fontSize: 16,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
    lineHeight: 24,
    fontFamily: 'Baloo2-ExtraBold',
  },
}); 