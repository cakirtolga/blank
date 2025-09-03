// AdMob Service - Real ads in standalone builds, mock fallback in Expo Go
let MobileAds = null;
let InterstitialAd = null;
let AdEventType = null;

// In Expo Go, avoid initializing RN Google Mobile Ads to prevent appId warnings/crashes
try {
    const Constants = require('expo-constants').default;
    if (Constants?.appOwnership === 'expo') {
        MobileAds = null;
        InterstitialAd = null;
        AdEventType = null;
    }
} catch (_) {}

// Real Ad Unit IDs per platform
const INTERSTITIAL_AD_UNIT_ID_ANDROID = 'ca-app-pub-2891866243585939/1040633127';
const INTERSTITIAL_AD_UNIT_ID_IOS = 'ca-app-pub-2891866243585939/6385347192';
const getInterstitialId = () => {
    try {
        const { Platform } = require('react-native');
        return Platform.OS === 'ios' ? INTERSTITIAL_AD_UNIT_ID_IOS : INTERSTITIAL_AD_UNIT_ID_ANDROID;
    } catch (_) {
        return INTERSTITIAL_AD_UNIT_ID_ANDROID;
    }
};

class AdMobService {
    constructor() {
        this.isInterstitialLoaded = false;
        this.isRewardedLoaded = false;
        this.isInitialized = false;
    }

    // Initialize AdMob (Production Ready)
    async initialize() {
        try {
            // Skip in Expo Go
            if (this._isExpoGo()) {
                this.isInitialized = true;
                console.log('AdMob skipped in Expo Go');
                return;
            }
            // Lazy require to avoid warnings in dev
            if (!MobileAds) {
                const RNMobileAds = require('react-native-google-mobile-ads');
                MobileAds = RNMobileAds.default;
                InterstitialAd = RNMobileAds.InterstitialAd;
                AdEventType = RNMobileAds.AdEventType;
            }
            if (MobileAds) {
                await MobileAds().initialize();
                this.isInitialized = true;
                console.log('AdMob initialized (react-native-google-mobile-ads)');
            } else {
                // Mock fallback
                await new Promise(resolve => setTimeout(resolve, 100));
                this.isInitialized = true;
                console.log('AdMob initialized (Mock Fallback)');
            }
        } catch (error) {
            console.warn('AdMob initialization failed:', error);
        }
    }

    // Load Interstitial Ad (Production Ready)
    async loadInterstitial() {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }
            if (MobileAds && InterstitialAd && AdEventType) {
                if (!this._interstitial) {
                    this._interstitial = InterstitialAd.createForAdRequest(getInterstitialId(), {
                        requestNonPersonalizedAdsOnly: true,
                    });
                    this._interstitial.addAdEventListener(AdEventType.LOADED, () => {
                        this.isInterstitialLoaded = true;
                    });
                    this._interstitial.addAdEventListener(AdEventType.CLOSED, () => {
                        this.isInterstitialLoaded = false;
                        this._interstitial = null;
                    });
                    this._interstitial.addAdEventListener(AdEventType.ERROR, () => {
                        this.isInterstitialLoaded = false;
                    });
                }
                this._interstitial.load();
            } else {
                // Mock
                await new Promise(resolve => setTimeout(resolve, 400));
                this.isInterstitialLoaded = true;
                console.log('Interstitial ad loaded (Mock)');
            }
        } catch (error) {
            console.warn('Failed to load interstitial ad:', error);
            this.isInterstitialLoaded = false;
        }
    }

    // Show Interstitial Ad (Production Ready)
    async showInterstitial() {
        try {
            if (this.isInterstitialLoaded) {
                if (this._interstitial && this._interstitial.show) {
                    this._interstitial.show();
                    return true;
                }
                // Mock UI fallback
                this.showMockAdUI();
                await new Promise(resolve => setTimeout(resolve, 2500));
                this.hideMockAdUI();
                this.isInterstitialLoaded = false;
                return true;
            } else {
                console.log('Interstitial ad not loaded');
                return false;
            }
        } catch (error) {
            console.warn('Failed to show interstitial ad:', error);
            return false;
        }
    }

    // Show Mock Ad UI (React Native compatible)
    showMockAdUI() {
        // This will be handled by the React Native component
        console.log('Mock ad UI should be shown');
    }

    // Hide Mock Ad UI (React Native compatible)
    hideMockAdUI() {
        // This will be handled by the React Native component
        console.log('Mock ad UI should be hidden');
    }

    // Load and Show Interstitial Ad (convenience method)
    async loadAndShowInterstitial() {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }
            
            await this.loadInterstitial();
            if (this.isInterstitialLoaded) {
                return await this.showInterstitial();
            }
            return false;
        } catch (error) {
            console.warn('Failed to load and show interstitial ad:', error);
            return false;
        }
    }

    // Load Rewarded Ad (Mock)
    async loadRewarded() {
        try {
            // Simulate loading delay
            await new Promise(resolve => setTimeout(resolve, 500));
            this.isRewardedLoaded = true;
            console.log('Rewarded ad loaded (Mock)');
        } catch (error) {
            console.warn('Failed to load rewarded ad:', error);
            this.isRewardedLoaded = false;
        }
    }

    // Show Rewarded Ad (Mock)
    async showRewarded() {
        try {
            if (this.isRewardedLoaded) {
                // Simulate ad display
                console.log('🎁 AdMob Rewarded Ad Shown (Mock)');
                console.log('💰 This would show a real rewarded ad in production');
                
                // Simulate ad duration
                await new Promise(resolve => setTimeout(resolve, 3000));
                
                this.isRewardedLoaded = false;
                console.log('Rewarded ad closed (Mock)');
                return true;
            } else {
                console.log('Rewarded ad not loaded');
                return false;
            }
        } catch (error) {
            console.warn('Failed to show rewarded ad:', error);
            return false;
        }
    }

    // Set up event listeners (Mock)
    setupEventListeners() {}

    // Clean up event listeners (Mock)
    removeEventListeners() {}

    _isExpoGo() {
        try {
            const Constants = require('expo-constants').default;
            return Constants?.appOwnership === 'expo';
        } catch (_) {
            return false;
        }
    }
}

// Create singleton instance
const adMobService = new AdMobService();

export default adMobService;
