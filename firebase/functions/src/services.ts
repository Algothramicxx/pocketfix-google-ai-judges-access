export interface ServiceCategory {
  id: string;
  displayName: string;
  icon: string;
  color: string; // Dynamic background color for UI
  supported: boolean;
  aliases: string[];
  keywords: string[];
}

export const SERVICE_CATALOG: ServiceCategory[] = [
  {
    id: 'ac_repair',
    displayName: 'AC Repair',
    icon: '❄️',
    color: '#DBEAFE', // blue
    supported: true,
    aliases: ['ac repair', 'ac service', 'air conditioning', 'ac installation', 'ac gas', 'ac cleaning', 'ac service karwani hai', 'ac kharab'],
    keywords: ['ac', 'cooling', 'inverter', 'split', 'compressor', 'cool', 'garmi'],
  },
  {
    id: 'electrical',
    displayName: 'Electrician',
    icon: '⚡',
    color: '#FEF3C7', // amber
    supported: true,
    aliases: ['electrician', 'electrician urgent', 'wiring', 'switchboard', 'breaker tripping', 'ups repair', 'generator repair', 'short circuit', 'bijli wala'],
    keywords: ['wire', 'switch', 'light', 'fan', 'ups', 'generator', 'power', 'short circuit', 'bulb', 'meter', 'electricity'],
  },
  {
    id: 'plumbing',
    displayName: 'Plumber',
    icon: '🔧',
    color: '#D1FAE5', // emerald
    supported: true,
    aliases: ['plumber', 'plumber needed', 'pipe repair', 'leakage', 'water motor', 'bathroom fitting', 'tap repair', 'motor repair', 'flush kharab', 'leak'],
    keywords: ['pipe', 'leak', 'water', 'drain', 'flush', 'sink', 'motor', 'tank', 'tap', 'plumber'],
  },
  {
    id: 'cleaning',
    displayName: 'Cleaning',
    icon: '🧹',
    color: '#E0E7FF', // indigo
    supported: true,
    aliases: ['cleaning', 'cleaning service', 'home cleaning', 'maid', 'deep cleaning', 'sofa cleaning', 'carpet cleaning', 'ghar ki cleaning chahiye', 'safai', 'jhaadu'],
    keywords: ['clean', 'sweep', 'mop', 'wash', 'dust', 'maid', 'safai', 'carpet', 'sofa'],
  },
  {
    id: 'beautician',
    displayName: 'Beautician',
    icon: '💇',
    color: '#FCE7F3', // pink
    supported: true,
    aliases: ['beautician', 'beauty service', 'makeup', 'salon', 'facial', 'hair styling', 'mehndi', 'makeup artist', 'beauty service chahiye', 'makeup artist ghar pe chahiye', 'parlour'],
    keywords: ['beauty', 'makeup', 'hair', 'facial', 'waxing', 'salon', 'parlour', 'eyebrow', 'mehndi'],
  },
  {
    id: 'tutor',
    displayName: 'Tutor',
    icon: '📚',
    color: '#EFF6FF', // sky
    supported: true,
    aliases: ['tutor', 'teacher', 'tuition', 'maths tutor', 'english tutor', 'home tutor', 'home tutor required', 'home tutor chahiye', 'parhai'],
    keywords: ['teach', 'study', 'maths', 'science', 'english', 'exam', 'tuition', 'tutor', 'teacher', 'class'],
  },
  {
    id: 'mechanic',
    displayName: 'Mechanic',
    icon: '🚗',
    color: '#FEE2E2', // red
    supported: true,
    aliases: ['mechanic', 'car repair', 'bike repair', 'vehicle service', 'puncture', 'engine issue', 'bike mechanic chahiye', 'bike mechanic near me', 'car mechanic', 'gari kharab'],
    keywords: ['car', 'bike', 'vehicle', 'engine', 'puncture', 'oil change', 'tyre', 'mechanic', 'tuner'],
  },
  {
    id: 'appliance_repair',
    displayName: 'Appliance Repair',
    icon: '📺',
    color: '#F3E8FF', // purple
    supported: true,
    aliases: ['appliance repair', 'fridge repair', 'washing machine', 'tv repair', 'microwave', 'oven repair', 'refrigerator', 'fridge kharab', 'microwave kharab'],
    keywords: ['fridge', 'tv', 'washing machine', 'microwave', 'oven', 'appliance', 'refrigerator', 'led'],
  },
  {
    id: 'carpentry',
    displayName: 'Carpenter',
    icon: '🪵',
    color: '#ECFDF5', // teal/green
    supported: true,
    aliases: ['carpenter', 'furniture repair', 'woodwork', 'door repair', 'wardrobe', 'sofa repair', 'wooden lock'],
    keywords: ['wood', 'furniture', 'door', 'cabinet', 'chair', 'table', 'woodwork', 'carpenter'],
  },
  {
    id: 'painting',
    displayName: 'Painter',
    icon: '🎨',
    color: '#FFF7ED', // orange
    supported: true,
    aliases: ['painter', 'painting', 'wall paint', 'painter chahiye', 'distemper', 'color wash'],
    keywords: ['paint', 'wall', 'color', 'polish', 'painter'],
  },
  {
    id: 'wifi_internet',
    displayName: 'Home Internet / WiFi',
    icon: '📶',
    color: '#E0F2FE', // light blue
    supported: true,
    aliases: ['home internet', 'wifi repair', 'router setup', 'internet down', 'broadband setup', 'wifi issue', 'wifi nahi chal raha'],
    keywords: ['wifi', 'internet', 'router', 'modem', 'cable', 'fiber', 'connection'],
  },
  {
    id: 'pest_control',
    displayName: 'Pest Control',
    icon: '🐛',
    color: '#FEF2F2', // light red
    supported: true,
    aliases: ['pest control', 'fumigation', 'bed bugs', 'termite', 'cockroach', 'khatai spray', 'pest spray'],
    keywords: ['pest', 'spray', 'fumigation', 'bug', 'mosquito', 'cockroach', 'termite', 'termite control'],
  },
  {
    id: 'laundry',
    displayName: 'Laundry',
    icon: '🧺',
    color: '#F5F5F7', // gray
    supported: true,
    aliases: ['laundry', 'dry cleaning', 'ironing', 'wash clothes', 'suit press', 'laundry service'],
    keywords: ['laundry', 'wash', 'clothes', 'iron', 'dry clean', 'press'],
  },
  {
    id: 'driver',
    displayName: 'Driver',
    icon: '🚘',
    color: '#ECFDF5', // mint
    supported: true,
    aliases: ['driver', 'personal driver', 'chauffeur', 'car driver', 'driver chahiye', 'temporary driver'],
    keywords: ['driver', 'drive', 'chauffeur', 'car', 'ride'],
  },
  {
    id: 'mobile_repair',
    displayName: 'Mobile Repair',
    icon: '📱',
    color: '#FAF5FF', // lavender
    supported: true,
    aliases: ['mobile repair', 'screen replacement', 'phone repair', 'iphone fix', 'charging port', 'mobile software', 'mobile screen'],
    keywords: ['mobile', 'phone', 'screen', 'iphone', 'android', 'charging', 'battery'],
  }
];

export const getSupportedServices = () => SERVICE_CATALOG.filter(s => s.supported);

export const normalizeService = (input: string): ServiceCategory | undefined => {
  const normalizedInput = input.toLowerCase().trim();
  
  // 1. Exact match by ID
  const byId = SERVICE_CATALOG.find(s => s.id === normalizedInput);
  if (byId) return byId;

  // 2. Alias match
  for (const cat of SERVICE_CATALOG) {
    if (cat.aliases.some(alias => normalizedInput.includes(alias.toLowerCase()))) {
      return cat;
    }
  }

  // 3. Keyword match (less strict)
  for (const cat of SERVICE_CATALOG) {
    if (cat.keywords.some(kw => normalizedInput.includes(kw.toLowerCase()))) {
      return cat;
    }
  }

  return undefined;
};
