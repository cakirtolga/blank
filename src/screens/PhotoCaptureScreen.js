import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
  Animated,
} from 'react-native';
import { PanGestureHandler, PinchGestureHandler, State } from 'react-native-gesture-handler';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { t } from '../services/i18n';

const { width, height } = Dimensions.get('window');

const PhotoCaptureScreen = ({ navigation }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [imageSize, setImageSize] = useState({ w: 0, h: 0 });
  const captureRef = useRef(null);
  let ViewShot = null;
  try {
    // eslint-disable-next-line global-require
    ViewShot = require('react-native-view-shot').default;
  } catch (_) {
    ViewShot = null;
  }

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('photo.permTitle'), t('photo.permCamera'));
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.9,
    });
    if (!result.canceled) {
      const asset = result.assets?.[0];
      setSelectedImage(asset);
      if (asset?.uri) {
        Image.getSize(asset.uri, (w, h) => setImageSize({ w, h }), () => {});
      }
    }
  };

  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('photo.permTitle'), t('photo.permGallery'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: false,
      quality: 0.9,
    });
    if (!result.canceled) {
      const asset = result.assets?.[0];
      setSelectedImage(asset);
      if (asset?.uri) {
        Image.getSize(asset.uri, (w, h) => setImageSize({ w, h }), () => {});
      }
    }
  };

  const analyzePhoto = async () => {
    if (!selectedImage) {
      Alert.alert('Uyarı', t('photo.alertNeedPhoto'));
      return;
    }

    let imageToSend = selectedImage;
    try {
      if (ViewShot && captureRef.current) {
        const uri = await captureRef.current.capture();
        if (uri) {
          imageToSend = { uri, width: containerSize.w, height: containerSize.h, fileName: 'crop.jpg' };
        }
      }
    } catch (e) {
      // fallback to original image
    }

    // Load persisted preferences to personalize
    let prefs = {};
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const raw = await AsyncStorage.getItem('ciks_user_preferences');
      prefs = raw ? JSON.parse(raw) : {};
    } catch (_) { prefs = {}; }

    navigation.navigate('Analysis', { image: imageToSend, preferences: prefs });
  };

  // Gesture states for preview (pinch to zoom, pan)
  const baseScale = useRef(new Animated.Value(1)).current;
  const pinchScale = useRef(new Animated.Value(1)).current;
  const scale = Animated.multiply(baseScale, pinchScale);
  const lastScaleRef = useRef(1);
  const minCoverScaleRef = useRef(1);
  const currentScaleRef = useRef(1);
  const maxScale = 3.0;

  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const lastOffset = useRef({ x: 0, y: 0 });
  const pinchRef = useRef();
  const panRef = useRef();
  const rawDX = useRef(new Animated.Value(0)).current;
  const rawDY = useRef(new Animated.Value(0)).current;

  const onPinchEvent = (event) => {
    const s = event.nativeEvent.scale || 1;
    pinchScale.setValue(s);
    const minScale = 1;
    const live = Math.max(minScale, Math.min(maxScale, lastScaleRef.current * s));
    currentScaleRef.current = live;
  };
  const onPinchStateChange = (event) => {
    if (event.nativeEvent.state === State.END || event.nativeEvent.oldState === State.ACTIVE) {
      let next = lastScaleRef.current * event.nativeEvent.scale;
      next = Math.max(1, Math.min(maxScale, next));
      lastScaleRef.current = next;
      baseScale.setValue(next);
      pinchScale.setValue(1);
      currentScaleRef.current = next;
      // Clamp offsets after scaling so canvas never shows empty space
      const containerW = containerSize.w;
      const containerH = containerSize.h;
      if (containerW && containerH) {
        const scaledW = containerW * next;
        const scaledH = containerH * next;
        const maxOffsetX = Math.max(0, (scaledW - containerW) / 2);
        const maxOffsetY = Math.max(0, (scaledH - containerH) / 2);
        // eslint-disable-next-line no-underscore-dangle
        let currX = translateX.__getValue ? translateX.__getValue() : 0;
        // eslint-disable-next-line no-underscore-dangle
        let currY = translateY.__getValue ? translateY.__getValue() : 0;
        currX = Math.max(-maxOffsetX, Math.min(maxOffsetX, currX));
        currY = Math.max(-maxOffsetY, Math.min(maxOffsetY, currY));
        translateX.setValue(currX);
        translateY.setValue(currY);
        lastOffset.current = { x: currX, y: currY };
      }
    }
  };

  const onPanEvent = Animated.event(
    [
      {
        nativeEvent: {
          translationX: rawDX,
          translationY: rawDY,
        },
      },
    ],
    {
      useNativeDriver: false,
      listener: (evt) => {
        const { translationX, translationY } = evt.nativeEvent;
        const containerW = containerSize.w;
        const containerH = containerSize.h;
        if (!containerW || !containerH) return;
        const minScale = 1;
        const currentScale = Math.max(minScale, Math.min(maxScale, currentScaleRef.current));
        const scaledW = containerW * currentScale;
        const scaledH = containerH * currentScale;
        const maxOffsetX = Math.max(0, (scaledW - containerW) / 2);
        const maxOffsetY = Math.max(0, (scaledH - containerH) / 2);
        const desiredX = lastOffset.current.x + translationX;
        const desiredY = lastOffset.current.y + translationY;
        const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, desiredX));
        const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, desiredY));
        translateX.setValue(clampedX);
        translateY.setValue(clampedY);
      },
    }
  );

  const onPanStateChange = (event) => {
    if (event.nativeEvent.state === State.END || event.nativeEvent.oldState === State.ACTIVE) {
      // Persist the clamped values as lastOffset, lock to center if no extra area to pan
      const containerW = containerSize.w;
      const containerH = containerSize.h;
      if (containerW && containerH) {
        const minScale = 1;
        const currentScale = Math.max(minScale, Math.min(maxScale, currentScaleRef.current));
        const scaledW = containerW * currentScale;
        const scaledH = containerH * currentScale;
        const maxOffsetX = Math.max(0, (scaledW - containerW) / 2);
        const maxOffsetY = Math.max(0, (scaledH - containerH) / 2);
        // eslint-disable-next-line no-underscore-dangle
        let currX = translateX.__getValue ? translateX.__getValue() : 0;
        // eslint-disable-next-line no-underscore-dangle
        let currY = translateY.__getValue ? translateY.__getValue() : 0;
        currX = Math.max(-maxOffsetX, Math.min(maxOffsetX, currX));
        currY = Math.max(-maxOffsetY, Math.min(maxOffsetY, currY));
        if (maxOffsetX === 0) currX = 0;
        if (maxOffsetY === 0) currY = 0;
        translateX.setValue(currX);
        translateY.setValue(currY);
        lastOffset.current = { x: currX, y: currY };
        rawDX.setValue(0);
        rawDY.setValue(0);
      } else {
        lastOffset.current = { x: 0, y: 0 };
        translateX.setValue(0);
        translateY.setValue(0);
      }
    } else if (event.nativeEvent.state === State.BEGAN) {
      // Ensure we start from current committed offset
      // Nothing to do here since we compute desired based on lastOffset + translation
    }
  };

  // Compute cover scale when container and image sizes are known
  useEffect(() => {
    if (containerSize.w > 0 && containerSize.h > 0) {
      const minScale = 1;
      minCoverScaleRef.current = minScale;
      lastScaleRef.current = minScale;
      currentScaleRef.current = minScale;
      baseScale.setValue(minScale);
      pinchScale.setValue(1);
      lastOffset.current = { x: 0, y: 0 };
      translateX.setOffset(0); translateX.setValue(0);
      translateY.setOffset(0); translateY.setValue(0);
    }
  }, [containerSize, baseScale, pinchScale, translateX, translateY]);

  return (
    <LinearGradient
      colors={['#0a0a0a', '#1a1a2e', '#2d1b69', '#11998e']}
      style={styles.container}
    >
      {/* Header Section */}
      <View style={styles.header}
      >
        <View style={styles.logoContainer}>
          <Image 
            source={require('../img/ciks512x512.png')} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>{t('photo.title')}</Text>
        <Text style={styles.subtitle}>{t('photo.subtitle')}</Text>
      </View>

      {/* Image Preview Section */}
      <View style={styles.imageSection}>
        {selectedImage ? (
          <View style={styles.imageWrapper} onLayout={(e) => setContainerSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
            <PanGestureHandler
              ref={panRef}
              simultaneousHandlers={[pinchRef]}
              onGestureEvent={onPanEvent}
              onHandlerStateChange={onPanStateChange}
              activeOffsetX={[-2, 2]}
              activeOffsetY={[-2, 2]}
              shouldCancelWhenOutside={false}
            >
              <Animated.View style={{ flex: 1 }} collapsable={false}>
                <PinchGestureHandler ref={pinchRef} simultaneousHandlers={[panRef]} onGestureEvent={onPinchEvent} onHandlerStateChange={onPinchStateChange}>
                  <Animated.View style={{ flex: 1, overflow: 'hidden', borderRadius: 0 }} collapsable={false}>
                    {ViewShot ? (
                      <ViewShot ref={captureRef} style={{ flex: 1 }} options={{ format: 'jpg', quality: 0.95 }}>
                        <Animated.Image
                          source={{ uri: selectedImage.uri }}
                          style={[
                            styles.previewImage,
                            { transform: [{ scale }, { translateX }, { translateY }] },
                          ]}
                          resizeMode="cover"
                        />
                      </ViewShot>
                    ) : (
                      <Animated.Image
                        source={{ uri: selectedImage.uri }}
                        style={[
                          styles.previewImage,
                          { transform: [{ scale }, { translateX }, { translateY }] },
                        ]}
                        resizeMode="cover"
                      />
                    )}
                    {/* Crop frame overlay */}
                    <View pointerEvents="none" style={styles.cropFrame}>
                      <View pointerEvents="none" style={styles.cornerTL} />
                      <View pointerEvents="none" style={styles.cornerTR} />
                      <View pointerEvents="none" style={styles.cornerBL} />
                      <View pointerEvents="none" style={styles.cornerBR} />
                    </View>
                  </Animated.View>
                </PinchGestureHandler>
              </Animated.View>
            </PanGestureHandler>
            <View pointerEvents="none" style={styles.imageOverlay}>
              <Text style={styles.imageStatusText}>{t('photo.hintZoom')}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.placeholderContainer}>
            <Text style={styles.placeholderIcon}>📷</Text>
            <Text style={styles.placeholderText}>
              {t('photo.placeholder')}
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons Section */}
      <View style={styles.actionSection}>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.cameraButton} onPress={openCamera}>
            <Text style={styles.buttonIcon}>📸</Text>
            <Text style={styles.buttonText}>{t('photo.camera')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.galleryButton} onPress={openGallery}>
            <Text style={styles.buttonIcon}>🖼️</Text>
            <Text style={styles.buttonText}>{t('photo.gallery')}</Text>
          </TouchableOpacity>
        </View>

        {selectedImage && (
          <TouchableOpacity
            style={styles.analyzeButton}
            onPress={analyzePhoto}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#FFD700', '#FFA500', '#FF6B6B']}
              style={styles.analyzeButtonGradient}
            >
              <Text style={styles.analyzeButtonText}>{t('photo.analyze')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Header Section
  header: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 10,
  },
  logoContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.7,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  logoImage: {
    width: 30,
    height: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textShadowColor: '#FFFFFF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  // Image Section
  imageSection: {
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 0,
  },
  imageWrapper: {
    position: 'relative',
    width: width * 0.95,
    height: height * 0.62,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
    resizeMode: 'cover',
  },
  cropFrame: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 0,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    borderStyle: 'dashed',
    opacity: 1,
  },
  cornerBase: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderColor: '#FFFFFF',
  },
  cornerTL: {
    position: 'absolute', left: 0, top: 0,
    width: 22, height: 22,
    borderLeftWidth: 4, borderTopWidth: 4, borderColor: '#FFFFFF',
    borderTopLeftRadius: 0,
  },
  cornerTR: {
    position: 'absolute', right: 0, top: 0,
    width: 22, height: 22,
    borderRightWidth: 4, borderTopWidth: 4, borderColor: '#FFFFFF',
    borderTopRightRadius: 0,
  },
  cornerBL: {
    position: 'absolute', left: 0, bottom: 0,
    width: 22, height: 22,
    borderLeftWidth: 4, borderBottomWidth: 4, borderColor: '#FFFFFF',
    borderBottomLeftRadius: 0,
  },
  cornerBR: {
    position: 'absolute', right: 0, bottom: 0,
    width: 22, height: 22,
    borderRightWidth: 4, borderBottomWidth: 4, borderColor: '#FFFFFF',
    borderBottomRightRadius: 0,
  },
  imageOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  imageStatusText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
  },
  placeholderContainer: {
    width: width * 0.95,
    height: height * 0.62,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderStyle: 'dashed',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  placeholderIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  placeholderText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  // Action Section
  actionSection: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    marginTop: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 0,
    marginBottom: 12,
    gap: 12,
  },
  cameraButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 12,
    borderRadius: 0,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  galleryButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 12,
    borderRadius: 0,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  buttonIcon: { display: 'none' },
  buttonText: { color: 'white', fontSize: 14, fontWeight: '600' },
  analyzeButton: {
    height: 56,
    borderRadius: 0,
    overflow: 'hidden',
    marginTop: 5,
  },
  analyzeButtonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzeButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default PhotoCaptureScreen;
