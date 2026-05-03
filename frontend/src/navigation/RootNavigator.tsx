import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAppSelector } from '../redux/hooks';
import { RootState } from '../redux/store';
import { Text, View } from 'react-native';

import { MainTabNavigator } from './MainTabNavigator';

const Stack = createNativeStackNavigator();

// Temporary mock screens
const LoginScreen = () => (
  <View className="flex-1 justify-center items-center bg-white"><Text className="text-xl font-bold">Login Screen</Text></View>
);
const HomeScreen = () => (
  <View className="flex-1 justify-center items-center bg-white"><Text className="text-xl font-bold">Home Screen</Text></View>
);

export const RootNavigator = () => {
  const { isAuthenticated } = useAppSelector((state: RootState) => state.auth);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={LoginScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
