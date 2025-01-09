import React, { useEffect } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

export default function TipDetailModal({ visible, tip, onClose }) {
  const spinValue = new Animated.Value(0);

  useEffect(() => {
    if (visible) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(spinValue, {
            toValue: 1,
            duration: 2000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [visible]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getIconColor = (icon) => {
    switch (icon) {
      case 'heart':
        return '#EC4899';
      case 'clock':
        return '#6366F1';
      case 'sun':
        return '#10B981';
      default:
        return '#8c52ff';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <BlurView intensity={20} style={styles.modalContent}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Feather name="x" size={24} color="#1F2937" />
          </TouchableOpacity>
          
          <View style={styles.animationContainer}>
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Feather 
                name={tip?.icon || 'info'} 
                size={64} 
                color={getIconColor(tip?.icon)}
              />
            </Animated.View>
            <View style={styles.iconBackground}>
              <Feather 
                name={tip?.icon || 'info'} 
                size={120} 
                color={getIconColor(tip?.icon) + '20'} // 20 is hex for 12% opacity
              />
            </View>
          </View>

          <Text style={styles.tipTitle}>{tip?.text}</Text>
          
          <Text style={styles.tipDescription}>
            {tip?.longDescription}
          </Text>
        </BlurView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
    minHeight: '70%',
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 10,
  },
  animationContainer: {
    height: 200,
    marginVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBackground: {
    position: 'absolute',
    zIndex: -1,
    opacity: 0.2,
  },
  tipTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  tipDescription: {
    fontSize: 16,
    lineHeight: 24,
    color: '#4B5563',
    textAlign: 'center',
    paddingHorizontal: 10,
  },
});