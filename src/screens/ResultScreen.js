import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions, ScrollView, Share, Alert, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import adMobService from '../services/admob';

const { width } = Dimensions.get('window');

const ResultScreen = ({ route, navigation }) => {
    const image = route?.params?.image;
    const result = route?.params?.result;
    const error = route?.params?.error;
    const [showAdModal, setShowAdModal] = useState(false);

    const handleShare = async () => {
        try {
            const score = result?.styleScore || 0;
            const shareMessage = `Bugün "${score}" Ciksim 🔥 Senin skorun kaç? #CiksSkoru #TarzınıGöster`;
            
            if (image?.uri) {
                // React Native Share API ile sosyal medya postu olarak paylaş
                await Share.share({
                    message: shareMessage,
                    url: image.uri,
                    title: 'Ciks Skorunu Paylaş'
                }, {
                    dialogTitle: 'Ciks Skorunu Paylaş',
                    subject: 'Ciks Skorunu Paylaş'
                });
            } else {
                // Sadece mesaj paylaş
                await Share.share({
                    message: shareMessage,
                }, {
                    dialogTitle: 'Ciks Skorunu Paylaş',
                    subject: 'Ciks Skorunu Paylaş'
                });
            }
        } catch (error) {
            console.log('Share error:', error);
            Alert.alert('Hata', 'Paylaşım sırasında bir hata oluştu');
        }
    };

    const handleRetry = async () => {
        try {
            // Mock reklam modal'ını göster
            setShowAdModal(true);
            
            // 3 saniye sonra modal'ı kapat ve navigasyon yap
            setTimeout(() => {
                setShowAdModal(false);
                navigation.navigate('PhotoCapture');
            }, 3000);
            
        } catch (error) {
            console.log('AdMob error:', error);
            // Hata durumunda direkt navigasyon
            navigation.navigate('PhotoCapture');
        }
    };

    return (
        <LinearGradient colors={["#0a0a0a", "#1a1a2e", "#2d1b69", "#11998e"]} style={styles.container}>
            <View style={styles.logoContainer}>
                <Image 
                    source={require('../img/ciks512x512.png')} 
                    style={styles.logoImage}
                    resizeMode="contain"
                />
            </View>
            <View style={styles.header}>
                <Text style={styles.title}>Analiz Sonucu</Text>
                {typeof result?.styleScore === 'number' && (
                    <View style={styles.scoreContainer}>
                        <Text style={styles.headerScore}>Ciks Skoru: {result.styleScore}/100</Text>
                        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
                            <Text style={styles.shareIcon}>↗</Text>
                        </TouchableOpacity>
                    </View>
                )}
                {error ? <Text style={styles.error}>{error}</Text> : null}
            </View>

            <View style={styles.content}>
                {image?.uri ? (
                    <Image source={{ uri: image.uri }} style={styles.previewImage} />
                ) : null}

                <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                    {error && !result ? (
                        <View style={styles.errorCard}>
                            <Text style={styles.errorIcon}>💎</Text>
                            <Text style={styles.errorTitle}>İnsan Tespit Edilemedi</Text>
                            <Text style={styles.errorMessage}>{error}</Text>
                            <Text style={styles.errorHint}>
                                Lütfen kendinizin veya bir kişinin net bir fotoğrafını yükleyin.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.card}>
                            <Text style={[styles.sectionTitle, styles.mt16]}>💎 Kıyafet Türü</Text>
                            <Text style={styles.valueText}>{result?.clothing?.join(', ') || '-'}</Text>

                            <Text style={[styles.sectionTitle, styles.mt16]}>💎 Tarz Yorumu</Text>
                            <Text style={styles.valueText}>{result?.style || '-'}</Text>

                            {result?.occasion ? (
                                <>
                                    <Text style={[styles.sectionTitle, styles.mt16]}>💎 Etkinlik Uygunluğu</Text>
                                    <Text style={styles.valueText}>{result.occasion}</Text>
                                </>
                            ) : null}

                            {result?.suggestions?.length ? (
                                <>
                                    <Text style={[styles.sectionTitle, styles.mt16]}>💎 Öneriler</Text>
                                    {result.suggestions.map((s, idx) => (
                                        <Text key={`sugg-${idx}`} style={styles.suggestionText}>• {s}</Text>
                                    ))}
                                </>
                            ) : null}
                        </View>
                    )}
                </ScrollView>
            </View>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleRetry}>
                    <Text style={styles.secondaryText}>Tekrar Dene</Text>
                </TouchableOpacity>
                                    <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Feedback', { image, result })}>
                        <LinearGradient colors={["#FFD700", "#FFA500", "#FF6B6B"]} style={styles.primaryGradient}>
                            <Text style={styles.primaryText}>Devam</Text>
                        </LinearGradient>
                                        </TouchableOpacity>
                </View>

                {/* AdMob Mock Reklam Modal */}
                <Modal
                    visible={showAdModal}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => setShowAdModal(false)}
                >
                    <View style={styles.adModalOverlay}>
                        <View style={styles.adModalContent}>
                            <View style={styles.adHeader}>
                                <Text style={styles.adCloseText}>Kapat</Text>
                            </View>
                            
                            <View style={styles.adBody}>
                                <Text style={styles.adIcon}>🎯</Text>
                                <Text style={styles.adTitle}>AdMob Reklamı</Text>
                                <Text style={styles.adDescription}>
                                    Production AdMob ID{'\n'}
                                    Gerçek reklam geliri üretiliyor
                                </Text>
                                
                                <View style={styles.adRevenueBadge}>
                                    <Text style={styles.adRevenueText}>💰 Reklam Geliri</Text>
                                </View>
                                
                                <View style={styles.adProgressBar}>
                                    <View style={styles.adProgressFill} />
                                </View>
                            </View>
                        </View>
                    </View>
                </Modal>
            </LinearGradient>
        );
    };

