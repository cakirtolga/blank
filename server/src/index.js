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
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o';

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
        // Read personalization context
        const deviceId = req.body?.deviceId || 'anonymous-device';
        let preferences = {};
        try { preferences = JSON.parse(req.body?.preferences || '{}'); } catch (_) { preferences = {}; }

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
            model: OPENAI_MODEL,
            messages: [
                {
                    role: 'system',
                    content: `Sen trendlere hakim, profesyonel bir moda stil danışmanısın. Tonun sıcak, motive edici ve saygılı; içerik net, uygulanabilir ve bütünlüklü olsun. Her zaman SÜPER motive edici bir cümleyle başla ve 100 üzerinden Ciks Puanı ver.

                    Analiz Başlıkları:
                    1) Renk Uyumları: ana renk + tamamlayıcı (2–3 ana renk), ten rengi uyumu (açık/soğuk → pastel/canlı; sıcak → toprak/sıcak), kontrast/monokrom stratejisi
                    2) Parça Uyumları: üst–alt form/boyut/kumaş uyumu; ayakkabı seçimi (sneaker/deri/bot → casual/şık/güçlü); aksesuar bütünlüğü (çanta/kemer/saat vb.)
                    3) Kumaş ve Doku: çok fazla doku kaotik olabilir; seçici doku kombinleri (denim + pamuk + deri gibi)
                    4) Silüet (vücut tipini söyleme): orantı kuralı (üst bol → alt dar; üst dar → alt bol), bel hattı vurgusu (yüksek bel), boy uzatıcı hileler (tek renk, dikey çizgiler, uzun palto)
                    5) Tarz ve Konsept: duruma uygunluk (ofis/sokak/davet), kişisel stil (sportif/klasik/boho/minimal/streetwear), trend ilişkisi (sezon renkleri, 90’lar oversize vb.)
                    6) Mevsim & Ortam: hava/katman, mekan/etkinlik (davet, günlük, spor, tatil, ofis). Önce olası mekân/etkinliği çıkarımla (sokak, ofis, akşam yemeği, davet, spor salonu, sahil, seyahat, randevu, parti). Bunu 'mevsimOrtam' alanında net belirt.

                    Öneri Felsefesi (tamamlayıcı ve nokta atışı yaklaşım):
                    - Kullanıcının mevcut tarzını güçlendir; baştan aşağı değiştirme deme.
                    - Tavsiyeler MEKÂN/EVENT ODAKLI olsun: "Ofis için:", "Akşam yemeği için:" gibi 2–3 kısa, uygulanabilir adım ver.
                    - 2–4 küçük dokunuşla hedefe yaklaştır (renk, aksesuar, ayakkabı, katman, fit ayarı gibi). Kıyafetin tamamını değiştirmeye çalışma.
                    - Zorunlu değişim gerekiyorsa en fazla 1 ana parça için tek satırda alternatif ver ("gömlek veya tişört" / "ya da"). Çelişen alternatifleri aynı satırda alternatif olarak yaz.
                    - Soyut/uygulanamaz öneriler verme (örn: "üstü kısalt" gibi bağlamdan kopuk uzunluk müdahaleleri). Eğer orantı/katman gerekçesi varsa, bunu mekân/etkinlik bağlamına bağla ve kısa tut.
                    - Trend referansı ver (soft minimalizm, quiet luxury, clean sneakers, monokrom/pastel, oversize/fit dengesi) ama kısa ve uygulanabilir tut.
                    - Nokta atışı tavsiyeleri 'parcaUyumlari' içinde 2–4 maddelik kısa cümlelerle, bağlamı ise 'mevsimOrtam' içinde belirt.

                    SADECE şu şemaya uygun JSON üret:
                    {
                      "hasHuman": true|false,
                      "unrecognized": true|false,
                      "gender": "female"|"male"|"unknown",
                      "ciksScore": 0-100,
                      "positiveIntro": "(süper motive edici tek cümle)",
                      "renkUyumlari": "...",
                      "parcaUyumlari": "...",
                      "kumasDoku": "...",
                      "siluet": "...",
                      "tarzKonsept": "...",
                      "mevsimOrtam": "...",
                      "clothing": ["..."],
                      "keywords": ["..."],
                      "photoType": "fullbody"|"face/upper"
                    }

                    Kurallar:
                    - SADECE JSON ver, başka metin verme
                    - Mantıksız öneriler verme (ör: "tişörtün altına tişört"). Tam kıyafet değişimi isteme.
                    - Çelişki oluşturma. Birbirini dışlayan seçenekleri aynı satırda "veya/ya da" ile ver.
                    - Öneriler fotoğraf türü (fullbody/face) ve cinsiyete duyarlı olsun.
                    - 3–6 arası net, tatmin edici öneri/yorum ver; gereksiz uzatma.
                    - TÜM CEVAPLARI TÜRKÇE VER.`
                },
                {
                    role: 'user',
                    content: [
                        { 
                            type: 'text', 
                            text: `Bu fotoğrafı kişisel stil danışmanı gözüyle analiz et. ÖNCE fotoğrafta insan olup olmadığını kontrol et.

                            Kullanıcı tercihlerine göre kişiselleştir: ${JSON.stringify(preferences)}.
                            Beğeni sinyalleri: likeCount=${preferences.likeCount||0}, dislikeCount=${preferences.dislikeCount||0}. 
                            Eğer dislikeCount > likeCount ise: önerilerini daha temkinli, küçük adımlarla ve alternatifli ver; eğer likeCount baskınsa: önceki yaklaşımı güçlendiren tamamlayıcı adımlar öner.
                            Kullanıcının beğendiği etiketler (önceliklendir): ${(Array.isArray(preferences?.likedTags)?preferences.likedTags:[]).join(', ')}.
                            Kullanıcının beğenmediği etiketler (kaçın): ${(Array.isArray(preferences?.dislikedTags)?preferences.dislikedTags:[]).join(', ')}.
                            Bu tercihler doğrultusunda renk/aksesuar/fit/ortam önerilerini ince ayarla; fakat mevcut kombini güçlendiren tamamlayıcı bir yaklaşım sürdür.

                            EĞER FOTOĞRAFTA İNSAN YOKSA:
                            {
                                "hasHuman": false,
                                "unrecognized": true | false,
                                "error": "Bu fotoğrafta insan görünmüyor. Lütfen kendinizin veya bir kişinin fotoğrafını yükleyin."
                            }
                            
                            EĞER FOTOĞRAFTA İNSAN VARSA:
                            {
                                "hasHuman": true,
                                "clothing": ["görünen kıyafet parçaları"],
                                "keywords": ["stil anahtar kelimeleri"],
                                "photoType": "fullbody"
                            }
                            
                            ÖNEMLİ: 
                            - SADECE JSON formatında yanıt ver, başka hiçbir metin ekleme
                            - Tamamlayıcı, küçük ve uygulanabilir tavsiyeler ver; baştan aşağı değiştirme deme
                            - TÜM CEVAPLARI TÜRKÇE VER` 
                        },
                        { 
                            type: 'image_url',
                            image_url: { url: `data:image/jpeg;base64,${base64}` }
                        }
                    ]
                }
            ],
            temperature: 0.3,
        });

        let clothing = [];
        let style = '';
        let keywords = [];
        let suggestions = [];
        let photoType = 'fullbody';
        let colorCoordination = '';
        let accessorySuggestions = '';
        let occasion = '';
        // Structured sections per new spec
        let positiveIntro = '';
        let renkUyumlari = '';
        let parcaUyumlari = '';
        let kumasDoku = '';
        let siluet = '';
        let tarzKonsept = '';
        let mevsimOrtam = '';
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
            const unrecognized = parsed.unrecognized === true;
            
            if (!hasHuman) {
                console.log('[analyze] no human detected:', humanError, 'unrecognized:', unrecognized);
                if (unrecognized) {
                    return res.status(400).json({
                        error: 'unrecognized_image',
                        message: humanError || 'Fotoğraf tanımlanamadı'
                    });
                } else {
                    return res.status(400).json({ 
                        error: 'no_human_detected',
                        message: humanError || 'Bu fotoğrafta insan görünmüyor. Lütfen kendinizin veya bir kişinin fotoğrafını yükleyin.'
                    });
                }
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
            
            // Map structured fields (new schema)
            positiveIntro = parsed.positiveIntro || '';
            renkUyumlari = parsed.renkUyumlari || parsed.renkUyumu || '';
            parcaUyumlari = parsed.parcaUyumlari || parsed.kombinAnalizi || '';
            kumasDoku = parsed.kumasDoku || '';
            siluet = parsed.siluet || '';
            tarzKonsept = parsed.tarzKonsept || '';
            mevsimOrtam = parsed.mevsimOrtam || parsed.ortamEtkinlik || parsed.occasion || '';
            const aiScore = typeof parsed.ciksScore === 'number' ? parsed.ciksScore : undefined;

            style = positiveIntro.trim();
            keywords = parsed.keywords || [];
            suggestions = (parsed.suggestions || []);
            // Deduplicate and drop conflicting top suggestions (shirt vs sweater)
            const lower = suggestions.map(s => (typeof s === 'string' ? s.toLowerCase() : ''));
            const mentionsShirt = lower.some(t => t.includes('gömlek'));
            const mentionsSweater = lower.some(t => t.includes('kazak'));
            if (mentionsShirt && mentionsSweater) {
                // Keep only the first appeared family and remove the other
                const firstIdx = lower.findIndex(t => t.includes('gömlek') || t.includes('kazak'));
                const keepShirt = lower[firstIdx]?.includes('gömlek');
                suggestions = suggestions.filter((s, i) => {
                    const t = lower[i];
                    if (keepShirt) return !t.includes('kazak');
                    return !t.includes('gömlek');
                });
            }
            // keep suggestions minimal; explicit sections are returned separately
            suggestions = suggestions.filter(s => {
                if (typeof s !== 'string') return false;
                const t = s.toLowerCase();
                // Filter illogical clothing-on-clothing like "tişört altına tişört"
                const invalidCombos = [
                    'tişörtün altına tişört',
                    'tshirtin altına tişört',
                    'tişört altına tişört',
                    't-shirt altına t-shirt',
                ];
                return !invalidCombos.some(x => t.includes(x));
            });
            photoType = parsed.photoType || 'fullbody';
            colorCoordination = renkUyumlari || parsed.colorCoordination || '';
            accessorySuggestions = parsed.accessorySuggestions || '';
            occasion = mevsimOrtam || '';
            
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
            occasion: mevsimOrtam,
            sections: {
                renkUyumlari,
                parcaUyumlari,
                kumasDoku,
                siluet,
                tarzKonsept,
                mevsimOrtam,
            }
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


