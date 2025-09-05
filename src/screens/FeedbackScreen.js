import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { submitFeedback } from '../services/api';
import { t } from '../services/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FeedbackScreen = ({ route, navigation }) => {
    const { image, result } = route?.params || {};
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const [selectedStyle, setSelectedStyle] = useState(null);
    const [selectedOccasion, setSelectedOccasion] = useState(null);

    const styleOptions = [
        { id: 'casual', label: t('feedback.styles.casual'), emoji: '👕' },
        { id: 'formal', label: t('feedback.styles.formal'), emoji: '👔' },
        { id: 'street', label: t('feedback.styles.street'), emoji: '👟' },
        { id: 'elegant', label: t('feedback.styles.elegant'), emoji: '💎' },
        { id: 'bohemian', label: t('feedback.styles.bohemian'), emoji: '🌸' },
        { id: 'minimalist', label: t('feedback.styles.minimalist'), emoji: '⚪' }
    ];

    const occasionOptions = [
        { id: 'daily', label: t('feedback.occasions.daily'), emoji: '☀️' },
        { id: 'work', label: t('feedback.occasions.work'), emoji: '💼' },
        { id: 'party', label: t('feedback.occasions.party'), emoji: '🎉' },
        { id: 'date', label: t('feedback.occasions.date'), emoji: '💕' },
        { id: 'sport', label: t('feedback.occasions.sport'), emoji: '🏃' },
        { id: 'travel', label: t('feedback.occasions.travel'), emoji: '✈️' }
    ];

    const handleFeedback = async (isLiked) => {
        if (submitting) return;
        setSubmitting(true);
        try {
            // Merge and persist preferences locally (device-scoped)
            const KEY = 'ciks_user_preferences';
            const prev = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}');
            // Derive tag signals from current result (overwrite mode)
            const keywordTags = Array.isArray(result?.keywords) ? result.keywords : [];
            const newTags = [];
            if (selectedStyle) newTags.push(selectedStyle);
            keywordTags.forEach(t => { if (typeof t === 'string') newTags.push(t); });
            const currentTags = newTags.map(t => String(t).toLowerCase());
            const likedTags = isLiked ? currentTags : [];
            const dislikedTags = isLiked ? [] : currentTags;
            const merged = {
                lastLiked: isLiked,
                style: selectedStyle || null,
                occasion: selectedOccasion || null,
                likeCount: isLiked ? 1 : 0,
                dislikeCount: isLiked ? 0 : 1,
                likedTags,
                dislikedTags,
                updatedAt: Date.now(),
            };
            await AsyncStorage.setItem(KEY, JSON.stringify(merged));

            await submitFeedback({ 
                image, 
                result, 
                isLiked, 
                selectedStyle, 
                selectedOccasion,
                userPreferences: {
                    ...merged
                }
            });
            setDone(true);
            setTimeout(() => navigation.popToTop(), 2000);
        } catch (e) {
            setDone(true);
            setTimeout(() => navigation.popToTop(), 2000);
        } finally {
            setSubmitting(false);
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
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.title}>{t('feedback.title')}</Text>
                <Text style={styles.subtitle}>{t('feedback.subtitle')}</Text>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('feedback.styleQuestion')}</Text>
                    <View style={styles.optionsGrid}>
                        {styleOptions.map((option) => (
                            <TouchableOpacity
                                key={option.id}
                                style={[
                                    styles.optionBtn,
                                    selectedStyle === option.id && styles.selectedOption
                                ]}
                                onPress={() => setSelectedStyle(option.id)}
                            >
                                <Text style={styles.optionEmoji}>{option.emoji}</Text>
                                <Text style={[
                                    styles.optionText,
                                    selectedStyle === option.id && styles.selectedOptionText
                                ]}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('feedback.occasionQuestion')}</Text>
                    <View style={styles.optionsGrid}>
                        {occasionOptions.map((option) => (
                            <TouchableOpacity
                                key={option.id}
                                style={[
                                    styles.optionBtn,
                                    selectedOccasion === option.id && styles.selectedOption
                                ]}
                                onPress={() => setSelectedOccasion(option.id)}
                            >
                                <Text style={styles.optionEmoji}>{option.emoji}</Text>
                                <Text style={[
                                    styles.optionText,
                                    selectedOccasion === option.id && styles.selectedOptionText
                                ]}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('feedback.likeQuestion')}</Text>
                    <View style={styles.row}>
                        <TouchableOpacity 
                            style={[styles.thumbBtn, { marginRight: 12 }]} 
                            onPress={() => handleFeedback(true)} 
                            disabled={submitting}
                        >
                            <Text style={styles.thumbText}>{t('feedback.likeYes')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={styles.thumbBtn} 
                            onPress={() => handleFeedback(false)} 
                            disabled={submitting}
                        >
                            <Text style={styles.thumbText}>{t('feedback.likeNo')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {done ? (
                    <View style={styles.successSection}>
                        <Text style={styles.successIcon}>✨</Text>
                        <Text style={styles.successTitle}>{t('feedback.savedTitle')}</Text>
                        <Text style={styles.successText}>
                            {t('feedback.savedBody')}
                        </Text>
                        <Text style={styles.info}>{t('feedback.returningHome')}</Text>
                    </View>
                ) : null}
            </ScrollView>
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
    content: { flex: 1, padding: 20 },
    title: { 
        color: '#FFFFFF', 
        fontSize: 24, 
        fontWeight: '800', 
        textAlign: 'center',
        textShadowColor: '#FFFFFF', 
        textShadowOffset: { width: 0, height: 0 }, 
        textShadowRadius: 8,
        marginBottom: 8
    },
    subtitle: { 
        color: '#fff', 
        opacity: 0.8, 
        textAlign: 'center',
        marginBottom: 30,
        fontSize: 16
    },
    section: {
        marginBottom: 30,
    },
    sectionTitle: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 16,
        textAlign: 'center',
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 6,
    },
    optionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
    },
    optionBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        width: '30%',
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    selectedOption: {
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderColor: '#FFFFFF',
        shadowOpacity: 0.6,
    },
    optionEmoji: {
        fontSize: 24,
        marginBottom: 8,
    },
    optionText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    selectedOptionText: {
        fontWeight: '800',
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 4,
    },
    row: { 
        flexDirection: 'row', 
        justifyContent: 'center',
        marginTop: 16 
    },
    thumbBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 0,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
        elevation: 3,
    },
    thumbText: { 
        color: '#fff', 
        fontWeight: '700',
        fontSize: 16
    },
    successSection: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
        marginTop: 20,
    },
    successIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    successTitle: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 12,
        textShadowColor: '#FFFFFF',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 6,
    },
    successText: {
        color: 'rgba(255, 255, 255, 0.9)',
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 16,
        lineHeight: 24,
    },
    info: { 
        color: '#fff', 
        marginTop: 16,
        textAlign: 'center',
        fontSize: 14,
        opacity: 0.8
    },
});

export default FeedbackScreen;


