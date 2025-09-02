import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as NavigationBar from 'expo-navigation-bar';
import adMobService from './src/services/admob';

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
                await NavigationBar.setBackgroundColorAsync('#1a1a2e');
                await NavigationBar.setButtonStyleAsync('light');
            } catch (error) {
                console.log('NavigationBar error:', error);
            }
        };
        setFullScreen();

        // AdMob'u initialize et
        const initializeAdMob = async () => {
            try {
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
        <SafeAreaProvider>
            <StatusBar 
                barStyle="light-content" 
                backgroundColor="#1a1a2e"
                translucent={false}
            />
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
    );
};

export default App;
