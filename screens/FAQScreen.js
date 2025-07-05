import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  LayoutAnimation, 
  Platform, 
  UIManager,
  SafeAreaView 
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

// FAQ data with gradients matching your color scheme
const faqData = [
  {
    question: "How often should I check my tests?",
    answer: "It's recommended to perform a self-examination of your tests every 1-2 months. Regular monitoring helps detect any changes early. Use our app to track changes consistently.",
    gradient: ['#8c52ff', '#6D28D9'],
    icon: 'calendar'
  },
  {
    question: "What changes should I look for in my tests?",
    answer: "Remember the ABCDE rule: Asymmetry, Border irregularity, Color variation, Diameter larger than 6mm, and Evolving size/shape/color. If you notice any of these changes, consult a healthcare provider.",
    gradient: ['#EC4899', '#BE185D'],
    icon: 'eye'
  },
  {
    question: "How do I take the best photos of my tests?",
    answer: "Ensure good lighting, keep the camera steady, and use the guide circle in our camera view. Take photos from the same distance and angle each time for better comparison. Make sure the test is centered in the circle.",
    gradient: ['#10B981', '#047857'],
    icon: 'camera'
  },
  {
    question: "How secure are my photos?",
    answer: "Your photos are encrypted and securely stored in our cloud storage. Only you can access your photos through your account. We follow strict privacy guidelines and never share your data with third parties.",
    gradient: ['#F472B6', '#EC4899'],
    icon: 'lock'
  },
  {
    question: "Can I share my test history with my doctor?",
    answer: "Yes! You can access your complete history of test photos and show them to your healthcare provider during consultations. This helps them track changes over time more effectively.",
    gradient: ['#818CF8', '#6366F1'],
    icon: 'share-2'
  },
  {
    question: "What if I notice a concerning change?",
    answer: "If you notice any concerning changes in your tests, don't panic. Schedule an appointment with a doctor or your primary care physician for a professional evaluation.",
    gradient: ['#34D399', '#10B981'],
    icon: 'alert-circle'
  }
];

const FAQItem = ({ item, isOpen, onPress, index }) => {
  return (
    <Animated.View
      entering={FadeInRight.delay(index * 100).duration(600)}
    >
      <TouchableOpacity 
        style={[styles.faqItem, isOpen && styles.faqItemOpen]} 
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.questionRow}>
          <LinearGradient
            colors={item.gradient}
            style={styles.iconContainer}
          >
            <Feather name={item.icon} size={20} color="white" />
          </LinearGradient>
          <Text style={styles.questionText}>{item.question}</Text>
          <Feather 
            name={isOpen ? "chevron-up" : "chevron-down"} 
            size={24} 
            color="#8c52ff" 
          />
        </View>
        
        {isOpen && (
          <View style={styles.answerContainer}>
            <Text style={styles.answerText}>{item.answer}</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function FAQScreen() {
  const [openItems, setOpenItems] = useState(new Set());

  const toggleItem = (index) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const newOpenItems = new Set(openItems);
    if (newOpenItems.has(index)) {
      newOpenItems.delete(index);
    } else {
      newOpenItems.add(index);
    }
    setOpenItems(newOpenItems);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.15)', 'rgba(139, 92, 246, 0.05)', 'transparent']}
          style={styles.gradientHeader}
        >
          <Animated.View 
            entering={FadeInDown.duration(800).springify()}
            style={styles.header}
          >
            <Text style={styles.headerTitle}>Frequently Asked Questions</Text>
            <Text style={styles.headerSubtitle}>
              Find answers to common questions about test monitoring and using our app
            </Text>
          </Animated.View>
        </LinearGradient>

        <View style={styles.faqContainer}>
          {faqData.map((item, index) => (
            <FAQItem
              key={index}
              item={item}
              isOpen={openItems.has(index)}
              onPress={() => toggleItem(index)}
              index={index}
            />
          ))}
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
  gradientHeader: {
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  header: {
    padding: 24,
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#8c52ff',
    marginBottom: 12,
    letterSpacing: 0.5,
    fontFamily: 'Baloo2-ExtraBold',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    fontFamily: 'Baloo2-ExtraBold',
  },
  faqContainer: {
    padding: 20,
    marginTop: -30,
  },
  faqItem: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.1)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  questionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginRight: 12,
    fontFamily: 'Baloo2-ExtraBold',
  },
  answerContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.1)',
  },
  answerText: {
    fontSize: 14,
    lineHeight: 24,
    color: '#6B7280',
    paddingLeft: 52, // Aligns with question text (icon width + margin)
    fontFamily: 'Baloo2-ExtraBold',
  },
}); 