import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentLanguage } from './i18n';

const API_BASE = Constants.expoConfig?.extra?.API_URL || 'http://localhost:4000';

export async function analyzeImage(localUri, preferences = {}) {
    try {
        console.log('Starting image analysis for:', localUri);
        console.log('API Base URL:', API_BASE);
        
        const form = new FormData();
        const filename = localUri.split('/').pop() || 'photo.jpg';
        const match = /\.([a-zA-Z0-9]+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        form.append('image', { uri: localUri, name: filename, type });

        // Device-scoped personalization
        const deviceId = await getDeviceId();
        form.append('deviceId', deviceId);
        form.append('preferences', JSON.stringify(preferences || {}));
        // Pass current UI language to backend ('tr' or 'en')
        try {
            const lang = (getCurrentLanguage && typeof getCurrentLanguage === 'function') ? getCurrentLanguage() : 'tr';
            form.append('lang', lang && lang.startsWith('tr') ? 'tr' : 'en');
        } catch (_) {
            form.append('lang', 'tr');
        }

        console.log('Sending request to:', `${API_BASE}/api/analyze`);
        
        const res = await fetch(`${API_BASE}/api/analyze`, {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: form,
        });
        
        console.log('Response status:', res.status);
        console.log('Response ok:', res.ok);
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            console.error('API Error:', errorData);
            
            const error = new Error(errorData.message || 'Analiz sırasında bir hata oluştu');
            error.error = errorData.error;
            error.message = errorData.message;
            error.details = errorData.details;
            throw error;
        }
        
        const result = await res.json();
        console.log('Analysis result:', result);
        return result;
        
    } catch (error) {
        console.error('Analyze image error:', error);
        console.error('Error message:', error.message);
        console.error('Error details:', error.details);
        
        // Re-throw with more context
        const enhancedError = new Error(error.message || 'Analiz sırasında bir hata oluştu');
        enhancedError.originalError = error;
        enhancedError.details = error.details;
        throw enhancedError;
    }
}

export async function submitFeedback(payload) {
    const res = await fetch(`${API_BASE}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('feedback_failed');
    return res.json();
}

async function getDeviceId() {
    // Persist a random device key the first time; avoids expo-application dependency
    const KEY = 'ciks_device_id';
    try {
        const existing = await AsyncStorage.getItem(KEY);
        if (existing) return existing;
        const random = `dev_${Math.random().toString(36).slice(2)}_${Date.now()}`;
        await AsyncStorage.setItem(KEY, random);
        return random;
    } catch (_) {
        return 'anonymous-device';
    }
}


