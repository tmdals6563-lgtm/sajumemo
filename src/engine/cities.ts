import type { City } from './types';

/**
 * Birth cities used for the time-zone offset, longitude (True Solar Time correction)
 * and DST lookup. Longitudes are east-positive (degrees).
 */
export const CITIES: City[] = [
  // Korea — the library's `korea-legal` clock handles 1954–61 UTC+8:30 and the DST years.
  { id: 'seoul', ko: '서울', en: 'Seoul', countryKo: '대한민국', countryEn: 'South Korea', ja: 'ソウル', countryJa: '韓国', tz: 'Asia/Seoul', lon: 126.978, lat: 37.5665, isKorea: true },
  { id: 'busan', ko: '부산', en: 'Busan', countryKo: '대한민국', countryEn: 'South Korea', ja: 'プサン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 129.0756, lat: 35.1796, isKorea: true },
  { id: 'incheon', ko: '인천', en: 'Incheon', countryKo: '대한민국', countryEn: 'South Korea', ja: 'インチョン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 126.7052, lat: 37.4563, isKorea: true },
  { id: 'daegu', ko: '대구', en: 'Daegu', countryKo: '대한민국', countryEn: 'South Korea', ja: 'テグ', countryJa: '韓国', tz: 'Asia/Seoul', lon: 128.6014, lat: 35.8714, isKorea: true },
  { id: 'daejeon', ko: '대전', en: 'Daejeon', countryKo: '대한민국', countryEn: 'South Korea', ja: 'テジョン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 127.3845, lat: 36.3504, isKorea: true },
  { id: 'gwangju', ko: '광주', en: 'Gwangju', countryKo: '대한민국', countryEn: 'South Korea', ja: 'クァンジュ', countryJa: '韓国', tz: 'Asia/Seoul', lon: 126.8526, lat: 35.1595, isKorea: true },
  { id: 'ulsan', ko: '울산', en: 'Ulsan', countryKo: '대한민국', countryEn: 'South Korea', ja: 'ウルサン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 129.3114, lat: 35.5384, isKorea: true },
  { id: 'suwon', ko: '수원', en: 'Suwon', countryKo: '대한민국', countryEn: 'South Korea', ja: 'スウォン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 127.0286, lat: 37.2636, isKorea: true },
  { id: 'chuncheon', ko: '춘천', en: 'Chuncheon', countryKo: '대한민국', countryEn: 'South Korea', ja: 'チュンチョン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 127.7342, lat: 37.8813, isKorea: true },
  { id: 'gangneung', ko: '강릉', en: 'Gangneung', countryKo: '대한민국', countryEn: 'South Korea', ja: 'カンヌン', countryJa: '韓国', tz: 'Asia/Seoul', lon: 128.8761, lat: 37.7519, isKorea: true },
  { id: 'jeonju', ko: '전주', en: 'Jeonju', countryKo: '대한민국', countryEn: 'South Korea', ja: 'チョンジュ', countryJa: '韓国', tz: 'Asia/Seoul', lon: 127.148, lat: 35.8242, isKorea: true },
  { id: 'jeju', ko: '제주', en: 'Jeju', countryKo: '대한민국', countryEn: 'South Korea', ja: 'チェジュ', countryJa: '韓国', tz: 'Asia/Seoul', lon: 126.5312, lat: 33.4996, isKorea: true },

  // Asia
  { id: 'tokyo', ko: '도쿄', en: 'Tokyo', countryKo: '일본', countryEn: 'Japan', ja: '東京', countryJa: '日本', tz: 'Asia/Tokyo', lon: 139.6917, lat: 35.6895, isKorea: false },
  { id: 'osaka', ko: '오사카', en: 'Osaka', countryKo: '일본', countryEn: 'Japan', ja: '大阪', countryJa: '日本', tz: 'Asia/Tokyo', lon: 135.5023, lat: 34.6937, isKorea: false },
  { id: 'beijing', ko: '베이징', en: 'Beijing', countryKo: '중국', countryEn: 'China', ja: '北京', countryJa: '中国', tz: 'Asia/Shanghai', lon: 116.4074, lat: 39.9042, isKorea: false },
  { id: 'shanghai', ko: '상하이', en: 'Shanghai', countryKo: '중국', countryEn: 'China', ja: '上海', countryJa: '中国', tz: 'Asia/Shanghai', lon: 121.4737, lat: 31.2304, isKorea: false },
  { id: 'hongkong', ko: '홍콩', en: 'Hong Kong', countryKo: '홍콩', countryEn: 'Hong Kong', ja: '香港', countryJa: '香港', tz: 'Asia/Hong_Kong', lon: 114.1694, lat: 22.3193, isKorea: false },
  { id: 'taipei', ko: '타이베이', en: 'Taipei', countryKo: '대만', countryEn: 'Taiwan', ja: '台北', countryJa: '台湾', tz: 'Asia/Taipei', lon: 121.5654, lat: 25.033, isKorea: false },
  { id: 'manila', ko: '마닐라', en: 'Manila', countryKo: '필리핀', countryEn: 'Philippines', ja: 'マニラ', countryJa: 'フィリピン', tz: 'Asia/Manila', lon: 120.9842, lat: 14.5995, isKorea: false },
  { id: 'bangkok', ko: '방콕', en: 'Bangkok', countryKo: '태국', countryEn: 'Thailand', ja: 'バンコク', countryJa: 'タイ', tz: 'Asia/Bangkok', lon: 100.5018, lat: 13.7563, isKorea: false },
  { id: 'hanoi', ko: '하노이', en: 'Hanoi', countryKo: '베트남', countryEn: 'Vietnam', ja: 'ハノイ', countryJa: 'ベトナム', tz: 'Asia/Ho_Chi_Minh', lon: 105.8342, lat: 21.0278, isKorea: false },
  { id: 'hochiminh', ko: '호찌민', en: 'Ho Chi Minh City', countryKo: '베트남', countryEn: 'Vietnam', ja: 'ホーチミン', countryJa: 'ベトナム', tz: 'Asia/Ho_Chi_Minh', lon: 106.6297, lat: 10.8231, isKorea: false },
  { id: 'singapore', ko: '싱가포르', en: 'Singapore', countryKo: '싱가포르', countryEn: 'Singapore', ja: 'シンガポール', countryJa: 'シンガポール', tz: 'Asia/Singapore', lon: 103.8198, lat: 1.3521, isKorea: false },
  { id: 'kualalumpur', ko: '쿠알라룸푸르', en: 'Kuala Lumpur', countryKo: '말레이시아', countryEn: 'Malaysia', ja: 'クアラルンプール', countryJa: 'マレーシア', tz: 'Asia/Kuala_Lumpur', lon: 101.6869, lat: 3.139, isKorea: false },
  { id: 'jakarta', ko: '자카르타', en: 'Jakarta', countryKo: '인도네시아', countryEn: 'Indonesia', ja: 'ジャカルタ', countryJa: 'インドネシア', tz: 'Asia/Jakarta', lon: 106.8456, lat: -6.2088, isKorea: false },
  { id: 'newdelhi', ko: '뉴델리', en: 'New Delhi', countryKo: '인도', countryEn: 'India', ja: 'ニューデリー', countryJa: 'インド', tz: 'Asia/Kolkata', lon: 77.209, lat: 28.6139, isKorea: false },
  { id: 'dubai', ko: '두바이', en: 'Dubai', countryKo: '아랍에미리트', countryEn: 'United Arab Emirates', ja: 'ドバイ', countryJa: 'アラブ首長国連邦', tz: 'Asia/Dubai', lon: 55.2708, lat: 25.2048, isKorea: false },

  // Oceania
  { id: 'sydney', ko: '시드니', en: 'Sydney', countryKo: '호주', countryEn: 'Australia', ja: 'シドニー', countryJa: 'オーストラリア', tz: 'Australia/Sydney', lon: 151.2093, lat: -33.8688, isKorea: false },
  { id: 'melbourne', ko: '멜버른', en: 'Melbourne', countryKo: '호주', countryEn: 'Australia', ja: 'メルボルン', countryJa: 'オーストラリア', tz: 'Australia/Melbourne', lon: 144.9631, lat: -37.8136, isKorea: false },
  { id: 'auckland', ko: '오클랜드', en: 'Auckland', countryKo: '뉴질랜드', countryEn: 'New Zealand', ja: 'オークランド', countryJa: 'ニュージーランド', tz: 'Pacific/Auckland', lon: 174.7633, lat: -36.8485, isKorea: false },

  // Europe
  { id: 'london', ko: '런던', en: 'London', countryKo: '영국', countryEn: 'United Kingdom', ja: 'ロンドン', countryJa: 'イギリス', tz: 'Europe/London', lon: -0.1276, lat: 51.5072, isKorea: false },
  { id: 'paris', ko: '파리', en: 'Paris', countryKo: '프랑스', countryEn: 'France', ja: 'パリ', countryJa: 'フランス', tz: 'Europe/Paris', lon: 2.3522, lat: 48.8566, isKorea: false },
  { id: 'berlin', ko: '베를린', en: 'Berlin', countryKo: '독일', countryEn: 'Germany', ja: 'ベルリン', countryJa: 'ドイツ', tz: 'Europe/Berlin', lon: 13.405, lat: 52.52, isKorea: false },
  { id: 'madrid', ko: '마드리드', en: 'Madrid', countryKo: '스페인', countryEn: 'Spain', ja: 'マドリード', countryJa: 'スペイン', tz: 'Europe/Madrid', lon: -3.7038, lat: 40.4168, isKorea: false },
  { id: 'rome', ko: '로마', en: 'Rome', countryKo: '이탈리아', countryEn: 'Italy', ja: 'ローマ', countryJa: 'イタリア', tz: 'Europe/Rome', lon: 12.4964, lat: 41.9028, isKorea: false },
  { id: 'amsterdam', ko: '암스테르담', en: 'Amsterdam', countryKo: '네덜란드', countryEn: 'Netherlands', ja: 'アムステルダム', countryJa: 'オランダ', tz: 'Europe/Amsterdam', lon: 4.9041, lat: 52.3676, isKorea: false },
  { id: 'stockholm', ko: '스톡홀름', en: 'Stockholm', countryKo: '스웨덴', countryEn: 'Sweden', ja: 'ストックホルム', countryJa: 'スウェーデン', tz: 'Europe/Stockholm', lon: 18.0686, lat: 59.3293, isKorea: false },
  { id: 'moscow', ko: '모스크바', en: 'Moscow', countryKo: '러시아', countryEn: 'Russia', ja: 'モスクワ', countryJa: 'ロシア', tz: 'Europe/Moscow', lon: 37.6173, lat: 55.7558, isKorea: false },
  { id: 'istanbul', ko: '이스탄불', en: 'Istanbul', countryKo: '튀르키예', countryEn: 'Türkiye', ja: 'イスタンブール', countryJa: 'トルコ', tz: 'Europe/Istanbul', lon: 28.9784, lat: 41.0082, isKorea: false },

  // Africa
  { id: 'cairo', ko: '카이로', en: 'Cairo', countryKo: '이집트', countryEn: 'Egypt', ja: 'カイロ', countryJa: 'エジプト', tz: 'Africa/Cairo', lon: 31.2357, lat: 30.0444, isKorea: false },
  { id: 'lagos', ko: '라고스', en: 'Lagos', countryKo: '나이지리아', countryEn: 'Nigeria', ja: 'ラゴス', countryJa: 'ナイジェリア', tz: 'Africa/Lagos', lon: 3.3792, lat: 6.5244, isKorea: false },
  { id: 'nairobi', ko: '나이로비', en: 'Nairobi', countryKo: '케냐', countryEn: 'Kenya', ja: 'ナイロビ', countryJa: 'ケニア', tz: 'Africa/Nairobi', lon: 36.8219, lat: -1.2921, isKorea: false },
  { id: 'johannesburg', ko: '요하네스버그', en: 'Johannesburg', countryKo: '남아프리카공화국', countryEn: 'South Africa', ja: 'ヨハネスブルグ', countryJa: '南アフリカ', tz: 'Africa/Johannesburg', lon: 28.0473, lat: -26.2041, isKorea: false },

  // Americas
  { id: 'newyork', ko: '뉴욕', en: 'New York', countryKo: '미국', countryEn: 'United States', ja: 'ニューヨーク', countryJa: 'アメリカ', tz: 'America/New_York', lon: -74.006, lat: 40.7128, isKorea: false },
  { id: 'losangeles', ko: '로스앤젤레스', en: 'Los Angeles', countryKo: '미국', countryEn: 'United States', ja: 'ロサンゼルス', countryJa: 'アメリカ', tz: 'America/Los_Angeles', lon: -118.2437, lat: 34.0522, isKorea: false },
  { id: 'chicago', ko: '시카고', en: 'Chicago', countryKo: '미국', countryEn: 'United States', ja: 'シカゴ', countryJa: 'アメリカ', tz: 'America/Chicago', lon: -87.6298, lat: 41.8781, isKorea: false },
  { id: 'houston', ko: '휴스턴', en: 'Houston', countryKo: '미국', countryEn: 'United States', ja: 'ヒューストン', countryJa: 'アメリカ', tz: 'America/Chicago', lon: -95.3698, lat: 29.7604, isKorea: false },
  { id: 'honolulu', ko: '호놀룰루', en: 'Honolulu', countryKo: '미국', countryEn: 'United States', ja: 'ホノルル', countryJa: 'アメリカ', tz: 'Pacific/Honolulu', lon: -157.8583, lat: 21.3069, isKorea: false },
  { id: 'toronto', ko: '토론토', en: 'Toronto', countryKo: '캐나다', countryEn: 'Canada', ja: 'トロント', countryJa: 'カナダ', tz: 'America/Toronto', lon: -79.3832, lat: 43.6532, isKorea: false },
  { id: 'vancouver', ko: '밴쿠버', en: 'Vancouver', countryKo: '캐나다', countryEn: 'Canada', ja: 'バンクーバー', countryJa: 'カナダ', tz: 'America/Vancouver', lon: -123.1207, lat: 49.2827, isKorea: false },
  { id: 'mexicocity', ko: '멕시코시티', en: 'Mexico City', countryKo: '멕시코', countryEn: 'Mexico', ja: 'メキシコシティ', countryJa: 'メキシコ', tz: 'America/Mexico_City', lon: -99.1332, lat: 19.4326, isKorea: false },
  { id: 'saopaulo', ko: '상파울루', en: 'São Paulo', countryKo: '브라질', countryEn: 'Brazil', ja: 'サンパウロ', countryJa: 'ブラジル', tz: 'America/Sao_Paulo', lon: -46.6333, lat: -23.5505, isKorea: false },
  { id: 'buenosaires', ko: '부에노스아이레스', en: 'Buenos Aires', countryKo: '아르헨티나', countryEn: 'Argentina', ja: 'ブエノスアイレス', countryJa: 'アルゼンチン', tz: 'America/Argentina/Buenos_Aires', lon: -58.3816, lat: -34.6037, isKorea: false },
];

const CITY_INDEX = new Map(CITIES.map((c) => [c.id, c]));

export function getCity(cityId: string): City | undefined {
  return CITY_INDEX.get(cityId);
}

/** Best default city for the visitor's browser time zone (falls back to Seoul). */
export function detectDefaultCity(timeZone: string | undefined): string {
  if (timeZone) {
    const korea = CITIES.find((c) => c.isKorea && c.tz === timeZone && c.id === 'seoul');
    if (korea) return korea.id;
    const match = CITIES.find((c) => c.tz === timeZone);
    if (match) return match.id;
  }
  return 'seoul';
}
