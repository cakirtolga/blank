import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { analyzeImage } from '../services/api';

const AnalysisScreen = ({ route, navigation }) => {
    const image = route?.params?.image;

    useEffect(() => {
        let isMounted = true;
        const run = async () => {
            try {
                const result = await analyzeImage(image?.uri || image?.fileName || '');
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
                        error: 'Analiz sırasında bir sorun oluştu',
                    });
                }
            }
        };
        run();
        return () => {
            isMounted = false;
        };
    }, [image, navigation]);

    return (
        <LinearGradient colors={["#0a0a0a", "#1a1a2e", "#2d1b69", "#11998e"]} style={styles.container}>
            <View style={styles.logoContainer}>
                <Image 
                    source={require('../img/ciks512x512.png')} 
                    style={styles.logoImage}
                    resizeMode="contain"
                />
            </View>
            <View style={styles.content}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.text}>Stil değerlendiriliyor...</Text>
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    logoContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginTop: 60,
        marginBottom: 20,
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


