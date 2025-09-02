import Constants from 'expo-constants';

const API_BASE = Constants.expoConfig?.extra?.API_URL || 'http://localhost:4000';

export async function analyzeImage(localUri) {
    try {
        console.log('Starting image analysis for:', localUri);
        console.log('API Base URL:', API_BASE);
        
        const form = new FormData();
        const filename = localUri.split('/').pop() || 'photo.jpg';
        const match = /\.([a-zA-Z0-9]+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        form.append('image', { uri: localUri, name: filename, type });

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


