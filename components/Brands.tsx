import { 
    View, 
    Text, 
    FlatList, 
    ActivityIndicator, 
    TouchableOpacity, 
    Modal,
    TextInput,
    Alert,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard
  } from 'react-native';
  import { useEffect, useState } from 'react';
  import { getToken, getRoleFromTokenSimple } from '../utils/storage';
  
  // Define types
  type FeedCampaign = {
    _id: string;
    brandId: string;
    title: string;
    mediaUrl: string;
    budget: number;
    status: 'active' | 'paused' | 'completed' | 'draft';
    createdAt: string;
    __v: number;
  };
  
  type FeedCreatorReel = {
    _id: string;
    creatorId: string;
    mediaUrl: string;
    views: number;
    earnings: number;
    __v: number;
  };
  
  type FeedItem = FeedCampaign | FeedCreatorReel;
  
  // Brand Analytics Type
  type BrandAnalytics = {
    _id: string; // brandId from campaigns
    name: string;
    email: string;
    campaignCount: number;
    activeCampaigns: number;
    totalBudget: number;
  };
  
  export default function Brands() {
    const [brandsAnalytics, setBrandsAnalytics] = useState<BrandAnalytics[]>([]);
    const [feedData, setFeedData] = useState<FeedItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [userRole, setUserRole] = useState<string | null>(null);
    const [userBrandId, setUserBrandId] = useState<string | null>(null);
    
    // Edit modal state
    const [editingBrand, setEditingBrand] = useState<BrandAnalytics | null>(null);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [editCampaignCount, setEditCampaignCount] = useState('');
    const [editActiveCampaigns, setEditActiveCampaigns] = useState('');
    const [editTotalBudget, setEditTotalBudget] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
  
    // Process feed data to create brand analytics
    const processFeedToAnalytics = (feed: FeedItem[]): BrandAnalytics[] => {
      const campaigns = feed.filter(item => 'brandId' in item) as FeedCampaign[];
      const brandMap = new Map<string, BrandAnalytics>();
      
      campaigns.forEach(campaign => {
        const brandId = campaign.brandId;
        
        if (!brandMap.has(brandId)) {
          brandMap.set(brandId, {
            _id: brandId,
            name: campaign.title.split(' ')[0] || `Brand ${brandId.substring(0, 6)}`,
            email: `brand${brandId.substring(0, 6)}@example.com`,
            campaignCount: 0,
            activeCampaigns: 0,
            totalBudget: 0
          });
        }
        
        const brand = brandMap.get(brandId)!;
        brand.campaignCount += 1;
        brand.totalBudget += campaign.budget;
        
        if (campaign.status === 'active') {
          brand.activeCampaigns += 1;
        }
      });
      
      return Array.from(brandMap.values());
    };
  
    useEffect(() => {
      const fetchFeedData = async () => {
        try {
          const role = await getRoleFromTokenSimple();
          setUserRole(role);
          
          if (role !== 'brand') {
            setLoading(false);
            return;
          }
  
          const token = await getToken();
          if (!token) {
            setError('No token found');
            setLoading(false);
            return;
          }
  
          const res = await fetch('https://aifeed-1.onrender.com/feed', {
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
          setFeedData(data);
          
          const analytics = processFeedToAnalytics(data);
          setBrandsAnalytics(analytics);
          
          const userCampaigns = data.filter((item: FeedItem) => 
            'brandId' in item
          ) as FeedCampaign[];
          
          if (userCampaigns.length > 0) {
            setUserBrandId(userCampaigns[0].brandId);
          }
        } catch (err: any) {
          console.error('Feed API error:', err);
          setError(err.message || 'Failed to load feed');
        } finally {
          setLoading(false);
        }
      };
  
      fetchFeedData();
    }, []);
  
    const handleEditBrand = (brand: BrandAnalytics) => {
      if (userBrandId && brand._id !== userBrandId) {
        Alert.alert('Permission Denied', 'You can only edit your own brand analytics');
        return;
      }
      
      setEditingBrand(brand);
      setEditCampaignCount(brand.campaignCount.toString());
      setEditActiveCampaigns(brand.activeCampaigns.toString());
      setEditTotalBudget(brand.totalBudget.toString());
      setIsEditModalVisible(true);
    };
  
    const handleSaveChanges = async () => {
      if (!editingBrand) return;
      
      const campaignCount = parseInt(editCampaignCount);
      const activeCampaigns = parseInt(editActiveCampaigns);
      const totalBudget = parseFloat(editTotalBudget);
      
      if (isNaN(campaignCount) || campaignCount < 0) {
        Alert.alert('Invalid Input', 'Campaign count must be a positive number');
        return;
      }
      
      if (isNaN(activeCampaigns) || activeCampaigns < 0 || activeCampaigns > campaignCount) {
        Alert.alert('Invalid Input', 'Active campaigns must be between 0 and total campaigns');
        return;
      }
      
      if (isNaN(totalBudget) || totalBudget < 0) {
        Alert.alert('Invalid Input', 'Total budget must be a positive number');
        return;
      }
      
      setIsSubmitting(true);
      
      try {
        const updatedAnalytics = brandsAnalytics.map(brand =>
          brand._id === editingBrand._id
            ? {
                ...brand,
                campaignCount,
                activeCampaigns,
                totalBudget
              }
            : brand
        );
        
        setBrandsAnalytics(updatedAnalytics);
        
        Alert.alert('Success', 'Brand analytics updated successfully');
        setIsEditModalVisible(false);
        setEditingBrand(null);
      } catch (err: any) {
        Alert.alert('Error', 'Failed to update brand analytics');
      } finally {
        setIsSubmitting(false);
      }
    };
  
    if (loading) {
      return (
        <View className="flex-1 bg-black items-center justify-center">
          <ActivityIndicator size="large" color="white" />
          <Text className="text-white mt-2">Loading brand analytics...</Text>
        </View>
      );
    }
  
    if (userRole !== 'brand') {
      return (
        <View className="flex-1 bg-black items-center justify-center">
          <View className="bg-gray-900 p-8 rounded-2xl mx-4">
            <Text className="text-white text-xl font-bold text-center mb-4">
              Access Restricted
            </Text>
            <Text className="text-gray-300 text-center">
              This section is only available for brand accounts.
            </Text>
          </View>
        </View>
      );
    }
  
    const totalBrands = brandsAnalytics.length;
    const totalCampaigns = brandsAnalytics.reduce((sum, brand) => sum + (brand.campaignCount || 0), 0);
    const totalActiveCampaigns = brandsAnalytics.reduce((sum, brand) => sum + (brand.activeCampaigns || 0), 0);
    const totalBudget = brandsAnalytics.reduce((sum, brand) => sum + (brand.totalBudget || 0), 0);
  
    return (
      <View className="flex-1 bg-black">
        {/* Edit Modal - Mobile Optimized */}
        <Modal
  visible={isEditModalVisible}
  animationType="slide"
  transparent={true}
  statusBarTranslucent={true}
  onRequestClose={() => {
    setIsEditModalVisible(false);
    setEditingBrand(null);
  }}
>
  <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0} // adjust if needed
  >
    <View className="flex-1 justify-end bg-black/90">
      <View className="bg-gray-900 rounded-t-3xl max-h-[90%]">
        {/* Modal Header */}
        <View className="flex-row justify-between items-center p-5 border-b border-gray-800">
          <Text className="text-white text-xl font-bold">Edit Analytics</Text>
          <TouchableOpacity 
            onPress={() => {
              setIsEditModalVisible(false);
              setEditingBrand(null);
            }}
            className="p-2"
          >
            <Text className="text-gray-400 text-xl">✕</Text>
          </TouchableOpacity>
        </View>

        {/* Scrollable Inputs */}
        <ScrollView 
          className="p-5"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {editingBrand && (
            <View className="space-y-5">
              <View className="bg-gray-800 p-4 rounded-xl">
                <Text className="text-gray-400 text-sm">Brand</Text>
                <Text className="text-white text-lg font-bold">{editingBrand.name}</Text>
                <Text className="text-gray-300 text-sm">{editingBrand.email}</Text>
                {userBrandId === editingBrand._id && (
                  <Text className="text-green-400 text-sm mt-1">(Your Brand)</Text>
                )}
              </View>

              <View>
                <Text className="text-white text-base mb-2">Total Campaigns</Text>
                <TextInput
                  className="bg-gray-800 text-white p-4 rounded-xl text-lg"
                  value={editCampaignCount}
                  onChangeText={setEditCampaignCount}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor="#6B7280"
                />
              </View>

              <View>
                <Text className="text-white text-base mb-2">Active Campaigns</Text>
                <TextInput
                  className="bg-gray-800 text-white p-4 rounded-xl text-lg"
                  value={editActiveCampaigns}
                  onChangeText={setEditActiveCampaigns}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor="#6B7280"
                />
                <Text className="text-gray-400 text-sm mt-1">
                  Must be less than or equal to Total Campaigns
                </Text>
              </View>

              <View>
                <Text className="text-white text-base mb-2">Total Budget ($)</Text>
                <TextInput
                  className="bg-gray-800 text-white p-4 rounded-xl text-lg"
                  value={editTotalBudget}
                  onChangeText={setEditTotalBudget}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor="#6B7280"
                />
              </View>

              <View className="flex-row space-x-3 mt-6">
                <TouchableOpacity
                  onPress={() => {
                    setIsEditModalVisible(false);
                    setEditingBrand(null);
                  }}
                  className="flex-1 bg-gray-800 p-4 rounded-xl items-center"
                  activeOpacity={0.7}
                >
                  <Text className="text-white text-base font-semibold">Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSaveChanges}
                  disabled={isSubmitting}
                  className={`flex-1 p-4 rounded-xl items-center ${
                    isSubmitting ? 'bg-blue-600/50' : 'bg-blue-600'
                  }`}
                  activeOpacity={0.7}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="text-white text-base font-semibold">Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  </KeyboardAvoidingView>
</Modal>

  
        {/* Main Content */}
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View className="p-5 bg-gray-900">
            <Text className="text-white text-2xl font-bold">Brand Analytics</Text>
            <Text className="text-gray-400 text-sm mt-1">
              {brandsAnalytics.length} brands • {feedData.length} items
            </Text>
          </View>
  
          {/* Stats Grid */}
          <View className="p-4">
            <View className="flex-row flex-wrap justify-between">
              <View className="w-[48%] bg-gray-800 rounded-xl p-4 mb-3">
                <Text className="text-gray-400 text-sm">Brands</Text>
                <Text className="text-white text-2xl font-bold mt-1">{totalBrands}</Text>
              </View>
              
              <View className="w-[48%] bg-gray-800 rounded-xl p-4 mb-3">
                <Text className="text-gray-400 text-sm">Campaigns</Text>
                <Text className="text-white text-2xl font-bold mt-1">{totalCampaigns}</Text>
              </View>
              
              <View className="w-[48%] bg-gray-800 rounded-xl p-4">
                <Text className="text-gray-400 text-sm">Active</Text>
                <Text className="text-green-400 text-2xl font-bold mt-1">{totalActiveCampaigns}</Text>
              </View>
              
              <View className="w-[48%] bg-gray-800 rounded-xl p-4">
                <Text className="text-gray-400 text-sm">Budget</Text>
                <Text className="text-yellow-400 text-2xl font-bold mt-1">${totalBudget.toLocaleString()}</Text>
              </View>
            </View>
          </View>
  
          {/* Brand List Header */}
          <View className="px-4 mt-2 mb-3">
            <Text className="text-white text-lg font-bold">All Brands</Text>
            <Text className="text-gray-400 text-sm">
              {userBrandId ? `Your brand: ${userBrandId.substring(0, 8)}...` : 'Loading...'}
            </Text>
          </View>
  
          {/* Brand List */}
          {error ? (
            <View className="p-4">
              <View className="bg-red-900/20 p-4 rounded-xl border border-red-800">
                <Text className="text-red-400 font-bold">Error</Text>
                <Text className="text-gray-300 mt-1">{error}</Text>
              </View>
            </View>
          ) : brandsAnalytics.length === 0 ? (
            <View className="p-4">
              <View className="bg-gray-900 p-6 rounded-xl items-center">
                <Text className="text-white text-lg font-bold">No Brands Found</Text>
                <Text className="text-gray-400 text-center mt-2">
                  No brand campaigns available
                </Text>
              </View>
            </View>
          ) : (
            <View className="px-4 pb-20">
              {brandsAnalytics.map((brand, index) => {
                const isOwnBrand = userBrandId === brand._id;
                
                return (
                  <View 
                    key={brand._id} 
                    className="bg-gray-900/50 rounded-2xl p-4 mb-3 border border-gray-800"
                  >
                    {/* Brand Header */}
                    <View className="flex-row justify-between items-start mb-4">
                      <View className="flex-row items-center flex-1">
                        <View className={`w-12 h-12 rounded-xl items-center justify-center mr-3 ${
                          isOwnBrand ? 'bg-green-600' : 'bg-blue-600'
                        }`}>
                          <Text className="text-white text-xl font-bold">
                            {brand.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View className="flex-1">
                          <Text className="text-white text-lg font-bold">{brand.name}</Text>
                          <Text className="text-gray-300 text-sm">{brand.email}</Text>
                        </View>
                      </View>
                      
                      <View className="flex-row items-center">
                        <Text className="text-gray-400 text-sm mr-2">#{index + 1}</Text>
                        <TouchableOpacity 
                          onPress={() => handleEditBrand(brand)}
                          className={`px-3 py-2 rounded-lg ${isOwnBrand ? 'bg-green-600' : 'bg-blue-600'}`}
                          activeOpacity={0.7}
                        >
                          <Text className="text-white font-semibold">Edit</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
  
                    {/* Stats */}
                    <View className="bg-gray-800/50 rounded-xl p-3 mb-3">
                      <View className="flex-row justify-between mb-2">
                        <Text className="text-gray-400">Campaigns</Text>
                        <Text className="text-white font-bold">{brand.campaignCount}</Text>
                      </View>
                      
                      <View className="flex-row justify-between mb-2">
                        <Text className="text-gray-400">Active</Text>
                        <Text className="text-green-400 font-bold">{brand.activeCampaigns}</Text>
                      </View>
                      
                      <View className="flex-row justify-between">
                        <Text className="text-gray-400">Budget</Text>
                        <Text className="text-yellow-400 font-bold">${brand.totalBudget.toLocaleString()}</Text>
                      </View>
                    </View>
  
                    {/* Status Indicator */}
                    <View className="flex-row justify-between items-center">
                      <View className="flex-row items-center">
                        <View className={`w-3 h-3 rounded-full mr-2 ${
                          brand.activeCampaigns > 0 ? 'bg-green-500' : 'bg-gray-500'
                        }`} />
                        <Text className="text-gray-300">
                          {brand.activeCampaigns > 0 
                            ? `${brand.activeCampaigns} active campaign${brand.activeCampaigns !== 1 ? 's' : ''}`
                            : 'No active campaigns'
                          }
                        </Text>
                      </View>
                      
                      {isOwnBrand && (
                        <Text className="text-green-400 text-xs bg-green-900/20 px-2 py-1 rounded-full">
                          YOUR BRAND
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
  
        {/* Floating Action Button for Your Brand */}
        {userBrandId && brandsAnalytics.find(b => b._id === userBrandId) && (
          <TouchableOpacity
            onPress={() => {
              const userBrand = brandsAnalytics.find(b => b._id === userBrandId);
              if (userBrand) {
                handleEditBrand(userBrand);
              }
            }}
            className="absolute bottom-6 right-6 bg-blue-600 w-14 h-14 rounded-full items-center justify-center shadow-lg"
            activeOpacity={0.8}
          >
            <Text className="text-white text-xl">✏️</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }