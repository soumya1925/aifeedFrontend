import { View, Text, Pressable, Modal, TouchableOpacity } from 'react-native';
import { useState } from 'react';

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface DropdownProps<T extends string> {
  label?: string;
  placeholder?: string;
  value: T | null;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
}

export function Dropdown<T extends string>({
  label,
  placeholder = 'Select an option',
  value,
  options,
  onChange,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);

  const selectedOption = options.find(o => o.value === value);

  return (
    <View className="mb-6">
      {label && (
        <Text className="mb-2 font-medium text-gray-900">{label}</Text>
      )}

      {/* Trigger */}
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center justify-between rounded-xl border border-gray-300 px-4 py-3"
      >
        <Text className={value ? 'text-black' : 'text-gray-400'}>
          {selectedOption?.label || placeholder}
        </Text>
      </Pressable>

      {/* Modal */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setOpen(false)}
          className="flex-1 bg-black/50"
        >
          <View className="flex-1 justify-center px-4">
            <TouchableOpacity
              activeOpacity={1}
              className="rounded-2xl bg-white"
            >
              {options.map(option => {
                const selected = option.value === value;

                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className={`flex-row px-6 py-4 ${
                      selected ? 'bg-gray-50' : ''
                    }`}
                  >
                    {/* Radio */}
                    <View
                      className={`mr-4 mt-1 h-5 w-5 rounded-full border-2 ${
                        selected ? 'border-black' : 'border-gray-300'
                      }`}
                    >
                      {selected && (
                        <View className="m-0.5 flex-1 rounded-full bg-black" />
                      )}
                    </View>

                    {/* Text */}
                    <View className="flex-1">
                      <Text className="font-medium text-gray-900">
                        {option.label}
                      </Text>
                      {option.description && (
                        <Text className="mt-1 text-sm text-gray-500">
                          {option.description}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
