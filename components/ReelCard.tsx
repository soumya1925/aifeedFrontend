import { Pressable, View, Dimensions, Text } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { useEffect, useRef, useState } from 'react';

const { height } = Dimensions.get('window');

type Props = {
  uri: string;
  isActive: boolean;
};

export default function ReelCard({ uri, isActive }: Props) {
  const videoRef = useRef<Video>(null);
  const [paused, setPaused] = useState(false);
  const [showIcon, setShowIcon] = useState(false);

  useEffect(() => {
    if (isActive && !paused) {
      videoRef.current?.playAsync();
    } else {
      videoRef.current?.pauseAsync();
    }
  }, [isActive, paused]);

  const togglePlayback = () => {
    setPaused((p) => !p);
    setShowIcon(true);
    setTimeout(() => setShowIcon(false), 600);
  };

  return (
    <Pressable onPress={togglePlayback} style={{ height: height }}>
      <View
        style={{ flex: 1 }}
        className="bg-black justify-center items-center"
      >
        <Video
          ref={videoRef}
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          resizeMode={ResizeMode.COVER}
          isLooping
          shouldPlay={isActive && !paused}
        />
        
        {showIcon && (
          <View className="absolute inset-0 items-center justify-center">
            <View className="bg-black/70 px-6 py-5 rounded-full">
              <Text className="text-white text-3xl font-bold">
                {paused ? '▶' : '⏸'}
              </Text>
            </View>
          </View>
        )}
      </View>
    </Pressable>
  );
}