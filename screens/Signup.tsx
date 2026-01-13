import { View, Text, Alert, ScrollView, Pressable } from 'react-native';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { Dropdown, DropdownOption } from '../components/Dropdown';
import { saveRole } from '../utils/storage';

type Role = 'consumer' | 'creator' | 'brand';

const roleOptions: DropdownOption<Role>[] = [
  {
    value: 'consumer',
    label: 'Consumer',
    description: 'Browse and purchase content',
  },
  {
    value: 'creator',
    label: 'Content Creator',
    description: 'Create and sell your content',
  },
  {
    value: 'brand',
    label: 'Brand / Company',
    description: 'Partner with creators',
  },
];

export default function Signup({ onSwitch }: { onSwitch: () => void }) {
  const [role, setRole] = useState<Role | null>(null);

  const handleSignup = async () => {
    if (!role) {
      Alert.alert('Please select a role');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Signup failed');

       await saveRole(data.user.role);
      Alert.alert('Success', 'Account created');
      onSwitch();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      className="bg-white px-6 pt-20"
    >
      <Text className="mb-6 text-3xl font-bold">Sign Up</Text>

      <TextInput
        placeholder="Name"
        className="mb-4 rounded-xl border px-4 py-3"
      />

      <TextInput
        placeholder="Email"
        className="mb-4 rounded-xl border px-4 py-3"
      />

      <TextInput
        placeholder="Password"
        secureTextEntry
        className="mb-6 rounded-xl border px-4 py-3"
      />

      {/* ✅ Universal Dropdown */}
      <Dropdown
        label="Role"
        placeholder="Select your role"
        value={role}
        options={roleOptions}
        onChange={setRole}
      />

      <Pressable
        onPress={handleSignup}
        className="mb-4 items-center rounded-xl bg-black py-4"
      >
        <Text className="font-semibold text-white">Create Account</Text>
      </Pressable>

      <Pressable onPress={onSwitch}>
        <Text className="text-center text-indigo-600">
          Already have an account? Login
        </Text>
      </Pressable>
    </ScrollView>
  );
}
