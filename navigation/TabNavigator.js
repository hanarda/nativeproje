// navigation/TabNavigator.js
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet } from 'react-native';
import HomeScreen from '../screens/HomeScreen';
import HistoryScreen from '../screens/HistoryScreen';
import { Feather } from '@expo/vector-icons';
import { getAuth, signOut } from 'firebase/auth';
import FAQScreen from '../screens/FAQScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator({ navigation }) {
  const handleLogout = async () => {
    try {
      const auth = getAuth();
      await signOut(auth);
      navigation.replace('Login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#8c52ff',
        tabBarInactiveTintColor: '#94A3B8',
        headerStyle: styles.header,
        headerTintColor: '#fff',
        headerTitleStyle: styles.headerTitle,
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="home" size={24} color={color} />
          ),
          title: 'MorCares'
        }}
      />
      <Tab.Screen 
        name="History" 
        component={HistoryScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="clock" size={24} color={color} />
          ),
          title: 'History'
        }}
      />
      <Tab.Screen 
        name="Store" 
        component={EmptyScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="shopping-bag" size={24} color={color} />
          )
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="user" size={24} color={color} />
          ),
          title: 'Profile'
        }}
      />
      <Tab.Screen 
        name="FAQ" 
        component={FAQScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="help-circle" size={24} color={color} />
          )
        }}
      />
      <Tab.Screen 
        name="Logout" 
        component={EmptyScreen}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            handleLogout();
          },
        }}
        options={{
          tabBarIcon: ({ color }) => (
            <Feather name="log-out" size={24} color={color} />
          )
        }}
      />
    </Tab.Navigator>
  );
}

// Placeholder for empty screens
const EmptyScreen = () => null;

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#fff',
    borderTopWidth: 0,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    height: 60,
    paddingBottom: 8,
  },
  header: {
    backgroundColor: '#8c52ff',
    elevation: 0,
    shadowOpacity: 0,
  },
  headerTitle: {
    fontWeight: 'bold',
    fontSize: 20,
  }
});