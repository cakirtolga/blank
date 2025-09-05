import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { t } from '../services/i18n';

const { width } = Dimensions.get('window');

const OnboardingScreen = ({ navigation }) => {
    return (
        <LinearGradient colors={["#0a0a0a", "#1a1a2e", "#2d1b69", "#11998e"]} style={styles.container}>
            <View style={styles.content}>
                <View style={styles.logoContainer}>
                    <View style={styles.logoCircle}>
                        <Image 
                            source={require('../img/ciks512x512.png')} 
                            style={styles.logoImage}
                            resizeMode="contain"
                        />
                    </View>
                    <Text style={styles.appName}>{t('onboarding.appName')}</Text>
                    <Text style={styles.tagline}>{t('onboarding.tagline')}</Text>
                </View>

                <View style={styles.descriptionContainer}>
                    <Text style={styles.description}>
                        {t('onboarding.description')}
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.startButton}
                    onPress={() => navigation.navigate('PhotoCapture')}
                    activeOpacity={0.85}
                >
                    <LinearGradient colors={["#FFD700", "#FFA500", "#FF6B6B"]} style={styles.buttonGradient}>
                        <Text style={styles.buttonText}>{t('onboarding.start')}</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <Text style={styles.footerText}>{t('onboarding.footer')}</Text>
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 30,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 60,
    },
    logoCircle: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.8,
        shadowRadius: 20,
        elevation: 15,
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    logoImage: {
        width: 100,
        height: 100,
    },
    appName: {
        fontSize: 42,
        fontWeight: '900',
        color: '#FFFFFF',
        marginBottom: 8,
        letterSpacing: 3,
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 10,
    },
    tagline: {
        fontSize: 18,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    descriptionContainer: {
        marginBottom: 60,
        alignItems: 'center',
    },
    description: {
        fontSize: 18,
        color: 'white',
        textAlign: 'center',
        lineHeight: 26,
        fontWeight: '500',
    },
    startButton: {
        width: width * 0.8,
        height: 56,
        borderRadius: 0,
        overflow: 'hidden',
        marginBottom: 40,
    },
    buttonGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    footerText: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: 14,
    },
});

export default OnboardingScreen;
