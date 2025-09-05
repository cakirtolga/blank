import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions, ScrollView, Share, Alert, Modal, Platform, NativeModules } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { t } from '../services/i18n';
import adMobService from '../services/admob';

const { width, height } = Dimensions.get('window');

const ResultScreen = ({ route, navigation }) => {
    const image = route?.params?.image;
    const result = route?.params?.result;
    const error = route?.params?.error;
    const [showAdModal, setShowAdModal] = useState(false);
    const [naturalSize, setNaturalSize] = useState({ w: image?.width || 0, h: image?.height || 0 });

    const shareRef = useRef(null);

    // Safely require ViewShot in Expo Go / APK
    let ViewShot = null;
    try {
        // eslint-disable-next-line global-require
        ViewShot = require('react-native-view-shot').default;
    } catch (_) {
        ViewShot = null;
    }

    // Optional: expo-sharing for reliable image share on Android/iOS
    let ExpoSharing = null;
    try {
        // eslint-disable-next-line global-require
        ExpoSharing = require('expo-sharing');
    } catch (_) {
        ExpoSharing = null;
    }

    // Ensure we know the natural image size if missing
    useEffect(() => {
        if (!image?.width || !image?.height) {
            Image.getSize(image?.uri || '', (w, h) => setNaturalSize({ w, h }), () => {});
        }
    }, [image]);

    // Render size to match previous screen's captured composition
    // Social post canvas (Instagram portrait 4:5)
    const postW = Math.round(width * 0.96);
    const postH = Math.round(postW * 5 / 4);
    const maxW = postW;
    const maxH = postH;
    let targetW = maxW;
    let targetH = Math.round(maxW * 0.85);
    const basisW = image?.width || naturalSize.w;
    const basisH = image?.height || naturalSize.h;
    if (basisW && basisH) {
        const scale = Math.min(maxW / basisW, maxH / basisH);
        targetW = Math.round(basisW * scale);
        targetH = Math.round(basisH * scale);
    }

    // When using contain, image may letterbox inside target box; position logo inside actual image area
    let overlayOffsetX = 0;
    let overlayOffsetY = 0;
    let drawnW = targetW;
    let drawnH = targetH;
    if (basisW && basisH && targetW && targetH) {
        drawnW = targetW;
        drawnH = Math.round((basisH / basisW) * targetW);
        if (drawnH > targetH) {
            drawnH = targetH;
            drawnW = Math.round((basisW / basisH) * targetH);
        }
        overlayOffsetX = Math.max(0, Math.round((targetW - drawnW) / 2));
        overlayOffsetY = Math.max(0, Math.round((targetH - drawnH) / 2));
    }

    const score = result?.styleScore || 0;
    const shareMessage = t('result.badge', score);

    const handleShare = async () => {
        try {
            if (!(ViewShot && shareRef.current)) {
                Alert.alert(t('result.sharePreparingTitle'), t('result.sharePreparingMsg'));
                return;
            }

            // Görsel + metni tek bir görselde birleştirip paylaş
            let shareImageUri = null;
            try {
                shareImageUri = await shareRef.current.capture();
            } catch (e) {
                console.log('ViewShot capture error:', e);
            }
            if (!shareImageUri) {
                Alert.alert(t('result.shareErrorTitle'), t('result.shareErrorMsg'));
                return;
            }

            // Prefer react-native-share when available (better Android behavior for image+message)
            const normalizedUri = shareImageUri.startsWith('file://') ? shareImageUri : `file://${shareImageUri}`;

            // 1) Prefer expo-sharing when available (best compatibility with WhatsApp)
            if (ExpoSharing && (await ExpoSharing.isAvailableAsync?.())) {
                await ExpoSharing.shareAsync(normalizedUri, {
                    mimeType: 'image/jpeg',
                    dialogTitle: t('result.shareDialogTitle'),
                });
                return;
            }

            // 2) Final fallback to React Native Share API
            const sharePayload = Platform.OS === 'android'
                ? { url: normalizedUri, title: t('result.shareDialogTitle') }
                : { message: shareMessage, url: normalizedUri, title: t('result.shareDialogTitle') };

            await Share.share(sharePayload, {
                dialogTitle: t('result.shareDialogTitle'),
                subject: t('result.shareDialogSubject')
            });
        } catch (error) {
            console.log('Share error:', error);
            Alert.alert(t('result.shareErrorTitle'), t('result.shareFailed'));
        }
    };

    const handleRetry = async () => {
        try {
            // Try to load and show real interstitial (production builds)
            let shown = false;
            try {
                shown = await adMobService.loadAndShowInterstitial();
            } catch (e) {
                shown = false;
            }

            if (shown) {
                // Give the interstitial time to display before navigating
                setTimeout(() => {
                    navigation.navigate('PhotoCapture');
                }, 3000);
                return;
            }

            // Fallback: show mock ad modal
            setShowAdModal(true);
            setTimeout(() => {
                setShowAdModal(false);
                navigation.navigate('PhotoCapture');
            }, 3000);
        } catch (error) {
            console.log('AdMob error:', error);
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
                {typeof result?.styleScore === 'number' && (
                    <View style={styles.scoreRowUnderLogo}>
                        <Text style={styles.headerScore}>{t('result.scoreLabel')}: {result.styleScore}/100</Text>
                        <TouchableOpacity style={styles.shareButtonStrong} onPress={handleShare}>
                            <Text style={styles.shareIconStrong}>↗</Text>
                        </TouchableOpacity>
                    </View>
                )}
                {error ? <Text style={styles.error}>{error}</Text> : null}
            </View>

            <View style={styles.content}>
                {image?.uri ? (
                    ViewShot ? (
                        <ViewShot ref={shareRef} options={{ format: 'jpg', quality: 0.96 }} style={[styles.shareCaptureArea, { width: postW, height: postH, backgroundColor: '#0a0a0a' }]} collapsable={false}>
                            <LinearGradient colors={["#0a0a0a", "#1a1a2e", "#2d1b69"]} style={[styles.postBg, { width: postW, height: postH }]}>
                                <View pointerEvents="none" style={styles.frameBorder} />
                                <LinearGradient pointerEvents="none" colors={["rgba(212,175,55,0.18)", "transparent"]} style={styles.edgeLeft} />
                                <LinearGradient pointerEvents="none" colors={["transparent", "rgba(212,175,55,0.18)"]} style={styles.edgeRight} />
                                <View style={[styles.imageWrapper, { width: postW, height: postH }]}>
                                    <Image source={{ uri: image.uri }} style={[styles.previewImageBig, { width: postW, height: postH }]} resizeMode="contain" />
                                    {/* Bottom-center badge inside actual image area */}
                                    <View style={[styles.badgeWrap, { bottom: overlayOffsetY + Math.max(16, Math.round((drawnH || postH) * 0.16)), width: postW }]}>
                                        <View style={styles.badgePill}>
                                            <View style={styles.badgeLogoCircle}>
                                                <Image source={require('../img/ciks512x512.png')} style={styles.badgeLogoImage} />
                                            </View>
                                            <Text style={styles.badgeText}>{shareMessage}</Text>
                                        </View>
                                    </View>
                                </View>
                            </LinearGradient>
                        </ViewShot>
                    ) : (
                        <LinearGradient colors={["#0a0a0a", "#1a1a2e", "#2d1b69"]} style={[styles.postBg, { width: postW, height: postH }]} collapsable={false}>
                            <View pointerEvents="none" style={styles.frameBorder} />
                            <LinearGradient pointerEvents="none" colors={["rgba(212,175,55,0.18)", "transparent"]} style={styles.edgeLeft} />
                            <LinearGradient pointerEvents="none" colors={["transparent", "rgba(212,175,55,0.18)"]} style={styles.edgeRight} />
                            <View style={[styles.imageWrapper, { width: postW, height: postH }]}>
                                <Image source={{ uri: image.uri }} style={[styles.previewImageBig, { width: postW, height: postH }]} resizeMode="contain" />
                                <View style={[styles.badgeWrap, { bottom: overlayOffsetY + Math.max(16, Math.round((drawnH || postH) * 0.16)), width: postW }]}>
                                    <View style={styles.badgePill}>
                                        <View style={styles.badgeLogoCircle}>
                                            <Image source={require('../img/ciks512x512.png')} style={styles.badgeLogoImage} />
                                        </View>
                                        <Text style={styles.badgeText}>{shareMessage}</Text>
                                    </View>
                                </View>
                            </View>
                        </LinearGradient>
                    )
                ) : null}

                <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                    {error && !result ? (
                        <View style={styles.errorCard}>
                            <Text style={styles.errorIcon}>💎</Text>
                            <Text style={styles.errorTitle}>{t('result.humanMissingTitle')}</Text>
                            <Text style={styles.errorMessage}>{error}</Text>
                            <Text style={styles.errorHint}>
                                {t('result.humanMissingHint')}
                            </Text>
                        </View>
                    ) : (
                        (() => {
                            const suggestions = Array.isArray(result?.suggestions) ? result.suggestions : [];
                            const renkTr = suggestions.find(s => typeof s === 'string' && s.startsWith('🎨 Renk Koordinasyonu:'));
                            const renkEn = suggestions.find(s => typeof s === 'string' && s.startsWith('🎨 Color Coordination:'));
                            const aksesuar = suggestions.find(s => typeof s === 'string' && (s.startsWith('💎 Aksesuar') || s.startsWith('💎 Aksesuar Önerisi:') || s.startsWith('💎 Accessory')));
                            const ayakkabi = suggestions.find(s => typeof s === 'string' && (s.startsWith('👟 Ayakkabı:') || s.startsWith('👟 Shoes:')));

                            const renkFromSections = result?.sections?.renkUyumlari;
                            const renkText = typeof renkFromSections === 'string' && renkFromSections.trim().length
                                ? renkFromSections.trim()
                                : (renkTr ? renkTr.replace('🎨 Renk Koordinasyonu: ', '') : (renkEn ? renkEn.replace('🎨 Color Coordination: ', '') : ''));

                            const consumed = new Set([renkTr, renkEn, aksesuar, ayakkabi].filter(Boolean));
                            const other = suggestions.filter(s => !consumed.has(s));

                            return (
                                <View style={styles.card}>
                                    <Text style={[styles.sectionTitle, styles.mt16]}>{t('result.sections.kombin')}</Text>
                                    <Text style={styles.valueText}>{result?.style || '-'}</Text>

                                    {renkText ? (
                                        <>
                                            <Text style={[styles.sectionTitle, styles.mt16]}>{t('result.sections.renk')}</Text>
                                            <Text style={styles.valueText}>{renkText}</Text>
                                        </>
                                    ) : null}

                                    {aksesuar ? (
                                        <>
                                            <Text style={[styles.sectionTitle, styles.mt16]}>{t('result.sections.aksesuar')}</Text>
                                            <Text style={styles.valueText}>{aksesuar.replace('💎 Aksesuar Önerisi: ', '').replace('💎 Aksesuar: ', '')}</Text>
                                        </>
                                    ) : null}

                                    {ayakkabi ? (
                                        <>
                                            <Text style={[styles.sectionTitle, styles.mt16]}>{t('result.sections.ayakkabi')}</Text>
                                            <Text style={styles.valueText}>{ayakkabi.replace('👟 Ayakkabı: ', '').replace('👟 Shoes: ', '')}</Text>
                                        </>
                                    ) : null}

                                    {result?.occasion ? (
                                        <>
                                            <Text style={[styles.sectionTitle, styles.mt16]}>{t('result.sections.ortam')}</Text>
                                            <Text style={styles.valueText}>{result.occasion}</Text>
                                        </>
                                    ) : null}

                                    {other?.length ? (
                                        <>
                                            <Text style={[styles.sectionTitle, styles.mt16]}>{t('result.sections.oneriler')}</Text>
                                            {other.map((s, idx) => (
                                                <Text key={`sugg-${idx}`} style={styles.suggestionText}>• {s}</Text>
                                            ))}
                                        </>
                                    ) : null}
                                </View>
                            );
                        })()
                    )}
                </ScrollView>
            </View>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleRetry}>
                    <Text style={styles.secondaryText}>{t('result.retry')}</Text>
                </TouchableOpacity>
                                    <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Feedback', { image, result })}>
                        <LinearGradient colors={["#FFD700", "#FFA500", "#FF6B6B"]} style={styles.primaryGradient}>
                            <Text style={styles.primaryText}>{t('result.continue')}</Text>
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
                                <Text style={styles.adCloseText}>{t('result.close')}</Text>
                            </View>
                            
                            <View style={styles.adBody}>
                                <Text style={styles.adIcon}>🎯</Text>
                                <Text style={styles.adTitle}>{t('result.adTitle')}</Text>
                                <Text style={styles.adDescription}>
                                    Production AdMob ID{'\n'}
                                    Gerçek reklam geliri üretiliyor
                                </Text>
                                
                                <View style={styles.adRevenueBadge}>
                                    <Text style={styles.adRevenueText}>{t('result.adRevenue')}</Text>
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
        marginTop: 30,
        marginBottom: 6,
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
    header: { paddingTop: 4, paddingBottom: 8, alignItems: 'center' },
    title: { display: 'none' },
    scoreContainer: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginTop: 8,
        gap: 12
    },
    scoreRowUnderLogo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 8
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
    shareButtonStrong: {
        backgroundColor: '#FFFFFF',
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20
    },
    shareIconStrong: { fontSize: 18, color: '#000000', fontWeight: '800' },
    error: { marginTop: 8, color: '#ffd1d1' },
    content: { flex: 1, alignItems: 'center', paddingHorizontal: 16, paddingTop: 4 },
    previewImage: {
        width: width * 0.8,
        height: width * 0.6,
        borderRadius: 16,
        resizeMode: 'cover',
        marginBottom: 20,
    },
    previewImageBig: {
        width: width * 0.96,
        height: width * 0.85,
        borderRadius: 0,
        resizeMode: 'contain',
        marginBottom: 14,
        marginTop: 0
    },
    shareCaptureArea: { alignItems: 'center' },
    postBg: { position: 'relative', overflow: 'hidden' },
    frameBorder: {
        position: 'absolute',
        left: 8,
        right: 8,
        top: 8,
        bottom: 8,
        borderWidth: 3,
        borderColor: '#FFD700',
    },
    edgeLeft: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 18,
    },
    edgeRight: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: 18,
    },
    captionBox: {
        paddingVertical: 14,
        paddingHorizontal: 18,
        backgroundColor: 'transparent',
        alignSelf: 'center',
        borderWidth: 0,
        borderColor: 'transparent',
        borderRadius: 0,
    },
    captionText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '800',
        textAlign: 'center'
    },
    captionLineTop: {
        height: 2,
        backgroundColor: '#D4AF37',
        marginBottom: 8,
    },
    captionLineBottom: {
        height: 2,
        backgroundColor: '#D4AF37',
        marginTop: 8,
    },
    captionOverlay: { display: 'none' },
    captionOverlayText: { display: 'none' },
    imageWrapper: { position: 'relative' },
    logoOverlay: { position: 'absolute', left: 10, top: 10 },
    logoBadge: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.95)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#eee'
    },
    logoBadgeImage: { width: 22, height: 22 },
    badgeWrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    badgePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 14,
        backgroundColor: 'rgba(0,0,0,0.65)',
        borderWidth: 1.5,
        borderColor: '#D4AF37',
    },
    badgeLogoCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#D4AF37'
    },
    badgeLogoImage: { width: 16, height: 16 },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: 0.3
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


