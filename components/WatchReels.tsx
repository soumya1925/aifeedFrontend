import { View, FlatList, Dimensions, ActivityIndicator } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import ReelCard from '../components/ReelCard';
import { getToken, removeToken } from '../utils/storage';

const { height } = Dimensions.get('window');

type FeedItem = {
  _id: string;
  mediaUrl: string;
};

export default function WatchReels({
  onLogout,
  isActive,
}: {
  onLogout: () => void;
  isActive: boolean;
}) {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const fetchFeed = async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error('No token');

        const res = await fetch('https://aifeed-1.onrender.com/feed', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();
        setFeed(data);
      } catch {
        await removeToken();
        onLogout();
      } finally {
        setLoading(false);
      }
    };

    fetchFeed();
  }, []);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setActiveIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 200,
  }).current;

  // Function to create infinite data
  const getInfiniteData = () => {
    if (feed.length === 0) return [];
    
    // Create a large enough array to simulate infinity
    // Using 5 repetitions should be enough for seamless scrolling
    const repetitions = 5;
    let infiniteData: FeedItem[] = [];
    
    for (let i = 0; i < repetitions; i++) {
      infiniteData = [...infiniteData, ...feed];
    }
    
    return infiniteData;
  };

  // Handle reaching near the end of the list
  const handleScroll = (event: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const scrollY = contentOffset.y;
    const contentHeight = contentSize.height;
    const screenHeight = layoutMeasurement.height;
    
    // If user scrolls near the end (last 2 screens), jump back to middle
    if (scrollY + screenHeight * 2 >= contentHeight) {
      // Calculate middle position
      const middleIndex = Math.floor(getInfiniteData().length / 3);
      const middlePosition = middleIndex * height;
      
      // Jump to middle without animation for seamless transition
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({
          offset: middlePosition,
          animated: false,
        });
      }, 0);
    }
  };

  // Calculate item layout
  const getItemLayout = (data: any, index: number) => ({
    length: height,
    offset: height * index,
    index,
  });

  if (loading) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="white" />
      </View>
    );
  }

  const infiniteData = getInfiniteData();

  return (
    <View className="flex-1 bg-black">
      <FlatList
        ref={flatListRef}
        data={infiniteData}
        pagingEnabled
        snapToInterval={height}
        decelerationRate="fast"
        keyExtractor={(item, index) => `${item._id}-${index}`}
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={getItemLayout}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        initialScrollIndex={Math.floor(infiniteData.length / 3)} // Start in middle
        renderItem={({ item, index }) => (
          <ReelCard
            uri={item.mediaUrl}
            isActive={isActive && index === activeIndex}
          />
        )}
      />
    </View>
  );
}