import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView, Dimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Video } from 'expo-av';
import { Audio } from 'expo-av';
import Animated, { 
  useAnimatedStyle, 
  withSpring, 
  interpolate, 
  useAnimatedScrollHandler,
  useSharedValue
} from 'react-native-reanimated';

export default function TestInstructionsScreen({ navigation }) {
  const [status, setStatus] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const videoWidth = Dimensions.get('window').width - 40; // 20px padding on each side
  const videoHeight = (videoWidth * 9) / 16; // 16:9 aspect ratio
  const scrollY = useSharedValue(0);
  const hasScrolledDown = useSharedValue(false);
  const videoRef = React.useRef(null);

  useEffect(() => {
    setupAudio();
    return () => {
      // Cleanup audio when component unmounts
      Audio.setAudioModeAsync({
        playsInSilentModeIOS: false,
        staysActiveInBackground: false,
      });
    };
  }, []);

  const setupAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (error) {
      console.log('Error setting up audio:', error);
    }
  };

  const steps = [
    {
      id: 1,
      title: "Prepare Your Environment",
      description: "Find a well-lit area, preferably with natural lighting. Make sure your hands are clean and dry."
    },
    {
      id: 2,
      title: "Position Your Device",
      description: "Hold your device steady and parallel to the testing surface. Maintain a distance of 6-8 inches from the test strip."
    },
    {
      id: 3,
      title: "Follow Test Protocol",
      description: "Open the test strip package carefully. Place the sample on the designated area following the provided instructions."
    },
    {
      id: 4,
      title: "Capture Image",
      description: "Center the test strip in the camera frame. Ensure there are no shadows or glare on the testing area."
    },
    {
      id: 5,
      title: "Wait for Analysis",
      description: "Hold still while our AI processes your test results. This typically takes 10-15 seconds."
    }
  ];

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (event.contentOffset.y > 100) {
        hasScrolledDown.value = true;
      }
      scrollY.value = event.contentOffset.y;
    },
  });

  const buttonAnimatedStyle = useAnimatedStyle(() => {
    const shouldBeWide = hasScrolledDown.value;

    return {
      transform: [
        {
          scale: withSpring(shouldBeWide ? 1 : 0.8),
        },
      ],
      width: withSpring(shouldBeWide ? '100%' : 60),
      height: withSpring(shouldBeWide ? 56 : 60),
      borderRadius: withSpring(shouldBeWide ? 12 : 30),
      position: 'absolute',
      bottom: 20,
      right: shouldBeWide ? 20 : 20,
      left: shouldBeWide ? 20 : undefined,
    };
  });

  const buttonContentAnimatedStyle = useAnimatedStyle(() => {
    const shouldBeWide = hasScrolledDown.value;

    return {
      opacity: withSpring(shouldBeWide ? 1 : 0),
      transform: [
        {
          translateX: withSpring(shouldBeWide ? 0 : 20),
        },
      ],
    };
  });

  const iconAnimatedStyle = useAnimatedStyle(() => {
    const shouldBeWide = hasScrolledDown.value;

    return {
      transform: [
        {
          scale: withSpring(shouldBeWide ? 0 : 1),
        },
      ],
      opacity: withSpring(shouldBeWide ? 0 : 1),
    };
  });

  const handleTakeTest = () => {
    navigation.navigate('ProductConfirmation', {
      presentation: 'fullScreenModal'
    });
  };

  const handlePlayPress = async () => {
    if (videoRef.current) {
      await videoRef.current.playAsync();
      setIsPlaying(true);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={24} color="#8c52ff" />
        </TouchableOpacity>
        <Text style={styles.title}>How to Take a Test</Text>
      </View>
      
      <Animated.ScrollView 
        style={styles.content}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        <View style={styles.videoContainer}>
          <Video
            ref={videoRef}
            source={require('../assets/How_to_Swallow_a_Pill.mp4')}
            style={[styles.video, { width: videoWidth, height: videoHeight }]}
            useNativeControls={true}
            resizeMode="contain"
            isLooping={true}
            shouldPlay={isPlaying}
            isMuted={false}
            volume={1.0}
            onPlaybackStatusUpdate={status => {
              setStatus(status);
              setIsPlaying(status.isPlaying);
            }}
          />
          {!isPlaying && (
            <TouchableOpacity 
              style={styles.playButtonOverlay}
              onPress={handlePlayPress}
            >
              <View style={styles.playButton}>
                <Feather name="play" size={32} color="white" />
              </View>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>Step-by-Step Guide</Text>
          
          {steps.map((step) => (
            <View key={step.id} style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <View style={styles.stepNumberContainer}>
                  <Text style={styles.stepNumber}>{step.id}</Text>
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
              </View>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </View>
          ))}
        </View>
      </Animated.ScrollView>

      <Animated.View style={[styles.takeTestButton, buttonAnimatedStyle]}>
        <TouchableOpacity 
          style={styles.buttonTouchable}
          onPress={handleTakeTest}
        >
          <Animated.View style={[styles.buttonTextContainer, buttonContentAnimatedStyle]}>
            <Text style={styles.takeTestButtonText}>Take The Test Now</Text>
            <Feather name="arrow-right" size={24} color="white" />
          </Animated.View>
          <Animated.View style={[styles.fabIcon, iconAnimatedStyle]}>
            <Feather name="arrow-right" size={24} color="white" />
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 92, 246, 0.1)',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 12,
    fontFamily: 'Baloo2-ExtraBold',
  },
  content: {
    flex: 1,
  },
  videoContainer: {
    margin: 20,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  video: {
    borderRadius: 12,
  },
  instructionsContainer: {
    padding: 20,
    paddingTop: 0,
  },
  instructionsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
    fontFamily: 'Baloo2-ExtraBold',
  },
  stepContainer: {
    marginBottom: 34,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.1)',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumberContainer: {
    backgroundColor: '#8c52ff',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumber: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Baloo2-ExtraBold',
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },
  stepDescription: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    fontFamily: 'Baloo2-ExtraBold',
  },
  takeTestButton: {
    backgroundColor: '#8c52ff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8c52ff',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
    overflow: 'hidden',
  },
  buttonTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
  },
  takeTestButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginRight: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  fabIcon: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonTouchable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(140, 82, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 