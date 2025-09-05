import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { analyzeImage } from '../services/api';
import { t } from '../services/i18n';

const AnalysisScreen = ({ route, navigation }) => {
    const image = route?.params?.image;
    const preferences = route?.params?.preferences || {};

    useEffect(() => {
        let isMounted = true;
        const run = async () => {
            try {
                const result = await analyzeImage(image?.uri || image?.fileName || '', preferences);
                if (!isMounted) return;
                navigation.replace('Result', { image, result });
            } catch (error) {
                if (!isMounted) return;
                
                // Check if it's a "no human detected" error
                if (error?.error === 'no_human_detected') {
                    navigation.replace('Result', {
                        image,
                        result: null,
                        error: error.message || 'Bu fotoğrafta insan görünmüyor. Lütfen kendinizin veya bir kişinin fotoğrafını yükleyin.',
                    });
                } else if (error?.error === 'unrecognized_image') {
                    navigation.replace('Result', {
                        image,
                        result: null,
                        error: 'Fotoğraf tanımlanamadı. Lütfen daha net ve uygun bir fotoğraf yükleyin.',
                    });
                } else {
                    navigation.replace('Result', {
                        image,
                        result: {
                            colors: ['Beyaz', 'Siyah'],
                            clothing: ['Tişört', 'Pantolon'],
                            style: 'Casual',
                            trendMatch: 55,
                            suggestions: ['Kontrast bir aksesuar ekleyebilirsin.'],
                        },
                        error: 'Analiz sırasında bir sorun oluştu, fotoğrafı tanımlayamadım',
                    });
                }
            }
        };
        run();
        return () => {
            isMounted = false;
        };
    }, [image, navigation]);

    const scale = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scale, { toValue: 1.15, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
                Animated.timing(scale, { toValue: 1.0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true })
            ])
        ).start();
    }, [scale]);

    return (
        <LinearGradient colors={["#000000", "#1a1a2e", "#2d1b69", "#11998e"]} style={styles.container}>
            <View style={styles.centerArea}>
                <Animated.View style={[styles.logoCircle, { transform: [{ scale }] }]}>
                    <Animated.Image 
                        source={require('../img/ciks512x512.png')} 
                        style={styles.heroLogo}
                        resizeMode="contain"
                    />
                </Animated.View>
                <Text style={styles.text}>{t('analysis.analyzing')}</Text>
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centerArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    heroLogo: { width: 120, height: 120 },
    logoCircle: {
        width: 160,
        height: 160,
        borderRadius: 80,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.6,
        shadowRadius: 12,
        elevation: 10,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        marginTop: 16,
        color: '#FFFFFF',
        fontSize: 16,
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 6,
    },
});

export default AnalysisScreen;