const styles = StyleSheet.create({
    container: { flex: 1 },
    logoContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginTop: 50,
        marginBottom: 10,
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
    header: { paddingTop: 20, paddingBottom: 12, alignItems: 'center' },
    title: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', textShadowColor: '#FFFFFF', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8 },
    scoreContainer: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginTop: 8,
        gap: 12
    },
    headerScore: { color: '#FFFFFF', fontSize: 18, fontWeight: '600', textShadowColor: '#FFFFFF', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 },
    shareButton: {
        backgroundColor: 'transparent',
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    shareIcon: { fontSize: 20, color: '#FFFFFF' },
    error: { marginTop: 8, color: '#ffd1d1' },
    content: { flex: 1, alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
    previewImage: {
        width: width * 0.8,
        height: width * 0.6,
        borderRadius: 16,
        resizeMode: 'cover',
        marginBottom: 20,
    },
    scrollContainer: {
        flex: 1,
        width: '100%',
    },
    card: {
        width: width * 0.9,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    sectionTitle: { color: '#fff', fontWeight: '700', marginBottom: 4 },
    valueText: { color: '#fff', opacity: 0.9 },
    suggestionText: { color: '#fff', opacity: 0.9, marginTop: 2 },
    mt16: { marginTop: 16 },
    footer: { flexDirection: 'row', padding: 20, gap: 12 },
    secondaryBtn: {
        flex: 1,
        height: 48,
        borderRadius: 0,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
        elevation: 3,
    },
    secondaryText: { color: '#fff', fontWeight: '600' },
    primaryBtn: { flex: 1, height: 48, borderRadius: 0, overflow: 'hidden' },
    primaryGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    primaryText: { color: '#fff', fontWeight: '700' },
    errorCard: {
        width: width * 0.9,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
        alignItems: 'center',
    },
    errorIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    errorTitle: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 12,
        textAlign: 'center',
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 6,
    },
    errorMessage: {
        color: '#FFFFFF',
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 12,
        opacity: 0.9,
    },
    errorHint: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: 14,
        textAlign: 'center',
        fontStyle: 'italic',
    },
    // AdMob Modal Styles
    adModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    adModalContent: {
        width: width * 0.9,
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        borderRadius: 20,
        padding: 0,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.8,
        shadowRadius: 20,
        elevation: 15,
    },
    adHeader: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.2)',
    },
    adCloseText: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: 14,
        fontWeight: '600',
    },
    adBody: {
        padding: 40,
        alignItems: 'center',
    },
    adIcon: {
        fontSize: 64,
        marginBottom: 20,
    },
    adTitle: {
        color: '#FFFFFF',
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 8,
    },
    adDescription: {
        color: 'rgba(255, 255, 255, 0.9)',
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 24,
    },
    adRevenueBadge: {
        backgroundColor: '#FF6B6B',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 25,
        marginBottom: 30,
    },
    adRevenueText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    adProgressBar: {
        width: '100%',
        height: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    adProgressFill: {
        height: '100%',
        backgroundColor: '#FFD700',
        borderRadius: 2,
        width: '100%',
    },
});

export default ResultScreen;


