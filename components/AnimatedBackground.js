// components/AnimatedBackground.js
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function AnimatedBackground(props) {
  // useRef ile animated value'ları oluştur
  const circle1Position = useRef(new Animated.ValueXY({ x: -100, y: -100 })).current;
  const circle2Position = useRef(new Animated.ValueXY({ x: width, y: height/3 })).current;
  const circle3Position = useRef(new Animated.ValueXY({ x: width/2, y: height })).current;

  const circle1Opacity = useRef(new Animated.Value(0)).current;
  const circle2Opacity = useRef(new Animated.Value(0)).current;
  const circle3Opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animation sequence
    Animated.parallel([
      // Circle 1 animation
      Animated.sequence([
        Animated.timing(circle1Opacity, {
          toValue: 0.15,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(circle1Position, {
              toValue: { x: 0, y: 0 },
              duration: 15000,
              useNativeDriver: true,
            }),
            Animated.timing(circle1Position, {
              toValue: { x: -100, y: -100 },
              duration: 15000,
              useNativeDriver: true,
            }),
          ])
        ),
      ]),
      // Circle 2 animation
      Animated.sequence([
        Animated.timing(circle2Opacity, {
          toValue: 0.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(circle2Position, {
              toValue: { x: width - 200, y: height/3 - 100 },
              duration: 20000,
              useNativeDriver: true,
            }),
            Animated.timing(circle2Position, {
              toValue: { x: width, y: height/3 },
              duration: 20000,
              useNativeDriver: true,
            }),
          ])
        ),
      ]),
      // Circle 3 animation
      Animated.sequence([
        Animated.timing(circle3Opacity, {
          toValue: 0.12,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(circle3Position, {
              toValue: { x: width/2 - 100, y: height - 200 },
              duration: 18000,
              useNativeDriver: true,
            }),
            Animated.timing(circle3Position, {
              toValue: { x: width/2, y: height },
              duration: 18000,
              useNativeDriver: true,
            }),
          ])
        ),
      ]),
    ]).start();
  }, []);

  return (
    <View style={[styles.container, props.style]}>
      <Animated.View
        style={[
          styles.circle,
          styles.circle1,
          {
            transform: circle1Position.getTranslateTransform(),
            opacity: circle1Opacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.circle,
          styles.circle2,
          {
            transform: circle2Position.getTranslateTransform(),
            opacity: circle2Opacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.circle,
          styles.circle3,
          {
            transform: circle3Position.getTranslateTransform(),
            opacity: circle3Opacity,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    borderRadius: 300,
  },
  circle1: {
    width: 600,
    height: 600,
    backgroundColor: '#8c52ff',
  },
  circle2: {
    width: 500,
    height: 500,
    backgroundColor: '#9333EA',
  },
  circle3: {
    width: 400,
    height: 400,
    backgroundColor: '#7C3AED',
  },
});