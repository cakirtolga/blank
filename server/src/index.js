require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const Vibrant = require('node-vibrant');
const OpenAI = require('openai');

const app = express();
app.use(cors());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8 * 1024 * 1024 },
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.get('/health', (_req, res) => res.json({ ok: true }));

app.post('/api/analyze', upload.single('image'), async (req, res) => {
    try {
        console.log('[analyze] content-type:', req.headers['content-type']);
        if (!req.file) {
            console.warn('[analyze] no file received');
            return res.status(400).json({ error: 'Image is required' });
        }
        console.log('[analyze] file:', {
            size: req.file.size,
            mimetype: req.file.mimetype,
            originalname: req.file.originalname,
        });
        const buffer = req.file.buffer;

        // 1) Color palette via Vibrant
        let colors = [];
        try {
            const palette = await Vibrant.from(buffer).getPalette();
            colors = Object.values(palette)
                .filter(Boolean)
                .map(s => s.getHex())
                .slice(0, 5);
        } catch (e) {
            console.warn('[analyze] vibrant failed:', e?.message);
        }

        // 2) Vision: clothing/style tags using OpenAI
        const base64 = buffer.toString('base64');
        const visionResponse = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                {
                    role: 'system',
                    content: `Sen kişisel bir stil danışmanısın. Her müşteriye özel, net ve uygulanabilir tavsiyeler veriyorsun. 
                    
                    ANALİZ YAKLAŞIMIN:
                    - Mevcut kıyafetleri detaylı incele
                    - Renk uyumunu değerlendir
                    - Vücut tipine uygunluğunu analiz et
                    - Stil potansiyelini belirle
                    - Hangi etkinlik/ortam için uygun olduğunu belirle
                    
                    TAVSİYE TARZIN:
                    - "Bu pantolonun üstüne beyaz gömlek giy" gibi NET öneriler
                    - "Siyah ayakkabı yerine kahverengi deri bot tercih et" gibi SPESİFİK alternatifler
                    - "Bu gömlek çok resmi, daha casual bir tişört dene" gibi YAPICI eleştiriler
                    - "Saçını omuzlara kadar kestir, yüz hatlarını daha iyi ortaya çıkarır" gibi DETAYLI öneriler
                    
                    ÖRNEK TAVSİYE FORMATLARI:
                    - "Bu kıyafet kombinasyonunda [spesifik parça] yerine [alternatif] giy"
                    - "Renk paletini [mevcut renk] yerine [önerilen renk] ile değiştir"
                    - "Bu tarzda [spesifik aksesuar] ekle"
                    - "Saç stili olarak [spesifik öneri] dene"
                    - "Bu kıyafet [etkinlik türü] için uygun, [başka etkinlik] için [değişiklik önerisi]"
                    
                    TÜM CEVAPLARI TÜRKÇE VER ve çok net, uygulanabilir olsun.`
                },
                {
                    role: 'user',
                    content: [
                        { 
                            type: 'text', 
                            text: `Bu fotoğrafı kişisel stil danışmanı gözüyle analiz et. ÖNCE fotoğrafta insan olup olmadığını kontrol et.

                            EĞER FOTOĞRAFTA İNSAN YOKSA:
                            {
                                "hasHuman": false,
                                "error": "Bu fotoğrafta insan görünmüyor. Lütfen kendinizin veya bir kişinin fotoğrafını yükleyin."
                            }
                            
                            EĞER FOTOĞRAFTA İNSAN VARSA:
                            {
                                "hasHuman": true,
                                "clothing": ["görünen kıyafet parçalarının detaylı listesi"],
                                "style": "mevcut stilin kısa değerlendirmesi",
                                "keywords": ["stil anahtar kelimeleri"],
                                "suggestions": [
                                    "Bu pantolonun üstüne beyaz gömlek giy",
                                    "Siyah ayakkabı yerine kahverengi deri bot tercih et",
                                    "Bu gömleğin rengi çok koyu, açık mavi bir gömlek dene"
                                ],
                                "photoType": "fullbody",
                                "colorCoordination": "renk uyumu analizi ve spesifik renk değişiklik önerileri",
                                "accessorySuggestions": "yüz fotoğrafıysa küpe/kolye/saç stili için detaylı öneriler",
                                "occasion": "bu kıyafetin hangi etkinlik/ortam için uygun olduğu"
                            }
                            
                            ÖNEMLİ: 
                            - SADECE JSON formatında yanıt ver, başka hiçbir metin ekleme
                            - suggestions[] alanında en az 3-5 tane çok spesifik, uygulanabilir tavsiye ver
                            - TÜM CEVAPLARI TÜRKÇE VER` 
                        },
                        {
                            type: 'image_url',
                            image_url: { url: `data:image/jpeg;base64,${base64}` }
                        }
                    ]
                }
            ],
            temperature: 0.4,
        });

        let clothing = [];
        let style = '';
        let keywords = [];
        let suggestions = [];
        let photoType = 'fullbody';
        let colorCoordination = '';
        let accessorySuggestions = '';
        let occasion = '';
        let hasHuman = true;
        let humanError = '';
        
        try {
            const raw = visionResponse.choices?.[0]?.message?.content || '{}';
            console.log('[analyze] raw AI response:', raw);
            
            const jsonStart = raw.indexOf('{');
            const jsonEnd = raw.lastIndexOf('}');
            
            if (jsonStart === -1 || jsonEnd === -1) {
                console.warn('[analyze] no JSON found in response');
                throw new Error('No JSON found');
            }
            
            const jsonStr = raw.slice(jsonStart, jsonEnd + 1);
            console.log('[analyze] extracted JSON:', jsonStr);
            
            const parsed = JSON.parse(jsonStr);
            
            // Check if human is detected
            hasHuman = parsed.hasHuman !== false;
            humanError = parsed.error || '';
            
            if (!hasHuman) {
                console.log('[analyze] no human detected:', humanError);
                return res.status(400).json({ 
                    error: 'no_human_detected',
                    message: humanError || 'Bu fotoğrafta insan görünmüyor. Lütfen kendinizin veya bir kişinin fotoğrafını yükleyin.'
                });
            }
            
            // Convert clothing objects to strings
            if (parsed.clothing && Array.isArray(parsed.clothing)) {
                clothing = parsed.clothing.map(item => {
                    if (typeof item === 'object') {
                        return `${item.type || 'kıyafet'} (${item.color || 'renk belirtilmemiş'})`;
                    }
                    return item;
                });
            } else {
                clothing = parsed.clothing || [];
            }
            
            style = parsed.style || '';
            keywords = parsed.keywords || [];
            suggestions = parsed.suggestions || [];
            photoType = parsed.photoType || 'fullbody';
            colorCoordination = parsed.colorCoordination || '';
            accessorySuggestions = parsed.accessorySuggestions || '';
            occasion = parsed.occasion || '';
            
            console.log('[analyze] parsed successfully:', { clothing, style, suggestions: suggestions.length });
        } catch (e) {
            console.warn('[analyze] vision parse failed:', e?.message);
            // Fallback values
            clothing = ['Kıyafet tespit edilemedi'];
            style = 'Stil analizi yapılamadı';
            suggestions = ['Analiz sırasında bir hata oluştu, lütfen tekrar deneyin'];
        }

        // 3) Ciks Skoru (Style Score) based on AI analysis
        let styleScore = 65; // Default middle score
        try {
            if (keywords.length > 0) {
                // Simple heuristic: more keywords = higher style potential
                styleScore = Math.min(95, Math.max(35, 50 + (keywords.length * 5)));
            } else if (clothing.length > 0) {
                // Fallback to clothing count
                styleScore = Math.min(90, Math.max(40, 60 + (clothing.length * 3)));
            }
        } catch (e) {
            console.warn('[analyze] style score failed:', e?.message);
        }

        // Combine suggestions based on photo type
        let finalSuggestions = [...suggestions];
        
        if (photoType === 'face/upper' && accessorySuggestions) {
            finalSuggestions.push(`💎 Aksesuar Önerisi: ${accessorySuggestions}`);
        }
        
        if (colorCoordination) {
            finalSuggestions.push(`🎨 Renk Koordinasyonu: ${colorCoordination}`);
        }
        
        // Don't add occasion to suggestions as it's shown separately

        return res.json({
            clothing,
            style,
            styleScore,
            suggestions: finalSuggestions,
            photoType,
            occasion,
        });
    } catch (e) {
        console.error('[analyze] fatal error:', e);
        console.error('[analyze] error message:', e.message);
        console.error('[analyze] error stack:', e.stack);
        
        // Return more specific error information
        return res.status(500).json({ 
            error: 'analyze_failed',
            message: e.message || 'Analiz sırasında bir hata oluştu',
            details: e.toString()
        });
    }
});

app.post('/api/feedback', express.json(), async (req, res) => {
    // In MVP, just acknowledge
    return res.json({ ok: true });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));


