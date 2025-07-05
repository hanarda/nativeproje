import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const EDITABLE_FIELDS = {
  firstName: { label: 'First Name', type: 'text' },
  lastName: { label: 'Last Name', type: 'text' },
  gender: { 
    label: 'Gender', 
    type: 'select',
    options: ['Male', 'Female', 'Non-binary'] 
  },
  email: { label: 'Email', type: 'text' },
  phone: { label: 'Phone', type: 'text' },
  dateOfBirth: { label: 'Date of Birth', type: 'text' },
  address: { label: 'Address', type: 'text' },
  city: { label: 'City', type: 'text' },
  country: { label: 'Country', type: 'text' },
  feedback: { label: 'Feedback', type: 'textarea' },
  rating: { label: 'Rating', type: 'rating' },
};

export default function ProfileScreen({ navigation }) {
  const [userData, setUserData] = useState({
    firstName: '',
    lastName: '',
    gender: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    address: '',
    city: '',
    country: '',
    feedback: '',
    rating: 5,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [showSendButton, setShowSendButton] = useState(false);
  const [photoURL, setPhotoURL] = useState(null);
  const auth = getAuth();
  const user = auth.currentUser;

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      if (user) {
        const db = getFirestore();
        const userDoc = await getDoc(doc(db, 'Users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setPhotoURL(data.photoURL || null);
          // Only set the editable fields
          const editableData = Object.keys(EDITABLE_FIELDS).reduce((acc, key) => {
            acc[key] = data[key] || '';
            return acc;
          }, {});
          setUserData(editableData);
        }
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const handleSave = async () => {
    try {
      const db = getFirestore();
      await updateDoc(doc(db, 'Users', user.uid), userData);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating user data:', error);
    }
  };

  const handleFeedbackSubmit = async () => {
    try {
      const db = getFirestore();
      await addDoc(collection(db, 'Feedback'), {
        userId: user.uid,
        feedback: feedbackText,
        rating: feedbackRating,
        timestamp: serverTimestamp(),
      });
      
      // Clear the feedback after submission
      setFeedbackText('');
      setFeedbackRating(5);
      setShowSendButton(false);
      
      // Optional: Show success message
      Alert.alert('Success', 'Thank you for your feedback!');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      Alert.alert('Error', 'Failed to submit feedback. Please try again.');
    }
  };

  const handleImagePick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled) {
        const storage = getStorage();
        const imageRef = ref(storage, `profilePhotos/${user.uid}`);
        
        const response = await fetch(result.assets[0].uri);
        const blob = await response.blob();
        
        await uploadBytes(imageRef, blob);
        const downloadURL = await getDownloadURL(imageRef);
        
        setPhotoURL(downloadURL);
        await updateDoc(doc(getFirestore(), 'Users', user.uid), {
          photoURL: downloadURL,
        });
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image');
    }
  };

  const renderStars = (isForFeedback = false) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => {
              if (isForFeedback) {
                setFeedbackRating(star);
                setShowSendButton(true);
              } else if (isEditing) {
                setUserData(prev => ({ ...prev, rating: star }));
              }
            }}
            disabled={!isForFeedback && !isEditing}
          >
            <Feather
              name={star <= (isForFeedback ? feedbackRating : userData.rating) ? "star" : "star"}
              size={24}
              color={star <= (isForFeedback ? feedbackRating : userData.rating) ? "#8c52ff" : "#E5E7EB"}
              style={styles.star}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderField = (key, value, index) => {
    const field = EDITABLE_FIELDS[key];
    
    if (key === 'feedback' || key === 'rating') {
      if (key === 'feedback') {
        return (
          <Animated.View
            key={key}
            entering={FadeInDown.delay(index * 100).duration(800)}
            style={styles.feedbackContainer}
          >
            <Text style={styles.feedbackTitle}>How was your experience?</Text>
            <Text style={styles.feedbackSubtitle}>Please share your thoughts with us</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={feedbackText}
              onChangeText={(text) => {
                setFeedbackText(text);
                setShowSendButton(text.trim().length > 0);
              }}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Your feedback helps us improve our services..."
              placeholderTextColor="#9CA3AF"
            />
            <View style={styles.ratingContainer}>
              <Text style={styles.ratingTitle}>Rate your experience</Text>
              {renderStars(true)}
            </View>
            {showSendButton && (
              <TouchableOpacity
                style={styles.sendButton}
                onPress={handleFeedbackSubmit}
              >
                <Text style={styles.sendButtonText}>Send Feedback</Text>
              </TouchableOpacity>
            )}
          </Animated.View>
        );
      }
      if (key === 'rating') return null;
    }

    if (field.type === 'rating') {
      return (
        <Animated.View
          key={key}
          entering={FadeInDown.delay(index * 100).duration(800)}
          style={styles.inputContainer}
        >
          <Text style={styles.label}>{field.label}</Text>
          {renderStars()}
        </Animated.View>
      );
    }

    if (field.type === 'textarea') {
      return (
        <Animated.View
          key={key}
          entering={FadeInDown.delay(index * 100).duration(800)}
          style={styles.inputContainer}
        >
          <Text style={styles.label}>{field.label}</Text>
          <TextInput
            style={[styles.input, styles.textArea, !isEditing && styles.inputDisabled]}
            value={value}
            onChangeText={(text) => setUserData(prev => ({ ...prev, [key]: text }))}
            editable={isEditing}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </Animated.View>
      );
    }

    if (field.type === 'select') {
      return (
        <Animated.View
          key={key}
          entering={FadeInDown.delay(index * 100).duration(800)}
          style={styles.inputContainer}
        >
          <Text style={styles.label}>{field.label}</Text>
          <View style={[styles.selectContainer, !isEditing && styles.inputDisabled]}>
            {field.options.map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.selectOption,
                  value === option && styles.selectOptionSelected
                ]}
                onPress={() => isEditing && setUserData(prev => ({ ...prev, [key]: option }))}
                disabled={!isEditing}
              >
                <Text style={[
                  styles.selectOptionText,
                  value === option && styles.selectOptionTextSelected
                ]}>
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      );
    }

    return (
      <Animated.View
        key={key}
        entering={FadeInDown.delay(index * 100).duration(800)}
        style={styles.inputContainer}
      >
        <Text style={styles.label}>{field.label}</Text>
        <TextInput
          style={[styles.input, !isEditing && styles.inputDisabled]}
          value={value}
          onChangeText={(text) => setUserData(prev => ({ ...prev, [key]: text }))}
          editable={isEditing}
        />
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['rgba(139, 92, 246, 0.15)', 'rgba(139, 92, 246, 0.05)', 'transparent']}
        style={styles.gradientHeader}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Feather name="arrow-left" size={24} color="#8c52ff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <TouchableOpacity
            onPress={() => isEditing ? handleSave() : setIsEditing(true)}
            style={styles.editButton}
          >
            <Feather name={isEditing ? "check" : "edit"} size={24} color="#8c52ff" />
          </TouchableOpacity>
        </View>

        <View style={styles.profilePhotoContainer}>
          <TouchableOpacity 
            onPress={isEditing ? handleImagePick : null}
            style={styles.photoWrapper}
          >
            {photoURL ? (
              <Image source={{ uri: photoURL }} style={styles.profilePhoto} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Feather name="user" size={40} color="#8c52ff" />
              </View>
            )}
            {isEditing && (
              <View style={styles.editPhotoButton}>
                <Feather name="camera" size={16} color="white" />
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.userName}>
            {`${userData.firstName || ''} ${userData.lastName || ''}`.trim() || 'Your Name'}
          </Text>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {Object.entries(userData).map(([key, value], index) => 
          renderField(key, value, index)
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  gradientHeader: {
    paddingTop: 10,
    paddingBottom: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },
  backButton: {
    padding: 8,
  },
  editButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  bottomPadding: {
    height: 20,
  },
  inputContainer: {
    marginBottom: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  label: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    fontFamily: 'Baloo2-ExtraBold',
  },
  inputDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  star: {
    marginRight: 8,
  },
  feedbackContainer: {
    marginTop: 30,
    marginBottom: 16,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  feedbackTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  feedbackSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    fontFamily: 'Baloo2-ExtraBold',
  },
  ratingContainer: {
    marginBottom: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  ratingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
    fontFamily: 'Baloo2-ExtraBold',
  },
  sendButton: {
    backgroundColor: '#8c52ff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  sendButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Baloo2-ExtraBold',
  },
  profilePhotoContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  photoWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
    marginBottom: 16,
  },
  profilePhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: 'white',
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editPhotoButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#8c52ff',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    fontFamily: 'Baloo2-ExtraBold',
  },
  selectContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  selectOption: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  selectOptionSelected: {
    backgroundColor: '#8c52ff',
  },
  selectOptionText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'Baloo2-ExtraBold',
  },
  selectOptionTextSelected: {
    color: 'white',
  },
});