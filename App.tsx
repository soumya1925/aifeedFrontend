import { Text, View, Pressable } from 'react-native';
import { useEffect, useState } from 'react';
import { getToken, removeToken } from './utils/storage';
import './global.css';

import Login from './screens/Login';
import Signup from './screens/Signup';
import Home from './screens/Home';
import { SafeAreaProvider  } from 'react-native-safe-area-context';
import { StatusBar, Platform } from 'react-native';
export default function App() {
  
  const [screen, setScreen] = useState<'login' | 'signup' | 'home'>('login');

  

  // ✅ Auto-login if token exists
  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (token) setScreen('home');
    })();
  }, []);

  const handleLogout = async () => {
    await removeToken();
    setScreen('login');
  };
  
  
  return (
    <SafeAreaProvider>
      <View className="flex-1">
        {/* HEADER */}
        <View
  style={{
    paddingTop:
      Platform.OS === 'android'
        ? StatusBar.currentHeight ?? 24
        : 44,
  }}
  className="w-full bg-zinc-900"
>
  <View className="h-12 flex-row items-center justify-between px-4">
    <Text className="text-grey text-lg font-bold">
      ReelsApp
    </Text>

    {screen === 'home' && (
      <Pressable
        onPress={handleLogout}
        className="px-3 py-1 rounded-full bg-red-500"
      >
        <Text className="text-white font-medium">Logout</Text>
      </Pressable>
    )}
  </View>
</View>

        {/* SCREENS */}
        {screen === 'login' && (
          <Login
            onSwitch={() => setScreen('signup')}
            onSuccess={() => setScreen('home')}
          />
        )}

        {screen === 'signup' && (
          <Signup onSwitch={() => setScreen('login')} />
        )}

        {screen === 'home' && (
          <Home onLogout={handleLogout} />
        )}
      </View>
    </SafeAreaProvider>
  );
}
