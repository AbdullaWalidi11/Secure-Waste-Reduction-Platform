export interface ActionDefinition {
  type: string;
  points: number;
  dailyLimit: number; // Max times per day to prevent automated farming
  tier: 1 | 2 | 3 | 4;
  turkishTitle: string;
  turkishDescription: string;
  requiresVoucher: boolean;
}

export const ACTION_REGISTRY: Record<string, ActionDefinition> = {
  // --- TIER 1: Daily Habits (10 - 20 pts) ---
  REUSABLE_BAG: {
    type: 'REUSABLE_BAG',
    points: 10,
    dailyLimit: 3,
    tier: 1,
    turkishTitle: 'Bez Çanta Kullanımı',
    turkishDescription: 'Alışverişte tek kullanımlık poşet yerine bez çanta kullanıldı.',
    requiresVoucher: false,
  },
  REUSABLE_CUP: {
    type: 'REUSABLE_CUP',
    points: 15,
    dailyLimit: 3,
    tier: 1,
    turkishTitle: 'Termos / Yeniden Kullanılabilir Kupa',
    turkishDescription: 'Kahve veya çay için tek kullanımlık bardak reddedildi.',
    requiresVoucher: false,
  },
  REUSABLE_BOTTLE: {
    type: 'REUSABLE_BOTTLE',
    points: 15,
    dailyLimit: 3,
    tier: 1,
    turkishTitle: 'Matara / Su Şişesi',
    turkishDescription: 'Pet şişe yerine yeniden doldurulabilir matara kullanıldı.',
    requiresVoucher: false,
  },
  MEATLESS_MEAL: {
    type: 'MEATLESS_MEAL',
    points: 20,
    dailyLimit: 2,
    tier: 1,
    turkishTitle: 'Bitki Bazlı / Etsiz Öğün',
    turkishDescription: 'Karbon ayak izini azaltmak için etsiz öğün tercih edildi.',
    requiresVoucher: false,
  },
  SHORTER_SHOWER: {
    type: 'SHORTER_SHOWER',
    points: 20,
    dailyLimit: 1,
    tier: 1,
    turkishTitle: 'Kısa Duş (5 dk Altı)',
    turkishDescription: 'Su tasarrufu için duş süresi 5 dakikanın altında tutuldu.',
    requiresVoucher: false,
  },

  // --- TIER 2: Active Recycling & Green Choices (25 - 55 pts) ---
  RECYCLE_PLASTIC: {
    type: 'RECYCLE_PLASTIC',
    points: 30,
    dailyLimit: 4,
    tier: 2,
    turkishTitle: 'Plastik Geri Dönüşümü',
    turkishDescription: 'Plastik atıklar temizlenip ayrıştırılarak geri dönüşüme atıldı.',
    requiresVoucher: false,
  },
  RECYCLE_GLASS: {
    type: 'RECYCLE_GLASS',
    points: 35,
    dailyLimit: 3,
    tier: 2,
    turkishTitle: 'Cam Geri Dönüşümü',
    turkishDescription: 'Cam şişe veya kavanozlar cam kumbarasına atıldı.',
    requiresVoucher: false,
  },
  COMPOST: {
    type: 'COMPOST',
    points: 40,
    dailyLimit: 2,
    tier: 2,
    turkishTitle: 'Organik Kompost Yapımı',
    turkishDescription: 'Mutfak atıkları kompost kutusuna veya toprağa kazandırıldı.',
    requiresVoucher: false,
  },
  PUBLIC_TRANSIT: {
    type: 'PUBLIC_TRANSIT',
    points: 45,
    dailyLimit: 2,
    tier: 2,
    turkishTitle: 'Toplu Taşıma Kullanımı',
    turkishDescription: 'Şahsi araç yerine metro/otobüs/vapur tercih edildi.',
    requiresVoucher: false,
  },
  BIKE_OR_WALK: {
    type: 'BIKE_OR_WALK',
    points: 50,
    dailyLimit: 2,
    tier: 2,
    turkishTitle: 'Bisiklet veya Yürüyüş',
    turkishDescription: 'Ulaşım motorlu taşıtsız, sıfır emisyonla sağlandı.',
    requiresVoucher: false,
  },
  RECYCLE_ELECTRONICS: {
    type: 'RECYCLE_ELECTRONICS',
    points: 55,
    dailyLimit: 1,
    tier: 2,
    turkishTitle: 'Elektronik Atık (E-Atık) Teslimi',
    turkishDescription: 'Eski elektronikler özel e-atık toplama noktasına teslim edildi.',
    requiresVoucher: false,
  },

  // --- TIER 3: High Impact (65 - 100 pts) ---
  REPAIRED_ITEM: {
    type: 'REPAIRED_ITEM',
    points: 65,
    dailyLimit: 1,
    tier: 3,
    turkishTitle: 'Eşya Tamiri ve Yeniden Kullanım',
    turkishDescription: 'Bozulan bir eşya veya kıyafet atılmak yerine onarıldı.',
    requiresVoucher: false,
  },
  COMMUNITY_CLEANUP: {
    type: 'COMMUNITY_CLEANUP',
    points: 85,
    dailyLimit: 1,
    tier: 3,
    turkishTitle: 'Çevre / Sahil Temizliği',
    turkishDescription: 'Kamusal alanda çöp ve atık toplama etkinliğine katılındı.',
    requiresVoucher: false,
  },
  ZERO_WASTE_DAY: {
    type: 'ZERO_WASTE_DAY',
    points: 90,
    dailyLimit: 1,
    tier: 3,
    turkishTitle: 'Sıfır Atık Günü',
    turkishDescription: 'Tüm gün boyunca çöp kutusuna tek bir atık dahi gönderilmedi.',
    requiresVoucher: false,
  },
  PLANTED_TREE: {
    type: 'PLANTED_TREE',
    points: 100,
    dailyLimit: 1,
    tier: 3,
    turkishTitle: 'Fidan / Ağaç Dikimi',
    turkishDescription: 'Doğaya yeni bir fidan dikildi ve can suyu verildi.',
    requiresVoucher: false,
  },

  // --- TIER 4: Voucher-Required (150 - 250 pts) ---
  SMART_BIN_RECYCLE: {
    type: 'SMART_BIN_RECYCLE',
    points: 150,
    dailyLimit: 5,
    tier: 4,
    turkishTitle: 'Akıllı Atık Kutusu Barkod Doğrulaması',
    turkishDescription: 'Akıllı atık kutusundan tek kullanımlık doğrulama kodu okutuldu.',
    requiresVoucher: true,
  },
  HAZMAT_DISPOSAL: {
    type: 'HAZMAT_DISPOSAL',
    points: 200,
    dailyLimit: 2,
    tier: 4,
    turkishTitle: 'Tehlikeli / Kimyasal Atık Teslimi',
    turkishDescription: 'Pil, akü veya kimyasal atıklar yetkili merkeze kodla teslim edildi.',
    requiresVoucher: true,
  },
  TREE_PLANTING_EVENT: {
    type: 'TREE_PLANTING_EVENT',
    points: 250,
    dailyLimit: 1,
    tier: 4,
    turkishTitle: 'Resmi Ağaç Dikme Etkinliği',
    turkishDescription: 'Organize ağaçlandırma etkinliğine katılıp doğrulama kodu alındı.',
    requiresVoucher: true,
  },
};