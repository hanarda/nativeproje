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

const Stack = createNativeStackNavigator();

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Check if the user is authenticated
    // This could be a call to an authentication service or checking local storage
    const checkAuthStatus = async () => {
      // Example: check local storage or an auth service
      const userToken = await getUserToken(); // Replace with your auth check logic
      setIsAuthenticated(!!userToken);
    };

    checkAuthStatus();
  }, []);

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
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

// Helper function to simulate checking authentication status
async function getUserToken() {
  // Replace this with your actual logic to get the user token
  return null; // or return a token if authenticated
}