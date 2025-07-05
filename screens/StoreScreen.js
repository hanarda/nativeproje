import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import MapView, { Marker } from 'react-native-maps';

export default function StoreScreen() {
  const [selectedVariant, setSelectedVariant] = useState('1');

  const products = [
    {
      id: '1',
      name: 'Test Strip Pack',
      quantity: '1 strip',
      price: '$100.00',
      description: 'Professional-grade testing strip for accurate health monitoring',
      features: [
        'High precision results',
        'Easy to use',
        'Quick results in 60 seconds',
        'Individually sealed'
      ]
    },
    {
      id: '2',
      name: 'Test Strip Pack',
      quantity: '3 strips',
      price: '$285.00',
      description: 'Professional-grade testing strips for accurate health monitoring',
      features: [
        'High precision results',
        'Easy to use',
        'Quick results in 60 seconds',
        'Individually sealed'
      ]
    },
    {
      id: '3',
      name: 'Test Strip Pack',
      quantity: '5 strips',
      price: '$450.00',
      description: 'Professional-grade testing strips for accurate health monitoring',
      features: [
        'High precision results',
        'Easy to use',
        'Quick results in 60 seconds',
        'Individually sealed'
      ]
    },
  ];

  const nearbyStores = [
    {
      id: 1,
      name: 'HealthMart Pharmacy',
      coordinate: {
        latitude: 40.7128,
        longitude: -74.0060
      },
      website: 'https://example.com/healthmart'
    },
    {
      id: 2,
      name: 'MediCare Plus',
      coordinate: {
        latitude: 40.7138,
        longitude: -74.0065
      },
      website: 'https://example.com/medicare-plus'
    },
    {
      id: 3,
      name: 'City Pharmacy',
      coordinate: {
        latitude: 40.7118,
        longitude: -74.0055
      },
      website: 'https://example.com/city-pharmacy'
    }
  ];

  const handleStoreWebsite = (website) => {
    Linking.openURL(website);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.15)', 'rgba(139, 92, 246, 0.05)', 'transparent']}
          style={styles.gradientHeader}
        >
          <Animated.View 
            entering={FadeInDown.duration(800).springify()}
            style={styles.header}
          >
            <Text style={styles.headerTitle}>MorCares Store</Text>
            <Text style={styles.headerSubtitle}>Premium Testing Supplies</Text>
          </Animated.View>
        </LinearGradient>

        <View style={styles.content}>
          {products.map((product, index) => (
            <Animated.View
              key={product.id}
              entering={FadeInDown.delay(index * 200).duration(800)}
              style={[
                styles.productCard,
                selectedVariant === product.id && styles.selectedCard
              ]}
            >
              <TouchableOpacity
                onPress={() => setSelectedVariant(product.id)}
                style={styles.productContent}
              >
                <LinearGradient
                  colors={['#8c52ff', '#7C3AED']}
                  style={styles.productIconContainer}
                >
                  <Feather name="box" size={24} color="white" />
                </LinearGradient>
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productQuantity}>{product.quantity}</Text>
                  <Text style={styles.productPrice}>{product.price}</Text>
                </View>
                <View style={styles.checkContainer}>
                  {selectedVariant === product.id && (
                    <Feather name="check-circle" size={24} color="#8c52ff" />
                  )}
                </View>
              </TouchableOpacity>
            </Animated.View>
          ))}

          <Animated.View
            entering={FadeInDown.delay(400).duration(800)}
            style={styles.featuresContainer}
          >
            <Text style={styles.featuresTitle}>Product Features</Text>
            {products[0].features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <Feather name="check" size={20} color="#10B981" />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </Animated.View>

          <TouchableOpacity style={styles.addButton}>
            <LinearGradient
              colors={['#8c52ff', '#7C3AED']}
              style={styles.buttonGradient}
            >
              <View style={styles.buttonContent}>
                <Feather name="shopping-cart" size={24} color="white" />
                <Text style={styles.buttonText}>Add to Cart</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <Animated.View
          entering={FadeInDown.delay(500).duration(800)}
          style={styles.mapContainer}
        >
          <Text style={styles.mapTitle}>Find Products Near Me</Text>
          <View style={styles.mapWrapper}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: 40.7128,
                longitude: -74.0060,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              {nearbyStores.map((store) => (
                <Marker
                  key={store.id}
                  coordinate={store.coordinate}
                  title={store.name}
                >
                  <View style={styles.markerContainer}>
                    <LinearGradient
                      colors={['#8c52ff', '#7C3AED']}
                      style={styles.markerGradient}
                    >
                      <Feather name="shopping-bag" size={16} color="white" />
                    </LinearGradient>
                  </View>
                </Marker>
              ))}
            </MapView>
          </View>

          <View style={styles.storesList}>
            {nearbyStores.map((store) => (
              <TouchableOpacity
                key={store.id}
                style={styles.storeItem}
                onPress={() => handleStoreWebsite(store.website)}
              >
                <View style={styles.storeInfo}>
                  <Feather name="map-pin" size={20} color="#8c52ff" />
                  <Text style={styles.storeName}>{store.name}</Text>
                </View>
                <LinearGradient
                  colors={['#8c52ff', '#7C3AED']}
                  style={styles.visitButton}
                >
                  <Text style={styles.visitButtonText}>Visit Store</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  gradientHeader: {
    paddingTop: 20,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  header: {
    padding: 24,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#8c52ff',
    marginBottom: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  headerSubtitle: {
    fontSize: 18,
    color: '#6B7280',
    fontFamily: 'Baloo2-ExtraBold',
  },
  content: {
    padding: 20,
    marginTop: -30,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  selectedCard: {
    borderColor: '#8c52ff',
  },
  productContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
    fontFamily: 'Baloo2-ExtraBold',
  },
  productQuantity: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
    fontFamily: 'Baloo2-ExtraBold',
  },
  productPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#8c52ff',
    fontFamily: 'Baloo2-ExtraBold',
  },
  checkContainer: {
    width: 30,
  },
  featuresContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    marginBottom: 20,
  },
  featuresTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    fontFamily: 'Baloo2-ExtraBold',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 12,
    fontFamily: 'Baloo2-ExtraBold',
  },
  addButton: {
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#8c52ff',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  buttonGradient: {
    borderRadius: 12,
    padding: 16,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    fontFamily: 'Baloo2-ExtraBold',
  },
  mapContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  mapTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    fontFamily: 'Baloo2-ExtraBold',
  },
  mapWrapper: {
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    width: 32,
    height: 32,
  },
  markerGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storesList: {
    marginTop: 16,
  },
  storeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 92, 246, 0.1)',
  },
  storeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storeName: {
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 12,
    fontWeight: '500',
    fontFamily: 'Baloo2-ExtraBold',
  },
  visitButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  visitButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'Baloo2-ExtraBold',
  },
}); 