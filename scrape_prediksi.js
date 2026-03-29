const fs = require('fs');

const url = 'https://shortq.xyz/prediksibola';

async function fetchAndParse() {
    try {
        console.log(`Mengambil data dari ${url}...`);
        
        // Menggunakan fetch bawaan Node.js (Node 18+)
        const response = await fetch(url);
        const html = await response.text();

        // Cari bagian jadwal dan prediksi dari teks HTML
        const jadwalRegex = /JADWAL BOLA \d+[\s\S]*?<div class="card-body"[^>]*>([\s\S]*?)<\/div>/i;
        const prediksiRegex = /PREDIKSI BOLA \d+[\s\S]*?<div class="card-body"[^>]*>([\s\S]*?)<\/div>/i;

        const jadwalMatch = html.match(jadwalRegex);
        const prediksiMatch = html.match(prediksiRegex);

        if (!jadwalMatch || !prediksiMatch) {
            console.error("Gagal menemukan elemen data di halaman tersebut.");
            return;
        }

        // Fungsi untuk mengolah HTML menjadi JSON
        const parseData = (rawHtml) => {
            // Pisahkan berdasarkan <br /> dan hilangkan tag HTML lainnya
            const lines = rawHtml.split(/<br\s*\/?>/i)
                .map(line => line.replace(/<[^>]*>?/gm, '').trim())
                .filter(line => line.length > 0);

            const results = [];
            let currentLeague = "Unknown League";

            for (const line of lines) {
                // Jika baris tidak mengandung 'WIB' dan 'vs', asumsikan itu adalah header Liga
                if (!line.includes('WIB') && !line.includes(' vs ')) {
                    currentLeague = line;
                } else {
                    // Ekstrak struktur per baris (Waktu, Tim, Skor/Handicap)
                    const timeSplit = line.split(' WIB ');
                    if (timeSplit.length >= 2) {
                        const time = timeSplit[0].trim() + ' WIB';
                        const matchData = timeSplit[1].trim();
                        
                        const teamsSplit = matchData.split(' vs ');
                        if (teamsSplit.length >= 2) {
                            const homeTeam = teamsSplit[0].trim();
                            const awayAndScore = teamsSplit[1].trim();
                            
                            // Pisahkan nama tim tamu dengan skornya
                            // Bekerja mundur dengan mendeteksi karakter angka, :, atau /
                            const parts = awayAndScore.split(' ');
                            let scoreParts = [];
                            while (parts.length > 0) {
                                const last = parts[parts.length - 1];
                                if (/^[\d/:.]+$/.test(last)) {
                                    scoreParts.unshift(parts.pop());
                                } else {
                                    break;
                                }
                            }
                            
                            const awayTeam = parts.join(' ');
                            const score = scoreParts.join(' ');
                            
                            results.push({
                                liga: currentLeague,
                                waktu: time,
                                pertandingan: `${homeTeam} vs ${awayTeam}`,
                                nilai: score
                            });
                        } else {
                             results.push({ liga: currentLeague, detail: line });
                        }
                    } else {
                        results.push({ liga: currentLeague, detail: line });
                    }
                }
            }
            return results;
        };

        const jadwal = parseData(jadwalMatch[1]);
        const prediksi = parseData(prediksiMatch[1]);

        const outputData = {
            tanggal_scrape: new Date().toISOString(),
            sumber: url,
            jadwal: jadwal,
            prediksi: prediksi
        };

        // Simpan ke file JSON
        fs.writeFileSync('hasil_prediksi.json', JSON.stringify(outputData, null, 2));
        console.log("Berhasil! Data telah disimpan ke hasil_prediksi.json");
        
        // Tampilkan beberapa data pertama
        console.log("\n[Preview 3 Data Jadwal Pertandingan]");
        console.log(jadwal.slice(0, 3));
        console.log("\n[Preview 3 Data Prediksi Pertandingan]");
        console.log(prediksi.slice(0, 3));

    } catch (error) {
        console.error("Kesalahan saat melakukan scraping:", error.message);
    }
}

fetchAndParse();
