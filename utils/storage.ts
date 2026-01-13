import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';


const TOKEN_KEY = 'authToken';

const ROLE_KEY = 'userRole'; 

export const saveToken = async (token: string) => {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  }
};

export const getToken = async () => {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(TOKEN_KEY);
  } else {
    return SecureStore.getItemAsync(TOKEN_KEY);
  }
};

export const removeToken = async () => {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
};


export const saveRole = async (role: string) => {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(ROLE_KEY, role);
    } else {
      await SecureStore.setItemAsync(ROLE_KEY, role);
    }
  };
  
  export const getRole = async () => {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(ROLE_KEY);
    } else {
      return SecureStore.getItemAsync(ROLE_KEY);
    }
  };
  
  export const removeRole = async () => {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(ROLE_KEY);
    } else {
      await SecureStore.deleteItemAsync(ROLE_KEY);
    }
  };


  export const getRoleFromTokenSimple = async (): Promise<string | null> => {
    try {
      const token = await getToken();
      if (!token) return null;
      
      // Try to parse the JWT token manually
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      
      // Use a try-catch approach
      let payload: any;
      
      // Method 1: Try Buffer (React Native)
      if (typeof Buffer !== 'undefined') {
        try {
          payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
          return payload.role || null;
        } catch {}
      }
      
      // Method 2: Try atob (web)
      if (typeof atob !== 'undefined') {
        try {
          // Handle base64 URL encoding
          const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
          const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          }).join(''));
          payload = JSON.parse(jsonPayload);
          return payload.role || null;
        } catch {}
      }
      
      return null;
    } catch (error) {
      console.error('Simple role extraction error:', error);
      return null;
    }
  };