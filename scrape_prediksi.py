import urllib.request
import json
import re
from datetime import datetime

url = "https://shortq.xyz/prediksibola"

def parse_section(html_content):
    # Pisahkan berdasarkan tag <br>
    lines = re.split(r'<br\s*/?>', html_content)
    results = []
    current_league = "Unknown League"
    
    for line in lines:
        # Hapus sisa tag HTML
        line = re.sub(r'<[^>]+>', '', line).strip()
        if not line:
            continue
            
        # Asumsikan baris dengan nama liga tidak ada kata "WIB" dan "vs"
        if " WIB " not in line and " vs " not in line:
            current_league = line
        else:
            time_split = line.split(" WIB ")
            if len(time_split) >= 2:
                time_wib = time_split[0].strip() + " WIB"
                match_data = time_split[1].strip()
                
                teams_split = match_data.split(" vs ")
                if len(teams_split) >= 2:
                    home_team = teams_split[0].strip()
                    away_and_score = teams_split[1].strip()
                    
                    # Ekstrak bagian sko / handicap yang ada di akhir string
                    parts = away_and_score.split()
                    score_parts = []
                    while parts:
                        last = parts[-1]
                        if re.match(r'^[\d/:.]+$', last):
                            score_parts.insert(0, parts.pop())
                        else:
                            break
                            
                    away_team = " ".join(parts)
                    score = " ".join(score_parts)
                    
                    results.append({
                        "liga": current_league,
                        "waktu": time_wib,
                        "pertandingan": f"{home_team} vs {away_team}",
                        "nilai": score
                    })
                else:
                    results.append({"liga": current_league, "detail": line})
            else:
                results.append({"liga": current_league, "detail": line})
                
    return results

def main():
    try:
        print(f"Mengambil data dari {url}...")
        
        # Lakukan request ke website
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        html = urllib.request.urlopen(req).read().decode('utf-8')
        
        # Cocokkan section Jadwal Bola dan Prediksi Bola (diambil dari content panelnya)
        jadwal_match = re.search(r'JADWAL BOLA \d+.*?<div class="card-body"[^>]*>(.*?)</div>', html, re.IGNORECASE | re.DOTALL)
        prediksi_match = re.search(r'PREDIKSI BOLA \d+.*?<div class="card-body"[^>]*>(.*?)</div>', html, re.IGNORECASE | re.DOTALL)
        
        if jadwal_match and prediksi_match:
            jadwal = parse_section(jadwal_match.group(1))
            prediksi = parse_section(prediksi_match.group(1))
            
            output_data = {
                "tanggal_scrape": datetime.now().isoformat(),
                "sumber": url,
                "jadwal": jadwal,
                "prediksi": prediksi
            }
            
            # Simpan outputnya
            with open('hasil_prediksi.json', 'w', encoding='utf-8') as f:
                json.dump(output_data, f, indent=2)
                
            print("Berhasil! Data telah disimpan ke hasil_prediksi.json")
            
            print("\n[Preview 3 Data Jadwal Pertandingan]")
            for j in jadwal[:3]: 
                print(j)
            
            print("\n[Preview 3 Data Prediksi Pertandingan]")
            for p in prediksi[:3]: 
                print(p)
            
        else:
            print("Tidak dapat menemukan data jadwal / prediksi pada halaman.")
    except Exception as e:
        print(f"Terjadi kesalahan: {e}")

if __name__ == "__main__":
    main()
