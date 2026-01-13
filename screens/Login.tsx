import { View, Text, Alert ,Platform } from 'react-native';
import { useState } from 'react';
import { TextInput, Pressable } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveRole } from '../utils/storage';
const TOKEN_KEY = 'authToken';

export default function Login({
    onSwitch,
    onSuccess,
  }: {
    onSwitch: () => void;
    onSuccess: () => void;
  }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      const res = await fetch('https://aifeed-1.onrender.com/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
  
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
  
      // ✅ Platform-aware token storage
      if (Platform.OS === 'web') {
        await AsyncStorage.setItem(TOKEN_KEY, data.token);
        await saveRole(data.user.role);
      } else {
        await SecureStore.setItemAsync(TOKEN_KEY, data.token);
      }
  
      onSuccess(); // navigate to home
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <View className="flex-1 justify-center px-6 bg-white">
      <Text className="text-3xl font-bold mb-6">Login</Text>

      <TextInput
        placeholder="Email"
        className="border border-gray-300 rounded-xl px-4 py-3 mb-4"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        placeholder="Password"
        secureTextEntry
        className="border border-gray-300 rounded-xl px-4 py-3 mb-6"
        value={password}
        onChangeText={setPassword}
      />

      <Pressable
        onPress={handleLogin}
        className="bg-black py-4 rounded-xl items-center mb-4"
      >
        <Text className="text-white font-semibold">Login</Text>
      </Pressable>

      <Pressable onPress={onSwitch}>
        <Text className="text-center text-indigo-600">
          Don’t have an account? Sign up
        </Text>
      </Pressable>
    </View>
  );
}
