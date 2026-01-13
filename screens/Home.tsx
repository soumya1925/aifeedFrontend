// import { View, FlatList, Dimensions, ActivityIndicator } from 'react-native';
// import { useEffect, useRef, useState } from 'react';
// import ReelCard from '../components/ReelCard';
// import { getToken, removeToken } from '../utils/storage';

// const { height } = Dimensions.get('window');

// type FeedItem = {
//   _id: string;
//   mediaUrl: string;
// };

// export default function Home({ onLogout }: { onLogout: () => void }) {
//   const [feed, setFeed] = useState<FeedItem[]>([]);
//   const [activeIndex, setActiveIndex] = useState(0);
//   const [loading, setLoading] = useState(true);
//   const flatListRef = useRef<FlatList>(null);

//   useEffect(() => {
//     const fetchFeed = async () => {
//       try {
//         const token = await getToken();
//         if (!token) throw new Error('No token');

//         const res = await fetch('https://aifeed-1.onrender.com/feed', {
//           headers: {
//             Authorization: `Bearer ${token}`,
//           },
//         });

//         const data = await res.json();
//         setFeed(data);
//       } catch {
//         await removeToken();
//         onLogout();
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchFeed();
//   }, []);

//   // Handle viewable items change for video playback
//   const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
//     if (viewableItems.length > 0) {
//       const newIndex = viewableItems[0].index;
//       setActiveIndex(newIndex);
      
//       // Auto-scroll to the nearest full item for snap effect
//       setTimeout(() => {
//         flatListRef.current?.scrollToIndex({
//           index: newIndex,
//           animated: true,
//         });
//       }, 10);
//     }
//   }).current;

//   const viewabilityConfig = useRef({
//     itemVisiblePercentThreshold: 50, // Changed to 50% for better detection
//     minimumViewTime: 200,
//   }).current;

//   // Handle scroll end for better snapping
//   const onScrollEndDrag = (e: any) => {
//     const offsetY = e.nativeEvent.contentOffset.y;
//     const index = Math.round(offsetY / height);
    
//     // Ensure index is within bounds
//     const safeIndex = Math.max(0, Math.min(index, feed.length - 1));
    
//     flatListRef.current?.scrollToIndex({
//       index: safeIndex,
//       animated: true,
//     });
//   };

//   // Handle momentum scroll end
//   const onMomentumScrollEnd = (e: any) => {
//     const offsetY = e.nativeEvent.contentOffset.y;
//     const index = Math.round(offsetY / height);
    
//     const safeIndex = Math.max(0, Math.min(index, feed.length - 1));
//     setActiveIndex(safeIndex);
//   };

//   if (loading) {
//     return (
//       <View className="flex-1 bg-black items-center justify-center">
//         <ActivityIndicator size="large" color="white" />
//       </View>
//     );
//   }

//   // For infinite scroll, you can use a larger array
//   const infiniteFeed = [...feed, ...feed, ...feed]; // Triple for smoother infinite feel

//   return (
//     <View className="flex-1 bg-black">
//       <FlatList
//         ref={flatListRef}
//         data={infiniteFeed}
//         pagingEnabled
//         decelerationRate="fast"
//         snapToInterval={height}
//         snapToAlignment="start"
//         keyExtractor={(item, index) => `${item._id}-${index}`}
//         showsVerticalScrollIndicator={false}
//         onViewableItemsChanged={onViewableItemsChanged}
//         viewabilityConfig={viewabilityConfig}
//         onScrollEndDrag={onScrollEndDrag}
//         onMomentumScrollEnd={onMomentumScrollEnd}
//         getItemLayout={(_, index) => ({
//           length: height,
//           offset: height * index,
//           index,
//         })}
//         renderItem={({ item, index }) => (
//           <ReelCard
//             uri={item.mediaUrl}
//             isActive={index === activeIndex}
//           />
//         )}
//       />
//     </View>
//   );
// }


import React, { 
    useState, 
    useRef, 
    useCallback,
    ReactNode 
  } from 'react';
  import { 
    View, 
    TouchableOpacity, 
    Text, 
    Dimensions,
    FlatList,
    NativeScrollEvent,
    NativeSyntheticEvent
  } from 'react-native';
  import { useSafeAreaInsets } from 'react-native-safe-area-context';
  
  import WatchReels from '../components/WatchReels';
  import CreatorProfile from '../components/CreatorProfile';
  import Brands from '../components/Brands';
  
  type Tab = 'reels' | 'creator' | 'brands';
  
  const { width } = Dimensions.get('window');
  
  type TabItem = {
    key: string;
    component: ReactNode;
  };
  
  export default function Home({ onLogout }: { onLogout: () => void }) {
    const [activeTab, setActiveTab] = useState<Tab>('reels');
    const [activeIndex, setActiveIndex] = useState(0);
    const insets = useSafeAreaInsets();
    const flatListRef = useRef<FlatList<TabItem>>(null);
  
    const tabs: TabItem[] = [
        { 
          key: 'reels', 
          component: (
            <WatchReels 
              onLogout={onLogout} 
              isActive={activeTab === 'reels'} 
            />
          ),
        },
        { key: 'creator', component: <CreatorProfile /> },
        { key: 'brands', component: <Brands /> },
      ];
  
    const handleTabPress = (index: number, tab: Tab) => {
      setActiveTab(tab);
      setActiveIndex(index);
      flatListRef.current?.scrollToIndex({
        index,
        animated: true,
      });
    };
  
    const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / width);
      if (index >= 0 && index < tabs.length) {
        const tab = tabs[index].key as Tab;
        setActiveIndex(index);
        setActiveTab(tab);
      }
    };
  
    const renderItem = ({ item }: { item: TabItem }) => (
      <View style={{ width }} className="flex-1">
        {item.component}
      </View>
    );
  
    return (
      <View className="flex-1 bg-black">
        {/* Horizontal Scrollable Content */}
        <FlatList
          ref={flatListRef}
          data={tabs}
          renderItem={renderItem}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEnabled={true}
          decelerationRate="fast"
          snapToInterval={width}
          snapToAlignment="center"
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          initialScrollIndex={0}
        />
  
        {/* Simple Bottom Tab Bar */}
        <View
          style={{ paddingBottom: insets.bottom }}
          className="bg-black pt-2"
        >
          <View className="flex-row justify-around items-center h-12">
            <TabButton
              title="Reels"
              active={activeTab === 'reels'}
              onPress={() => handleTabPress(0, 'reels')}
            />
            <TabButton
              title="Creator"
              active={activeTab === 'creator'}
              onPress={() => handleTabPress(1, 'creator')}
            />
            <TabButton
              title="Brands"
              active={activeTab === 'brands'}
              onPress={() => handleTabPress(2, 'brands')}
            />
          </View>
        </View>
      </View>
    );
  }
  
  function TabButton({
    title,
    active,
    onPress,
  }: {
    title: string;
    active: boolean;
    onPress: () => void;
  }) {
    return (
      <TouchableOpacity 
        onPress={onPress}
        className="px-4 py-2 rounded-lg"
      >
        <Text 
          className={`${active ? 'text-white font-bold' : 'text-gray-500'} text-base`}
        >
          {title}
        </Text>
      </TouchableOpacity>
    );
  }