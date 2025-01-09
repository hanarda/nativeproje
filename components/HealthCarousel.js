// components/HealthCarousel.js
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  TouchableWithoutFeedback,
} from 'react-native';
import { Feather } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 40; // Full width minus padding
const CARD_MARGIN = 20;

export default function HealthCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const position = useRef(new Animated.Value(0)).current;

  const cards = [
    {
      title: 'Your Health Status',
      text: 'Regular health monitoring helps maintain your well-being. Start a new test to check your current status.',
      icon: 'activity'
    },
    {
      title: 'Recent Activity',
      text: 'Track your health progress over time. View detailed reports and analytics of your previous tests.',
      icon: 'bar-chart-2'
    },
    {
      title: 'Upcoming Tests',
      text: 'Stay on schedule with your health monitoring. Plan your next test and set reminders.',
      icon: 'calendar'
    }
  ];

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, { dx }) => {
        position.setValue(dx);
      },
      onPanResponderRelease: (_, { dx }) => {
        if (Math.abs(dx) > CARD_WIDTH * 0.2) {
          const newIndex = dx > 0 ? currentIndex - 1 : currentIndex + 1;
          if (newIndex >= 0 && newIndex < cards.length) {
            Animated.timing(position, {
              toValue: dx > 0 ? CARD_WIDTH : -CARD_WIDTH,
              duration: 250,
              useNativeDriver: true,
            }).start(() => {
              setCurrentIndex(newIndex);
              position.setValue(0);
            });
          } else {
            Animated.spring(position, {
              toValue: 0,
              useNativeDriver: true,
            }).start();
          }
        } else {
          Animated.spring(position, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  return (
    <View style={styles.container}>
      <View style={styles.carousel}>
        <Animated.View
          style={[
            styles.cardContainer,
            {
              transform: [{ translateX: position }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          {cards.map((card, index) => (
            <TouchableWithoutFeedback key={index}>
              <View style={[styles.card, index === currentIndex && styles.activeCard]}>
                <View style={styles.iconContainer}>
                  <Feather name={card.icon} size={24} color="#8c52ff" />
                </View>
                <Text style={styles.cardTitle}>{card.title}</Text>
                <Text style={styles.cardText}>{card.text}</Text>
              </View>
            </TouchableWithoutFeedback>
          ))}
        </Animated.View>
      </View>
      
      <View style={styles.pagination}>
        {cards.map((_, index) => (
          <View
            key={index}
            style={[
              styles.paginationDot,
              index === currentIndex && styles.paginationDotActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  carousel: {
    height: 180,
    overflow: 'hidden',
  },
  cardContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginRight: CARD_MARGIN,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  activeCard: {
    shadowOpacity: 0.2,
    elevation: 4,
  },
  iconContainer: {
    marginBottom: 10,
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
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: '#8c52ff',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});