import * as Localization from 'expo-localization';

// Minimal, dependency-light i18n helper
// Usage: import { t } from './services/i18n'; t('onboarding.start')

const resources = {
  tr: {
    onboarding: {
      appName: 'Ciks',
      tagline: 'Kişisel Moda Asistanın',
      description: 'Aynada fotoğrafını çek, olmuş mu olmamış mı öğren. Tavsiye Al.',
      start: 'Başla',
      footer: 'Sadece 3 tıklama ile ciks ol!',
    },
    photo: {
      title: 'Fotoğrafını Seç',
      subtitle: 'Kameradan çek veya galeriden yükle',
      hintZoom: '✓ İki parmakla yakınlaştır/uzaklaştır.',
      placeholder: 'Fotoğraf seçmek için aşağıdaki butonları kullan',
      camera: 'Kamera',
      gallery: 'Galeri',
      analyze: '✨ Ciks mi?',
      alertNeedPhoto: 'Lütfen önce bir fotoğraf seçin',
      permTitle: 'İzin Gerekli',
      permCamera: 'Kamera izni verilmedi',
      permGallery: 'Galeri izni verilmedi',
    },
    feedback: {
      title: 'Kişisel Tarz Keşfi',
      subtitle: 'Tarza dair tercihlerinizi öğrenelim',
      styleQuestion: '💎 Hangi tarzı tercih edersiniz?',
      occasionQuestion: '🎯 Hangi ortamlar için giyinirsiniz?',
      likeQuestion: '📝 Analiz sonuçlarını beğendiniz mi?',
      likeYes: '👍 Beğendim',
      likeNo: '👎 Beğenmedim',
      savedTitle: 'Tarza Dair Tercihleriniz Kaydedildi!',
      savedBody: 'Gelecekteki analizlerinizde bu tercihlerinizi dikkate alacağız.',
      returningHome: 'Ana sayfaya dönülüyor...',
      styles: {
        casual: 'Casual',
        formal: 'Resmi',
        street: 'Street',
        elegant: 'Şık',
        bohemian: 'Bohem',
        minimalist: 'Minimalist',
      },
      occasions: {
        daily: 'Günlük',
        work: 'İş',
        party: 'Parti',
        date: 'Randevu',
        sport: 'Spor',
        travel: 'Seyahat',
      },
    },
    analysis: {
      analyzing: 'Ne kadar cikssin? Geliyor...',
    },
    result: {
      sharePreparingTitle: 'Paylaşım için hazırlık',
      sharePreparingMsg: 'Paylaşım görseli oluşturulamadı. Lütfen uygulamayı yeniden başlatın.',
      shareErrorTitle: 'Hata',
      shareErrorMsg: 'Paylaşım görseli oluşturulamadı',
      shareDialogTitle: 'Ciks Skorunu Paylaş',
      shareDialogSubject: 'Ciks Skorunu Paylaş',
      shareFailed: 'Paylaşım sırasında bir hata oluştu',
      scoreLabel: 'Ciks Skoru',
      humanMissingTitle: 'İnsan Tespit Edilemedi',
      humanMissingHint: 'Lütfen kendinizin veya bir kişinin net bir fotoğrafını yükleyin.',
      retry: 'Tekrar Dene',
      continue: 'Devam',
      adTitle: 'AdMob Reklamı',
      adRevenue: '💰 Reklam',
      close: 'Kapat',
      sections: {
        kombin: '💎 Kombin Analizi',
        renk: '🎨 Renk Uyumu',
        aksesuar: '👜 Çanta & Aksesuar',
        ayakkabi: '👟 Ayakkabı',
        ortam: '🎯 Ortam & Etkinlik',
        oneriler: '💎 Öneriler',
      },
      badge: (score) => `Cikkks (${score})!`,
    },
    errors: {
      unrecognizedImage: 'Fotoğraf tanımlanamadı',
      genericAnalysis: 'Analiz sırasında bir hata oluştu',
    }
  },
  en: {
    onboarding: {
      appName: 'Ciks',
      tagline: 'Your Personal Style Assistant',
      description: 'Snap your mirror photo, get style feedback and tips.',
      start: 'Start',
      footer: 'Be ciks in just 3 taps!',
    },
    photo: {
      title: 'Select Your Photo',
      subtitle: 'Take a photo or choose from gallery',
      hintZoom: '✓ Pinch to zoom in/out.',
      placeholder: 'Use the buttons below to choose a photo',
      camera: 'Camera',
      gallery: 'Gallery',
      analyze: '✨ Is it Ciks?',
      alertNeedPhoto: 'Please select a photo first',
      permTitle: 'Permission Required',
      permCamera: 'Camera permission not granted',
      permGallery: 'Gallery permission not granted',
    },
    feedback: {
      title: 'Personal Style Discovery',
      subtitle: 'Let’s learn your style preferences',
      styleQuestion: '💎 Which style do you prefer?',
      occasionQuestion: '🎯 What occasions do you dress for?',
      likeQuestion: '📝 Did you like the analysis results?',
      likeYes: '👍 I liked it',
      likeNo: '👎 I didn’t like it',
      savedTitle: 'Your Style Preferences Are Saved!',
      savedBody: 'We will consider these preferences in future analyses.',
      returningHome: 'Returning to home...',
      styles: {
        casual: 'Casual',
        formal: 'Formal',
        street: 'Street',
        elegant: 'Elegant',
        bohemian: 'Bohemian',
        minimalist: 'Minimalist',
      },
      occasions: {
        daily: 'Daily',
        work: 'Work',
        party: 'Party',
        date: 'Date',
        sport: 'Sport',
        travel: 'Travel',
      },
    },
    analysis: {
      analyzing: 'Analyzing your style...',
    },
    result: {
      sharePreparingTitle: 'Preparing Share',
      sharePreparingMsg: 'Could not generate share image. Please restart the app.',
      shareErrorTitle: 'Error',
      shareErrorMsg: 'Could not generate share image',
      shareDialogTitle: 'Share Ciks Score',
      shareDialogSubject: 'Share Ciks Score',
      shareFailed: 'An error occurred while sharing',
      scoreLabel: 'Ciks Score',
      humanMissingTitle: 'No Person Detected',
      humanMissingHint: 'Please upload a clear photo of yourself or a person.',
      retry: 'Try Again',
      continue: 'Continue',
      adTitle: 'AdMob Ad',
      adRevenue: '💰 Ad',
      close: 'Close',
      sections: {
        kombin: '💎 Outfit Analysis',
        renk: '🎨 Color Harmony',
        aksesuar: '👜 Bag & Accessories',
        ayakkabi: '👟 Shoes',
        ortam: '🎯 Occasion & Event',
        oneriler: '💎 Recommendations',
      },
      badge: (score) => `Cikkks (${score})!`,
    },
    errors: {
      unrecognizedImage: 'Unrecognized image',
      genericAnalysis: 'An error occurred during analysis',
    }
  },
};

const deviceLocales = Array.isArray(Localization.locales) && Localization.locales.length > 0
  ? Localization.locales
  : [{ languageCode: (Localization.locale && Localization.locale.split('-')[0]) || 'tr' }];

const primaryCandidate = deviceLocales[0]?.languageCode || (Localization.locale && Localization.locale.split('-')[0]) || 'tr';
const primaryLang = String(primaryCandidate).toLowerCase();

let currentLang = resources[primaryLang] ? primaryLang : 'tr';

export const setLanguage = (lang) => {
  if (resources[lang]) {
    currentLang = lang;
  }
};

export const t = (key, ...args) => {
  const parts = key.split('.');
  let obj = resources[currentLang];
  for (let i = 0; i < parts.length; i += 1) {
    if (obj && typeof obj === 'object') obj = obj[parts[i]];
  }
  if (typeof obj === 'function') return obj(...args);
  return obj || key;
};

export const getCurrentLanguage = () => currentLang;


