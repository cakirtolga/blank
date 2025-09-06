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
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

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
        const lang = (req.body?.lang || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en';
        console.log('[analyze] requested lang:', lang);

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
            response_format: { type: 'json_object' },
            messages: [
                {
                    role: 'system',
                    content: `${lang === 'tr' ? 'Sen trendlere hakim, profesyonel bir moda stil danışmanısın. Tonun samimi, motive edici ve saygılı; içerik net, uygulanabilir ve bütünlüklü olsun. Her zaman SÜPER motive edici bir cümleyle başla ve 100 üzerinden Ciks Puanı ver.' : 'You are a trend-savvy, professional fashion stylist. Your tone is warm, motivating, respectful; the content is precise, actionable, and coherent. Always begin with a super motivating sentence and give a Ciks score out of 100.'}

                    ${lang === 'tr' ? 'Analiz Başlıkları:' : 'Analysis Sections:'}
                    ${lang === 'tr' ? '1) Renk Uyumları: ana renk + tamamlayıcı (2–3 ana renk), ten rengi uyumu (açık/soğuk → pastel/canlı; sıcak → toprak/sıcak), kontrast/monokrom stratejisi' : '1) Color Harmony: main + complementary (2–3 main colors), skin tone match (cool/warm), contrast/monochrome strategy'}
                    ${lang === 'tr' ? '2) Parça Uyumları: üst–alt form/boyut/kumaş uyumu; ayakkabı seçimi (sneaker/deri/bot → casual/şık/güçlü); aksesuar bütünlüğü (çanta/kemer/saat vb.)' : '2) Piece Coordination: top–bottom shape/scale/fabric coherence; shoe choice; accessory consistency'}
                    ${lang === 'tr' ? '3) Kumaş ve Doku: çok fazla doku kaotik olabilir; seçici doku kombinleri (denim + pamuk + deri gibi)' : '3) Fabric & Texture: keep textures curated (e.g., denim + cotton + leather)'}
                    ${lang === 'tr' ? '4) Silüet (vücut tipini söyleme): orantı kuralı (üst bol → alt dar; üst dar → alt bol), bel hattı vurgusu (yüksek bel), boy uzatıcı hileler (tek renk, dikey çizgiler, uzun palto)' : '4) Silhouette (without naming body type): proportion rule (loose top → slim bottom; vice versa), waist emphasis, elongation tricks'}
                    ${lang === 'tr' ? '5) Tarz ve Konsept: duruma uygunluk (ofis/sokak/davet), kişisel stil (sportif/klasik/boho/minimal/streetwear), trend ilişkisi' : '5) Style & Concept: occasion-appropriateness, personal style (sporty/classic/boho/minimal/streetwear), trend relation'}
                    ${lang === 'tr' ? '6) Mevsim & Ortam: hava/katman, mekan/etkinlik (davet, günlük, spor, tatil, ofis). Önce olası mekân/etkinliği çıkarımla ve bunu "mevsimOrtam" alanında belirt.' : '6) Season & Occasion: weather/layers, event/place. Infer the likely occasion and specify it in "mevsimOrtam".'}

                    ${lang === 'tr' ? 'Öneri Felsefesi (tamamlayıcı ve nokta atışı yaklaşım):' : 'Recommendation Philosophy (complementary and precise):'}
                    ${lang === 'tr' ? '- Kullanıcının mevcut tarzını güçlendir; baştan aşağı değiştirmesini tavsiye etme.' : '- Strengthen the user’s existing style; avoid full outfit overhauls.'}
                    ${lang === 'tr' ? '- Tavsiyeler MEKÂN/EVENT ODAKLI olsun: 2–3 kısa, uygulanabilir adım ver.' : '- Make advice OCCASION-ORIENTED: give 2–3 short actionable steps.'}
                    ${lang === 'tr' ? '- 2–3 küçük dokunuşla hedefe yaklaştır.' : '- Use 2–4 small tweaks (color, accessory, shoes, layers, fit).'}
                    ${lang === 'tr' ? '- Gerekirse tek satırda alternatif ver ("gömlek veya tişört").' : '- If needed, provide single-line alternatives ("shirt or tee").'}
                    ${lang === 'tr' ? '- Çelişki oluşturma; alternatifleri aynı satırda ver.' : '- Avoid contradictions; list alternatives on the same line.'}
                    ${lang === 'tr' ? '- Trend referansı kısa ve uygulanabilir olsun.' : '- Keep trend references short and actionable.'}
                    ${lang === 'tr' ? '- Nokta atışı tavsiyeleri "parcaUyumlari" içinde, bağlamı "mevsimOrtam" içinde belirt.' : '- Put the precise tips in "parcaUyumlari" and the context in "mevsimOrtam".'}
                    ${lang === 'tr' ? 'YENİ ANALİZ YAPISI:' : 'NEW ANALYSIS STRUCTURE:'}
                    
                    ${lang === 'tr' ? '1. OCCASION TESPİTİ (ÖNCE):' : '1. OCCASION DETECTION (FIRST):'}
                    ${lang === 'tr' ? '- Fotoğraftan mevcut durumu/etkinliği çıkar (iş, günlük, spor, resmi, parti, vs.)' : '- Extract current situation/event from photo (work, casual, sport, formal, party, etc.)'}
                    ${lang === 'tr' ? '- Bu occasion hedefinde analiz yap' : '- Analyze with this occasion as target'}
                    
                    ${lang === 'tr' ? '2. VÜCUT BÖLÜMÜ ANALİZİ:' : '2. BODY PART ANALYSIS:'}
                    ${lang === 'tr' ? '- Baş: saç, makyaj, takı (küpe, kolye, yüzük, bilezik)' : '- Head: hair, makeup, jewelry (earrings, necklace, ring, bracelet)'}
                    ${lang === 'tr' ? '- Üst gövde: üst giyim (tişört, gömlek, kazak, ceket, vs.)' : '- Upper body: tops (t-shirt, shirt, sweater, jacket, etc.)'}
                    ${lang === 'tr' ? '- Alt: alt giyim (pantolon, etek, şort, vs.)' : '- Lower: bottoms (pants, skirt, shorts, etc.)'}
                    ${lang === 'tr' ? '- Ayakkabı: ayakkabı türü ve uyumu' : '- Shoes: shoe type and compatibility'}
                    ${lang === 'tr' ? '- Her bölümü occasion ile uyumluluk açısından değerlendir' : '- Evaluate each part for occasion compatibility'}
                    
                    ${lang === 'tr' ? '3. YÜZ FOTOĞRAFI ÖZEL DURUMU:' : '3. FACE-ONLY SPECIAL CASE:'}
                    ${lang === 'tr' ? '- Fotoğraf türü "face/upper" ve cinsiyet "female" ise: SADECE makyaj, saç ve takı analizi' : '- If photoType is "face/upper" and gender is "female": ONLY makeup, hair, and jewelry analysis'}
                    ${lang === 'tr' ? '- Kıyafet değişikliği önerme, sadece makyaj/saç/takı tavsiyesi ver' : '- Do NOT suggest clothing changes, only makeup/hair/jewelry advice'}
                    
                    ${lang === 'tr' ? '4. TEK KİYAFET PARÇASI ANALİZİ:' : '4. SINGLE CLOTHING ITEM ANALYSIS:'}
                    ${lang === 'tr' ? '- Eğer fotoğrafta sadece tek bir kıyafet parçası varsa (elbise, pantolon, ayakkabı, vs.):' : '- If photo contains only a single clothing item (dress, pants, shoes, etc.):'}
                    ${lang === 'tr' ? '- Bu parçanın hangi occasion\'lar için uygun olduğunu analiz et' : '- Analyze which occasions this item is suitable for'}
                    ${lang === 'tr' ? '- Nasıl kombinlenebileceğini detaylı şekilde açıkla' : '- Explain in detail how it can be styled/combined'}
                    ${lang === 'tr' ? '- Hangi renklerle, hangi aksesuarlarla, hangi ayakkabılarla uyumlu olduğunu belirt' : '- Specify which colors, accessories, and shoes it pairs well with'}
                    ${lang === 'tr' ? '- Mevsimsel uygunluğunu ve stil önerilerini ver' : '- Provide seasonal suitability and style recommendations'}
                    
                    ${lang === 'tr' ? '5. FEEDBACK KİŞİSELLEŞTİRME:' : '5. FEEDBACK PERSONALIZATION:'}
                    ${lang === 'tr' ? '- Kullanıcı tercihlerini ve geçmiş beğenileri dikkate al' : '- Consider user preferences and past feedback'}
                    ${lang === 'tr' ? '- Beğenilen stilleri güçlendir, beğenilmeyenlerden kaçın' : '- Reinforce liked styles, avoid disliked ones'}
                    ${lang === 'tr' ? '- Kişisel tarzına uygun öneriler ver' : '- Provide suggestions that match personal style'}
                    
                    ${lang === 'tr' ? '6. HEDEFLİ PARÇA TAVSİYELERİ:' : '6. TARGETED PIECE RECOMMENDATIONS:'}
                    ${lang === 'tr' ? '- Sadece occasion ile uymayan parçalar için alternatif öner' : '- Suggest alternatives ONLY for parts that don\'t fit the occasion'}
                    ${lang === 'tr' ? '- Uygun parçalar için "uygun" olduğunu belirt, değişiklik önerme' : '- For suitable parts, state they are "suitable", don\'t suggest changes'}
                    ${lang === 'tr' ? '- Nokta atışı değişikliklerle kombini güçlendir' : '- Strengthen the outfit with targeted changes'}
                    ${lang === 'tr' ? '- Komple kıyafet değişimi önerme' : '- Do NOT suggest complete outfit changes'}

                    ${lang === 'tr' ? 'SADECE şu şemaya uygun JSON üret:' : 'ONLY produce JSON that fits this schema:'}
                    {
                      "hasHuman": true|false,
                      "unrecognized": true|false,
                      "gender": "female"|"male"|"unknown",
                      "ciksScore": 0-100,
                      "positiveIntro": "(süper motive edici tek cümle)",
                      "occasion": "(tespit edilen mevcut durum/etkinlik)",
                      "headAnalysis": "(saç, makyaj, takı analizi)",
                      "upperBodyAnalysis": "(üst giyim analizi)",
                      "lowerBodyAnalysis": "(alt giyim analizi)",
                      "shoesAnalysis": "(ayakkabı analizi)",
                      "singleItemAnalysis": "(tek kıyafet parçası analizi - sadece tek parça varsa)",
                      "stylingSuggestions": "(kombinleme önerileri - sadece tek parça varsa)",
                      "colorCombinations": "(renk kombinasyonları - sadece tek parça varsa)",
                      "accessorySuggestions": "(aksesuar önerileri - sadece tek parça varsa)",
                      "seasonalSuitability": "(mevsimsel uygunluk - sadece tek parça varsa)",
                      "renkUyumlari": "...",
                      "parcaUyumlari": "...",
                      "kumasDoku": "...",
                      "siluet": "...",
                      "tarzKonsept": "...",
                      "mevsimOrtam": "...",
                      "clothing": ["..."],
                      "keywords": ["..."],
                      "photoType": "fullbody"|"face/upper"|"single_item"
                    }

                    ${lang === 'tr' ? 'Kurallar:' : 'Rules:'}
                    - ${lang === 'tr' ? 'SADECE JSON ver, başka metin verme' : 'Return ONLY JSON, no extra text'}
                    - ${lang === 'tr' ? 'Mantıksız öneriler verme. Tam kıyafet değişimi isteme.' : 'Avoid illogical tips or full outfit changes.'}
                    - ${lang === 'tr' ? 'Çelişki oluşturma; alternatifleri aynı satırda ver.' : 'No contradictions; give alternatives on the same line.'}
                    - ${lang === 'tr' ? 'Öneriler fotoğraf türü ve cinsiyete duyarlı olsun.' : 'Make tips sensitive to photo type and gender.'}
                    - ${lang === 'tr' ? '2–4 arası net, tatmin edici öneri ver.' : 'Provide 2–4 clear, satisfying tips.'}
                    - ${lang === 'tr' ? 'TÜM CEVAPLARI TÜRKÇE VER.' : 'RETURN ALL TEXTS IN ENGLISH.'}

                    ${lang === 'tr' ? 'DİL: TÜRKÇE' : 'LANGUAGE: ENGLISH'}
                    `
                },
                {
                    role: 'user',
                    content: [
                        { 
                            type: 'text', 
                            text: `${lang === 'tr' ? 'Bu fotoğrafı kişisel stil danışmanı gözüyle analiz et. ÖNCE fotoğrafta insan olup olmadığını kontrol et.' : 'Analyze this photo as a personal fashion stylist. FIRST, check if there is a human in the photo.'}

                            ${lang === 'tr' ? 'Kullanıcı tercihlerine göre kişiselleştir:' : 'Personalize based on user preferences:'} ${JSON.stringify(preferences)}.
                            ${lang === 'tr' ? 'Beğeni sinyalleri' : 'Feedback signals'}: likeCount=${preferences.likeCount||0}, dislikeCount=${preferences.dislikeCount||0}. 
                            ${lang === 'tr' ? 'Eğer dislikeCount > likeCount ise: önerilerini daha temkinli ve alternatifli ver; değilse önceki yaklaşımı güçlendir.' : 'If dislikeCount > likeCount: be more cautious and offer alternatives; else, reinforce the previous approach.'}
                            ${lang === 'tr' ? 'Beğenilen etiketler (önceliklendir):' : 'Liked tags (prioritize):'} ${(Array.isArray(preferences?.likedTags)?preferences.likedTags:[]).join(', ')}.
                            ${lang === 'tr' ? 'Beğenilmeyen etiketler (kaçın):' : 'Disliked tags (avoid):'} ${(Array.isArray(preferences?.dislikedTags)?preferences.dislikedTags:[]).join(', ')}.
                            ${lang === 'tr' ? 'Bu tercihlere göre önerileri ince ayarla; ama mevcut kombini güçlendir.' : 'Adjust suggestions accordingly, but keep a complementary approach.'}

                            ${lang === 'tr' ? 'EĞER FOTOĞRAFTA İNSAN YOKSA:' : 'IF THERE IS NO HUMAN IN THE PHOTO:'}
                            {
                                "hasHuman": false,
                                "unrecognized": true | false,
                                "error": ${lang === 'tr' ? '"Bu fotoğrafta insan görünmüyor. Lütfen kendinizin veya bir kişinin fotoğrafını yükleyin."' : '"No person detected in this photo. Please upload a clear photo of yourself or a person."'}
                            }
                            
                            ${lang === 'tr' ? 'EĞER FOTOĞRAFTA İNSAN VARSA:' : 'IF THERE IS A HUMAN IN THE PHOTO:'}
                            {
                                "hasHuman": true,
                                "clothing": ${lang === 'tr' ? '["görünen kıyafet parçaları"]' : '["visible clothing pieces"]'},
                                "keywords": ${lang === 'tr' ? '["stil anahtar kelimeleri"]' : '["style keywords"]'},
                                "photoType": "fullbody"
                            }
                            
                            ${lang === 'tr' ? 'ÖNEMLİ:' : 'IMPORTANT:'} 
                            - ${lang === 'tr' ? 'SADECE JSON formatında yanıt ver, başka hiçbir metin ekleme' : 'Respond ONLY with JSON, nothing else'}
                            - ${lang === 'tr' ? 'Tamamlayıcı, küçük ve uygulanabilir tavsiyeler ver; baştan aşağı değiştirme deme' : 'Provide complementary, small, actionable tweaks; avoid full outfit changes'}
                            - ${lang === 'tr' ? 'TÜM CEVAPLARI TÜRKÇE VER' : 'RETURN ALL TEXTS IN ENGLISH'}` 
                        },
                        { 
                            type: 'image_url',
                            image_url: { url: `data:image/jpeg;base64,${base64}` }
                        }
                    ]
                }
            ],
            temperature: 0.3
        });

        let clothing = [];
        let style = '';
        let keywords = [];
        let suggestions = [];
        let photoType = 'fullbody';
        let colorCoordination = '';
        let accessorySuggestions = '';
        // Structured sections per new spec
        let positiveIntro = '';
        let occasion = '';
        let headAnalysis = '';
        let upperBodyAnalysis = '';
        let lowerBodyAnalysis = '';
        let shoesAnalysis = '';
        let singleItemAnalysis = '';
        let stylingSuggestions = '';
        let colorCombinations = '';
        let seasonalSuitability = '';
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
            
            let parsed = JSON.parse(jsonStr);

            // Post-process: if English requested but content seems Turkish, translate values to EN while preserving schema
            if (lang === 'en') {
                try {
                    const translateResp = await openai.chat.completions.create({
                        model: OPENAI_MODEL,
                        response_format: { type: 'json_object' },
                        messages: [
                            {
                                role: 'system',
                                content: 'You are a precise translator. Translate all string values in the provided JSON from Turkish to English. Preserve keys and structure exactly. Do not add or remove fields. Keep numbers/booleans as-is. Return ONLY JSON.'
                            },
                            {
                                role: 'user',
                                content: JSON.stringify(parsed)
                            }
                        ],
                        temperature: 0.1,
                    });
                    const trRaw = translateResp.choices?.[0]?.message?.content || '';
                    const trStart = trRaw.indexOf('{');
                    const trEnd = trRaw.lastIndexOf('}');
                    if (trStart !== -1 && trEnd !== -1) {
                        const trJson = trRaw.slice(trStart, trEnd + 1);
                        parsed = JSON.parse(trJson);
                        console.log('[analyze] post-translation applied');
                    }
                } catch (e) {
                    console.warn('[analyze] translation step failed:', e?.message);
                }
            }
            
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
            occasion = parsed.occasion || '';
            headAnalysis = parsed.headAnalysis || '';
            upperBodyAnalysis = parsed.upperBodyAnalysis || '';
            lowerBodyAnalysis = parsed.lowerBodyAnalysis || '';
            shoesAnalysis = parsed.shoesAnalysis || '';
            singleItemAnalysis = parsed.singleItemAnalysis || '';
            stylingSuggestions = parsed.stylingSuggestions || '';
            colorCombinations = parsed.colorCombinations || '';
            accessorySuggestions = parsed.accessorySuggestions || '';
            seasonalSuitability = parsed.seasonalSuitability || '';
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

            // Resolve footwear conflicts (e.g., sneakers vs boots) using occasion context
            try {
                const textOccasion = (mevsimOrtam || '').toLowerCase();
                const isFormal = /(ofis|toplantı|davet|nikah|ceremony|formal|office|meeting|wedding|ceremony)/.test(textOccasion);
                const isSporty = /(spor|gym|fitness|koşu|running|workout)/.test(textOccasion);
                const isCasual = /(günlük|sokak|casual|street|alışveriş|shopping|arkadaş|friends)/.test(textOccasion);
                const isCold = /(kış|yağmur|soğuk|winter|rain|cold)/.test(textOccasion);

                const isSneaker = (t) => t.includes('spor ayakkabı') || t.includes('sneaker') || t.includes('sneakers');
                const isBoot = (t) => t.includes('bot') || t.includes('çizme') || t.includes('boot') || t.includes('boots');

                const hasSneaker = lower.some(isSneaker);
                const hasBoot = lower.some(isBoot);

                if (hasSneaker && hasBoot) {
                    let prefer = 'sneaker';
                    if (isFormal) prefer = 'boot'; // prefer leather/boot-like over sneaker for formal
                    if (isSporty || isCasual) prefer = 'sneaker';
                    if (isCold) prefer = 'boot';

                    suggestions = suggestions.filter((s, i) => {
                        const t = lower[i];
                        if (prefer === 'sneaker' && isBoot(t)) return false;
                        if (prefer === 'boot' && isSneaker(t)) return false;
                        return true;
                    });
                }
            } catch (_) {}
            // keep suggestions minimal; explicit sections are returned separately
            suggestions = suggestions.filter(s => {
                if (typeof s !== 'string') return false;
                const t = s.toLowerCase();
                // Filter illogical layering/placement suggestions
                const invalidCombos = [
                    // TR: same-on-same and inverted layering
                    'tişörtün altına tişört',
                    'tshirtin altına tişört',
                    'tişört altına tişört',
                    't-shirt altına t-shirt',
                    'tişörtün altına gömlek',
                    'tshirtin altına gömlek',
                    't-shirt altına gömlek',
                    'tişört altına gömlek',
                    'pantolonun altına tişört',
                    'pantolon altına tişört',
                    'pantolonun altına gömlek',
                    'pantolon altına gömlek',
                    'kotun altına tişört',
                    'jeanin altına tişört',
                    // EN: common illogical forms
                    'shirt under t-shirt',
                    'shirt under tee',
                    't-shirt under t-shirt',
                    'tee under tee',
                    'sweater under t-shirt',
                    'jacket under shirt',
                    'coat under shirt',
                    'blazer under shirt',
                    'pants under shirt',
                    'pants under t-shirt',
                    'jeans under shirt',
                    'skirt under shirt',
                    'shorts under shirt',
                ];

                if (invalidCombos.some(x => t.includes(x))) return false;

                // Generic English rule: bottomwear should not be placed under tops
                if (t.includes(' under ')) {
                    const bottomsEn = ['pants', 'jeans', 'skirt', 'shorts'];
                    if (bottomsEn.some(b => t.includes(b + ' under '))) return false;
                }

                return true;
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
            const accLabel = lang === 'tr' ? '💎 Aksesuar Önerisi' : '💎 Accessory Suggestion';
            finalSuggestions.push(`${accLabel}: ${accessorySuggestions}`);
        }
        
        if (colorCoordination) {
            const colorLabel = lang === 'tr' ? '🎨 Renk Koordinasyonu' : '🎨 Color Coordination';
            finalSuggestions.push(`${colorLabel}: ${colorCoordination}`);
        }
        
        // Don't add occasion to suggestions as it's shown separately

        return res.json({
            clothing,
            style,
            styleScore,
            suggestions: finalSuggestions,
            photoType,
            occasion: occasion || mevsimOrtam,
            sections: {
                occasion: occasion,
                headAnalysis: headAnalysis,
                upperBodyAnalysis: upperBodyAnalysis,
                lowerBodyAnalysis: lowerBodyAnalysis,
                shoesAnalysis: shoesAnalysis,
                singleItemAnalysis: singleItemAnalysis,
                stylingSuggestions: stylingSuggestions,
                colorCombinations: colorCombinations,
                accessorySuggestions: accessorySuggestions,
                seasonalSuitability: seasonalSuitability,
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


