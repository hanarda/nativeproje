// App.js
import React, { useState, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import TabNavigator from './navigation/TabNavigator';
import './config/firebase';
import HomeScreen from './screens/HomeScreen';
import CameraScreen from './screens/CameraScreen';
import ImageDetailScreen from './screens/ImageDetailScreen';
import ProfileScreen from './screens/ProfileScreen';
import TestInstructionsScreen from './screens/TestInstructionsScreen';
import TimerScreen from './screens/TimerScreen';
import ProductConfirmationScreen from './screens/ProductConfirmationScreen';
import { useFonts } from 'expo-font';
import { Text, TextInput } from 'react-native';

const Stack = createNativeStackNavigator();

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [fontsLoaded] = useFonts({
    'Baloo2-ExtraBold': require('./assets/fonts/Baloo2-ExtraBold.ttf'),
  });

  if (Text.defaultProps == null) Text.defaultProps = {};
  if (TextInput.defaultProps == null) TextInput.defaultProps = {};
  Text.defaultProps.style = { fontFamily: 'Baloo2-ExtraBold' };
  TextInput.defaultProps.style = { fontFamily: 'Baloo2-ExtraBold' };

  useEffect(() => {
    const checkAuthStatus = async () => {
      const userToken = await getUserToken();
      setIsAuthenticated(!!userToken);
    };

    checkAuthStatus();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator 
          initialRouteName={isAuthenticated ? "MainApp" : "Login"}
          screenOptions={{
            headerShown: false
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen name="MainApp" component={TabNavigator} />
          <Stack.Screen name="Timer" component={TimerScreen} />
          <Stack.Screen name="Camera" component={CameraScreen} />
          <Stack.Screen 
            name="ImageDetail" 
            component={ImageDetailScreen}
            options={{
              headerShown: false,
              title: 'Image Details',
              headerStyle: {
                backgroundColor: '#8c52ff',
              },
              headerTintColor: '#fff',
              headerTitleStyle: {
                fontWeight: 'bold',
              },
            }}
          />
          <Stack.Screen 
            name="Profile" 
            component={ProfileScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen 
            name="TestInstructions" 
            component={TestInstructionsScreen}
          />
          <Stack.Screen 
            name="ProductConfirmation" 
            component={ProductConfirmationScreen}
            options={{
              headerShown: false,
              presentation: 'fullScreenModal'
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

async function getUserToken() {
  return null; // Replace with your auth logic
}