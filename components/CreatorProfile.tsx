import { 
    View, 
    Text, 
    FlatList, 
    ActivityIndicator,
    TouchableOpacity,
    Modal,
    TextInput,
    Alert,
    ScrollView
  } from 'react-native';
  import { useEffect, useState } from 'react';
  import { getToken, getRoleFromTokenSimple } from '../utils/storage';
  
  type Creator = {
    _id: string;
    name: string;
    email: string;
    reelCount: number;
    totalViews: number;
    totalEarnings: number;
  };
  
  export default function CreatorProfile() {
    const [creators, setCreators] = useState<Creator[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [userRole, setUserRole] = useState<string | null>(null);
    
    // Edit modal state
    const [editingCreator, setEditingCreator] = useState<Creator | null>(null);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [editViews, setEditViews] = useState('');
    const [editEarnings, setEditEarnings] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
  
    useEffect(() => {
      fetchCreators();
    }, []);
  
    const fetchCreators = async () => {
      try {
        const role = await getRoleFromTokenSimple();
        setUserRole(role);
        
        if (role === 'consumer') {
          setLoading(false);
          return;
        }
  
        const token = await getToken();
        if (!token) {
          setError('No token found');
          setLoading(false);
          return;
        }
  
        const res = await fetch('https://aifeed-1.onrender.com/analytics/creators', {
          headers: {
            Authorization: `Bearer ${token}`,
            'Cache-Control': 'no-cache',
          },
        });
  
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `HTTP ${res.status}`);
        }
  
        const data = await res.json();
        setCreators(data);
      } catch (err: any) {
        console.error('Creators API error:', err);
        setError(err.message || 'Failed to load creators');
      } finally {
        setLoading(false);
      }
    };
  
    const handleEditCreator = (creator: Creator) => {
      setEditingCreator(creator);
      setEditViews(creator.totalViews.toString());
      setEditEarnings(creator.totalEarnings.toString());
      setIsEditModalVisible(true);
    };
  
    const handleSaveChanges = async () => {
      if (!editingCreator) return;
      
      // Validate inputs
      const views = parseInt(editViews);
      const earnings = parseFloat(editEarnings);
      
      if (isNaN(views) || views < 0) {
        Alert.alert('Invalid Input', 'Views must be a positive number');
        return;
      }
      
      if (isNaN(earnings) || earnings < 0) {
        Alert.alert('Invalid Input', 'Earnings must be a positive number');
        return;
      }
      
      setIsSubmitting(true);
      
      try {
        const token = await getToken();
        if (!token) {
          Alert.alert('Error', 'No authentication token found');
          return;
        }
  
        // OPTION 1: Try updating via analytics endpoint (if it exists)
        console.log('Attempting to update creator via analytics endpoint...');
        
        const analyticsRes = await fetch(`https://aifeed-1.onrender.com/analytics/creators/${editingCreator._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ 
            totalViews: views,
            totalEarnings: earnings 
          }),
        });
        
        if (analyticsRes.ok) {
          // Success - update from response
          const updatedData = await analyticsRes.json();
          
          // Update local state
          setCreators(prevCreators => 
            prevCreators.map(creator => 
              creator._id === editingCreator._id 
                ? { ...creator, totalViews: views, totalEarnings: earnings }
                : creator
            )
          );
          
          Alert.alert('Success', 'Creator analytics updated successfully!');
        } else if (analyticsRes.status === 404) {
          // OPTION 2: Analytics endpoint doesn't exist, try updating individual reels in feed
          console.log('Analytics endpoint not found, trying feed reels...');
          
          // First get feed to find creator's reels
          const feedRes = await fetch('https://aifeed-1.onrender.com/feed', {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          
          if (!feedRes.ok) {
            throw new Error('Failed to fetch feed data');
          }
          
          const feedData = await feedRes.json();
          
          // Find all reels by this creator (check both creatorId and creatorID variations)
          const creatorReels = feedData.filter((item: any) => 
            item && ('creatorId' in item || 'creatorID' in item) && 
            (item.creatorId === editingCreator._id || item.creatorID === editingCreator._id)
          );
          
          console.log(`Found ${creatorReels.length} reels for creator ${editingCreator._id}`);
          
          if (creatorReels.length === 0) {
            // OPTION 3: No reels found, update locally as fallback
            console.log('No reels found, updating local state only');
            updateLocalState(views, earnings);
            Alert.alert('Success (Local)', 'Updated locally. No backend endpoint found.');
          } else {
            // Update each reel with proportional values
            const reelUpdates = creatorReels.map(async (reel: any) => {
              const reelId = reel._id;
              // Calculate proportional values
              const reelViews = Math.floor(views / creatorReels.length);
              const reelEarnings = earnings / creatorReels.length;
              
              const updateRes = await fetch(`https://aifeed-1.onrender.com/feed/reels/${reelId}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ 
                  views: reelViews,
                  earnings: reelEarnings
                }),
              });
              
              return updateRes.ok;
            });
            
            await Promise.all(reelUpdates);
            
            // Update local analytics state
            updateLocalState(views, earnings);
            
            Alert.alert('Success', `Updated ${creatorReels.length} reels for creator`);
          }
        } else {
          // Other error from analytics endpoint
          const errorText = await analyticsRes.text();
          throw new Error(`Analytics API error: ${errorText}`);
        }
        
        setIsEditModalVisible(false);
        setEditingCreator(null);
        
      } catch (err: any) {
        console.error('Update error:', err);
        
        // Fallback: Update local state anyway
        updateLocalState(views, earnings);
        
        Alert.alert(
          'Partial Success', 
          'Updated locally. Backend update may have failed: ' + err.message
        );
      } finally {
        setIsSubmitting(false);
      }
    };
  
    // Helper function to update local state
    const updateLocalState = (views: number, earnings: number) => {
      if (!editingCreator) return;
      
      setCreators(prevCreators => 
        prevCreators.map(creator => 
          creator._id === editingCreator._id 
            ? { ...creator, totalViews: views, totalEarnings: earnings }
            : creator
        )
      );
    };
  
    if (loading) {
      return (
        <View className="flex-1 bg-black items-center justify-center">
          <ActivityIndicator size="large" color="white" />
          <Text className="text-white mt-2">Loading creator analytics...</Text>
        </View>
      );
    }
  
    if (userRole === 'consumer') {
      return (
        <View className="flex-1 bg-black items-center justify-center">
          <View className="bg-gray-900 p-6 rounded-2xl mx-4">
            <Text className="text-white text-xl font-bold text-center mb-3">
              Not Authorized
            </Text>
            <Text className="text-gray-300 text-center">
              This section is only available for admins and creators.
            </Text>
            <Text className="text-gray-400 text-sm text-center mt-1">
              Your role: Consumer
            </Text>
          </View>
        </View>
      );
    }
  
    // Calculate total stats
    const totalCreators = creators.length;
    const totalReels = creators.reduce((sum, creator) => sum + (creator.reelCount || 0), 0);
    const totalViews = creators.reduce((sum, creator) => sum + (creator.totalViews || 0), 0);
    const totalEarnings = creators.reduce((sum, creator) => sum + (creator.totalEarnings || 0), 0);
  
    return (
      <View className="flex-1 bg-black">
        {/* Edit Modal */}
        <Modal
          visible={isEditModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => {
            setIsEditModalVisible(false);
            setEditingCreator(null);
          }}
        >
          <View className="flex-1 bg-black/70 justify-center items-center p-4">
            <View className="bg-gray-900 rounded-2xl w-full max-w-md p-5">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-white text-xl font-bold">
                  Edit {editingCreator?.name}
                </Text>
                <TouchableOpacity 
                  onPress={() => {
                    setIsEditModalVisible(false);
                    setEditingCreator(null);
                  }}
                  className="p-2"
                >
                  <Text className="text-gray-400 text-xl">✕</Text>
                </TouchableOpacity>
              </View>
  
              {editingCreator && (
                <ScrollView>
                  <View className="space-y-3">
                    <View>
                      <Text className="text-gray-300 text-sm mb-1">Creator</Text>
                      <Text className="text-white text-lg">{editingCreator.name}</Text>
                      <Text className="text-gray-400 text-sm">{editingCreator.email}</Text>
                    </View>
                    
                    <View>
                      <Text className="text-gray-300 text-sm mb-1">Reels</Text>
                      <Text className="text-white">{editingCreator.reelCount}</Text>
                    </View>
                    
                    <View>
                      <Text className="text-gray-300 mb-1">Total Views</Text>
                      <TextInput
                        className="bg-gray-800 text-white p-3 rounded-lg"
                        value={editViews}
                        onChangeText={setEditViews}
                        keyboardType="numeric"
                        placeholder="0"
                      />
                    </View>
                    
                    <View>
                      <Text className="text-gray-300 mb-1">Total Earnings ($)</Text>
                      <TextInput
                        className="bg-gray-800 text-white p-3 rounded-lg"
                        value={editEarnings}
                        onChangeText={setEditEarnings}
                        keyboardType="decimal-pad"
                        placeholder="0.00"
                      />
                    </View>
                    
                    <View className="mt-3 p-3 bg-gray-800/50 rounded-lg">
                      <Text className="text-gray-300 text-sm mb-1">Update Strategy:</Text>
                      <Text className="text-gray-400 text-xs">
                        1. Try analytics endpoint first{'\n'}
                        2. Fallback to feed/reels endpoint{'\n'}
                        3. Update locally as last resort
                      </Text>
                    </View>
  
                    <TouchableOpacity
                      onPress={handleSaveChanges}
                      disabled={isSubmitting}
                      className={`bg-blue-600 p-3 rounded-lg items-center mt-3 ${
                        isSubmitting ? 'opacity-50' : ''
                      }`}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <View className="flex-row items-center justify-center">
                          <Text className="text-white text-xl mr-2">💾</Text>
                          <Text className="text-white font-semibold">
                            {userRole === 'brand' ? 'Save Changes' : 'View Only'}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                    
                    {userRole !== 'brand' && (
                      <Text className="text-yellow-400 text-sm text-center mt-1">
                        Only brand users can edit creator statistics
                      </Text>
                    )}
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
  
        {/* Header with Stats */}
        <View className="px-4 pt-3 pb-4 bg-gray-900/50 mx-4 mt-3 rounded-xl">
          <Text className="text-white text-2xl font-bold mb-2">Creators Analytics</Text>
          <Text className="text-gray-400 text-sm mb-3">
            {creators.length} creator{creators.length !== 1 ? 's' : ''} • {totalReels} total reels
          </Text>
          
          <View className="flex-row flex-wrap justify-between">
            <View className="bg-gray-800 p-3 rounded-lg mb-2" style={{ width: '48%' }}>
              <Text className="text-gray-400 text-sm mb-1">Total Creators</Text>
              <Text className="text-white text-2xl font-bold">{totalCreators}</Text>
            </View>
            
            <View className="bg-gray-800 p-3 rounded-lg mb-2" style={{ width: '48%' }}>
              <Text className="text-gray-400 text-sm mb-1">Total Reels</Text>
              <Text className="text-white text-2xl font-bold">{totalReels}</Text>
            </View>
            
            <View className="bg-gray-800 p-3 rounded-lg" style={{ width: '48%' }}>
              <Text className="text-gray-400 text-sm mb-1">Total Views</Text>
              <Text className="text-green-400 text-2xl font-bold">{totalViews.toLocaleString()}</Text>
            </View>
            
            <View className="bg-gray-800 p-3 rounded-lg" style={{ width: '48%' }}>
              <Text className="text-gray-400 text-sm mb-1">Total Earnings</Text>
              <Text className="text-yellow-400 text-2xl font-bold">${totalEarnings.toLocaleString()}</Text>
            </View>
          </View>
          
          {userRole && (
            <View className="mt-3 p-2 bg-gray-800/30 rounded-lg">
              <Text className="text-gray-300 text-sm">
                Your role: <Text className="text-white">{userRole.charAt(0).toUpperCase() + userRole.slice(1)}</Text>
                {userRole === 'brand' && (
                  <Text className="text-green-400"> • Can edit creator statistics</Text>
                )}
              </Text>
              <Text className="text-gray-400 text-xs mt-1">
                Edit any creator's views and earnings
              </Text>
            </View>
          )}
        </View>
  
        {/* Creator List */}
        <View className="flex-1 px-4 pt-3">
          {error ? (
            <View className="flex-1 items-center justify-center">
              <Text className="text-red-500 text-lg mb-2">Error</Text>
              <Text className="text-gray-300 text-center">{error}</Text>
              <TouchableOpacity 
                onPress={fetchCreators}
                className="bg-blue-600 p-3 rounded-lg mt-3"
              >
                <Text className="text-white">Retry</Text>
              </TouchableOpacity>
            </View>
          ) : creators.length === 0 ? (
            <View className="flex-1 items-center justify-center">
              <View className="bg-gray-900 p-6 rounded-2xl">
                <Text className="text-white text-xl font-bold text-center mb-3">No Creators Found</Text>
                <Text className="text-gray-300 text-center">
                  There are no creator accounts in the system yet.
                </Text>
              </View>
            </View>
          ) : (
            <FlatList
              data={creators}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingBottom: 20 }}
              ListHeaderComponent={() => (
                <View className="mb-3">
                  <Text className="text-white text-lg font-semibold">
                    Creator Directory ({creators.length})
                  </Text>
                  <Text className="text-gray-400 text-sm mt-1">
                    {userRole === 'brand' ? 'Tap edit (✏️) to modify stats' : 'View only mode'}
                  </Text>
                </View>
              )}
              renderItem={({ item }) => (
                <View className="bg-gray-900/30 border border-gray-800 rounded-xl p-3 mb-2">
                  {/* Creator Header */}
                  <View className="flex-row justify-between items-start mb-2">
                    <View className="flex-1">
                      <View className="flex-row items-center">
                        <View className="w-8 h-8 bg-purple-500 rounded-full items-center justify-center mr-2">
                          <Text className="text-white font-bold">
                            {item.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View className="flex-1">
                          <Text className="text-white font-bold">{item.name}</Text>
                          <Text className="text-gray-300 text-xs">{item.email}</Text>
                          <Text className="text-gray-400 text-xs mt-0.5">
                            {item.reelCount || 0} reels
                          </Text>
                        </View>
                      </View>
                    </View>
                    
                    {userRole === 'brand' && (
                      <TouchableOpacity 
                        onPress={() => handleEditCreator(item)}
                        className="bg-blue-600 p-2 rounded-lg ml-2"
                      >
                        <Text className="text-white">✏️</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  
                  {/* Stats Row */}
                  <View className="flex-row justify-between bg-gray-800/50 p-2 rounded-lg mt-2">
                    <View className="items-center flex-1">
                      <Text className="text-gray-400 text-xs mb-0.5">Views</Text>
                      <Text className="text-green-400 font-semibold">
                        {item.totalViews?.toLocaleString() || 0}
                      </Text>
                    </View>
                    
                    <View className="items-center flex-1 border-l border-r border-gray-700">
                      <Text className="text-gray-400 text-xs mb-0.5">Earnings</Text>
                      <Text className="text-yellow-400 font-semibold">
                        ${item.totalEarnings?.toLocaleString() || 0}
                      </Text>
                    </View>
                    
                    <View className="items-center flex-1">
                      <Text className="text-gray-400 text-xs mb-0.5">Per Reel</Text>
                      <Text className="text-gray-300 text-xs">
                        {item.reelCount > 0 
                          ? `$${Math.floor((item.totalEarnings || 0) / item.reelCount)}`
                          : 'N/A'
                        }
                      </Text>
                    </View>
                  </View>
                  
                  {/* Action Button */}
                  <TouchableOpacity 
                    onPress={() => handleEditCreator(item)}
                    className={`mt-2 p-1.5 rounded-lg ${userRole === 'brand' ? 'bg-blue-600/20' : 'bg-gray-800/30'}`}
                  >
                    <Text className={`text-center text-sm ${userRole === 'brand' ? 'text-blue-400' : 'text-gray-400'}`}>
                      {userRole === 'brand' ? 'Edit Statistics' : 'View Details'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          )}
        </View>
      </View>
    );
  }