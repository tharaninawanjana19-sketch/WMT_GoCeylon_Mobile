import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';

const Tab = createBottomTabNavigator();

// Mock Screens for Tabs
const DiscoverScreen = () => <View className="flex-1 justify-center items-center bg-white"><Text className="text-xl font-bold">Discover</Text></View>;
const SavedScreen = () => <View className="flex-1 justify-center items-center bg-white"><Text className="text-xl font-bold">Saved</Text></View>;
const BookingsScreen = () => <View className="flex-1 justify-center items-center bg-white"><Text className="text-xl font-bold">Bookings</Text></View>;
const ProfileScreen = () => <View className="flex-1 justify-center items-center bg-white"><Text className="text-xl font-bold">Profile</Text></View>;

export const MainTabNavigator = () => {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Discover" component={DiscoverScreen} />
      <Tab.Screen name="Saved" component={SavedScreen} />
      <Tab.Screen name="Bookings" component={BookingsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};
