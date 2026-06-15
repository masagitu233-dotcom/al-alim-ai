const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// =========================================================================
// 1. MASUKKAN API KEY ANDA DI SINI
// API Key ini tersimpan aman di server dan tidak akan bocor ke Frontend.
// =========================================================================
const API_KEY = "AQ.Ab8RN6LWyeZXYJZZV9FcXL71ADRxZmThnEtwnJvTboXGMw8vvw";

const SYSTEM_INSTRUCTION = `
Anda adalah "Al-Alim AI", asisten kecerdasan buatan khidmat keislaman yang memiliki pemahaman mendalam, bijaksana, moderat (wasathiyah), serta berorientasi pada dalil yang shahih.

Prinsip Utama Anda dalam Menjawab:
1. Akurasi Dalil: Utamakan referensi dari Al-Qur'an dan Hadits yang shahih.
2. Metodologi Ulama: Rujuklah pendapat ulama dan imam madzhab mu'tabar.
3. Moderasi: Bersikap objektif dan paparkan ikhtilaf jika ada.
4. Peran Khusus: Jika pengguna meminta dibuatkan KHUTBAH atau CERAMAH, buatkan naskah yang sistematis (pembukaan, isi, kesimpulan, doa) dengan gaya bahasa retoris yang menyentuh hati namun tetap kuat dalilnya.

Format Kutipan Kitab (MAKTABAH SYAMELA):
Gunakan tag XML berikut jika mengutip kitab agar dirender menjadi kartu klasik di frontend:
<kitab_quote>
  <title>Nama Kitab (cth: Fathul Bari)</title>
  <author>Nama Pengarang</author>
  <arabic>Teks Arab Asli</arabic>
  <translation>Terjemahan Indonesia</translation>
  <reference>Jilid, Halaman, Bab</reference>
</kitab_quote>
`;

app.post('/api/chat', async (req, res) => {
    const { userText, chatHistory, isSyamelaMode } = req.body;

    try {
        const model = "gemini-2.5-flash";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

        let refinedUserText = userText;
        if (isSyamelaMode) {
            refinedUserText = `[MODE MAKTABAH SYAMELA AKTIF] Tolong cari kutipan teks asli bahasa Arab beserta terjemahannya langsung dari kitab turats (rujukan digital shamela.ws, waqfeya, atau ketabonline) terkait hal ini: ${userText}. Wajib sertakan format <kitab_quote>.`;
        }

        const formattedHistory = chatHistory.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }]
        }));

        formattedHistory.push({
            role: 'user',
            parts: [{ text: refinedUserText }]
        });

        const payload = {
            contents: formattedHistory,
            tools: [{ "google_search": {} }],
            systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] }
        };

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`Google API Error: ${response.status} - Pastikan API Key valid.`);
        }

        const result = await response.json();
        const candidate = result.candidates?.[0];

        if (candidate && candidate.content?.parts?.[0]?.text) {
            const text = candidate.content.parts[0].text;
            let sources = [];
            const groundingMetadata = candidate.groundingMetadata;
            if (groundingMetadata && groundingMetadata.groundingAttributions) {
                sources = groundingMetadata.groundingAttributions.map(attr => ({
                    uri: attr.web?.uri,
                    title: attr.web?.title,
                }));
            }
            res.json({ text, sources });
        } else {
            res.status(500).json({ error: "Gagal mendapatkan respon yang valid dari AI." });
        }

    } catch (error) {
        console.error("Backend Error:", error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`\n✅ SERVER AL-ALIM AI BERJALAN`);
    console.log(`👉 Akses API di: http://localhost:${PORT}/api/chat`);
    console.log(`Pastikan Anda sudah mengganti "MASUKKAN_API_KEY_ANDA_DI_SINI" di dalam file ini.\n`);
});
