import React, { useEffect } from 'react';
import { StatusBar, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as NavigationBar from 'expo-navigation-bar';
import adMobService from './src/services/admob';
import { getCurrentLanguage } from './src/services/i18n';
import { setLanguage } from './src/services/i18n';
setLanguage('en'); // test için

import OnboardingScreen from './src/screens/OnboardingScreen';
import PhotoCaptureScreen from './src/screens/PhotoCaptureScreen';
import AnalysisScreen from './src/screens/AnalysisScreen';
import ResultScreen from './src/screens/ResultScreen';
import FeedbackScreen from './src/screens/FeedbackScreen';

const Stack = createStackNavigator();

const App = () => {
    useEffect(() => {
        // Android için tam ekran ayarları
        const setFullScreen = async () => {
            try {
                if (Platform.OS === 'android') {
                    await NavigationBar.setBackgroundColorAsync('transparent');
                    await NavigationBar.setButtonStyleAsync('light');
                    await NavigationBar.setVisibilityAsync('hidden');
                }
            } catch (error) {
                console.log('NavigationBar error:', error);
            }
        };
        setFullScreen();

        // AdMob'u initialize et (iOS'ta açılış çakılmalarını önlemek için etkileşim sonrasına ertele)
        const initializeAdMob = async () => {
            try {
                const { InteractionManager } = require('react-native');
                await new Promise(resolve => InteractionManager.runAfterInteractions(resolve));
                await adMobService.initialize();
                adMobService.setupEventListeners();
            } catch (error) {
                console.log('AdMob initialization error:', error);
            }
        };
        initializeAdMob();

        // Cleanup function
        return () => {
            adMobService.removeEventListeners();
        };
    }, []);

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
            <StatusBar hidden />
            <NavigationContainer>
                <Stack.Navigator initialRouteName="Onboarding" screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Onboarding" component={OnboardingScreen} />
                    <Stack.Screen name="PhotoCapture" component={PhotoCaptureScreen} />
                    <Stack.Screen name="Analysis" component={AnalysisScreen} />
                    <Stack.Screen name="Result" component={ResultScreen} />
                    <Stack.Screen name="Feedback" component={FeedbackScreen} />
                </Stack.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
        </GestureHandlerRootView>
    );
};

export default App;
