import { LocationCoordinates } from './vedic-astronomy';
import { EKADASHI_DATABASE } from './dharmashastra-engine';
import {
  formatDateTimeRelativeInTimezone,
  formatInTimezone,
  formatShortDateInTimezone,
  formatTime12hInTimezone,
  formatWeekdayInTimezone,
  formatWindowInTimezone,
  getTodayInTimezone,
} from './date-utils';
import {
  DailyAstronomyRecord,
  TITHI_INDEX,
  findTithiBoundaries,
  getDailyAstronomyTimeline,
  getTithiIndexAtTimestamp,
  getTithiOverlapWithWindow,
  isEkadashi,
} from './tithi-transitions';

export interface VratDefinition {
  slug: string;
  name: string;
  hindiName: string;
  description: string;
  deity: string;
  category: string;
  icon: string;
  canonicalScripture: string;
  dharmaShastraRule: {
    english: string;
    hindi: string;
    shastraReference: string;
  };
  fastingRules: string[];
  paranaRules: string[];
  faqs: { question: string; answer: string }[];
}

export interface VratDateEntry {
  name: string;
  hindiName?: string;
  isoDate: string;
  dayNumber: number;
  monthNumber: number;
  yearNumber: number;
  date: Date;
  dateFormatted: string;
  weekday: string;
  weekdayShort: string;
  tithiName: string;
  paksha: string;
  tithiBegins: string;
  tithiEnds: string;
  tithiBeginsIso: string;
  tithiEndsIso: string;
  paranaTime: string;
  paranaDescription: string;
  pujaWindow?: string;
  paranaStartIso?: string;
  paranaEndIso?: string;
  moonriseTime?: string;
  moonriseIso?: string;
  significance: string;
}

export interface VratScheduleOptions {
  startYear?: number;
  monthsCount?: number;
  sampradaya?: 'smarta' | 'vaishnava';
}

export const VRAT_DEFINITIONS: Record<string, VratDefinition> = {
  'ekadashi-vrat': {
    slug: 'ekadashi-vrat',
    name: 'Ekadashi Vrat',
    hindiName: 'एकादशी व्रत',
    description: 'Supreme Vaishnava fasting day occurring twice every month on the 11th lunar day (Shukla and Krishna Paksha).',
    deity: 'Lord Shri Hari Vishnu',
    category: 'Supreme Vrat',
    icon: '✨',
    canonicalScripture: 'Nirnayasindhu, Dharmasindhu, Padma Purana & Hari Bhakti Vilasa',
    dharmaShastraRule: {
      english: 'Per Nirnayasindhu, Ekadashi contaminated with even a single Truti (micro-second) of Dashami during Arunodaya (pre-dawn 96 minutes) must be abandoned (Viddha Ekadashi). Fasting is strictly performed on Shuddha Ekadashi, and Parana must be broken within Dwadashi after Hari Vasara ends.',
      hindi: 'निर्णयसिन्धु एवं धर्मसिन्धु के अनुसार सूर्योदय से पूर्व अरुणोदय काल में दशमी वेध होने पर एकादशी त्याज्य (विद्धा) मानी जाती है। शुद्ध एकादशी को ही उपवास करें और द्वादशी समाप्ति से पूर्व व हरिवासर उपरांत पारण करें।',
      shastraReference: 'Nirnayasindhu • Ekadashi Nirnaya Prakarana'
    },
    fastingRules: [
      'Strict waterless (Nirjala) or water/fruit fast (Phalahar). Grains, rice, wheat, and lentils are completely prohibited.',
      'Chant Vishnu Sahasranama and engage in continuous smarana of Lord Narayana.',
      'Maintain celibacy (Brahmacharya) and mental purity on Dashami, Ekadashi, and Dwadashi.'
    ],
    paranaRules: [
      'Parana (breaking the fast) must be performed next morning on Dwadashi after sunrise.',
      'Fasting must NOT be broken during Hari Vasara (the first quarter / 6 hours of Dwadashi tithi).',
      'Parana must be concluded before Dwadashi Tithi ends.'
    ],
    faqs: [
      {
        question: 'When should Ekadashi fasting be broken (Parana)?',
        answer: 'Ekadashi fasting must strictly be broken on the next morning (Dwadashi) after local sunrise, avoiding the Hari Vasara window and before Dwadashi tithi expires.'
      },
      {
        question: 'What is Dashami Viddha Ekadashi?',
        answer: 'If Dashami tithi touches the Arunodaya period (96 minutes before sunrise on Ekadashi day), it is classified as Viddha and not suitable for fasting per Nirnayasindhu; fasting is then observed on the next day.'
      },
      {
        question: 'Why is eating rice prohibited on Ekadashi?',
        answer: 'According to Maharshi Vyasa and Padma Purana, sacred spiritual merits of grains subside on Ekadashi, and eating grains on this day attracts negative karmic residue.'
      }
    ]
  },

  'pradosh-vrat': {
    slug: 'pradosh-vrat',
    name: 'Pradosh Vrat',
    hindiName: 'प्रदोष व्रत',
    description: 'Bimonthly twilight fast dedicated to Lord Shiva and Goddess Parvati, observed on Trayodashi tithi during the auspicious Pradosha Kaal.',
    deity: 'Bhagwan Mahadeva Shiva',
    category: 'Shiva Vrat',
    icon: '🔱',
    canonicalScripture: 'Skanda Purana & Dharmasindhu',
    dharmaShastraRule: {
      english: 'Dharmasindhu mandates that Trayodashi prevailing during Pradosha Kaal (the 2 hours and 24 minutes following local sunset) is the definitive day for Pradosh Vrat worship, regardless of Udaya Tithi.',
      hindi: 'धर्मसिन्धु के अनुसार सूर्यास्त के अनन्तर 3 मुहूर्त (लगभग 2 घण्टे 24 मिनट) का काल प्रदोष काल कहलाता है। जिस दिन यह काल त्रयोदशी तिथि से व्याप्त हो, उसी दिन प्रदोष व्रत मान्य होता है।',
      shastraReference: 'Dharmasindhu • Trayodashi Nirnaya'
    },
    fastingRules: [
      'Fast from morning until sunset, consuming only milk, fruits, or pure water.',
      'Bathe before sunset and perform Shiva Lingam Abhishekam with Bilva Patra during Pradosha Kaal.',
      'Chant Maha Mrityunjaya Mantra and recite Shri Shiva Pradosha Stotram.'
    ],
    paranaRules: [
      'Parana is ideally done after sunset Shiva Aarti, or the next morning after sunrise.'
    ],
    faqs: [
      {
        question: 'What is Pradosha Kaal?',
        answer: 'Pradosha Kaal is the sacred 72 to 144 minute twilight window immediately following local sunset, considered the time when Lord Shiva performs the cosmic Ananda Tandava.'
      },
      {
        question: 'What are the benefits of Somwar and Shani Pradosh?',
        answer: 'Somwar Pradosh grants mental serenity and wish fulfillment, while Shani Pradosh dispels Saturn (Shani Sade Sati/Dhaiya) afflictions.'
      }
    ]
  },

  'purnima-vrat': {
    slug: 'purnima-vrat',
    name: 'Purnima Vrat',
    hindiName: 'पूर्णिमा व्रत',
    description: 'Sacred full moon fast dedicated to Lord Satyanarayan, Goddess Lakshmi, and Chandra Deva, dispelling sorrow and bringing eternal prosperity.',
    deity: 'Lord Satyanarayan & Chandra Deva',
    category: 'Chandra & Vishnu Vrat',
    icon: '🌕',
    canonicalScripture: 'Bhavishya Purana & Nirnayasindhu',
    dharmaShastraRule: {
      english: 'Per Nirnayasindhu, if Purnima spans two days, the day where Purnima prevails during Moonrise (Chandrodaya) is chosen for fasting and Chandra Arghya.',
      hindi: 'निर्णयसिन्धु: चन्द्रोदयव्यापिनी पूर्णिमा ही व्रत व अर्घ्य हेतु ग्राह्य है। यदि पूर्णिमा दो दिन हो तो प्रदोष/चन्द्रोदय व्यापिनी तिथि का ही वरण करें।',
      shastraReference: 'Nirnayasindhu • Purnima Nirnaya'
    },
    fastingRules: [
      'Keep full day fast and worship Lord Satyanarayan in the evening.',
      'Offer Arghya (milk, water, flowers, and Akshat) to the rising Full Moon.'
    ],
    paranaRules: [
      'Fast is broken after offering Chandrama Arghya and receiving Satyanarayan Prasad (Sheera/Panchamrit).'
    ],
    faqs: [
      {
        question: 'Why offer Arghya to the Full Moon on Purnima?',
        answer: 'Chandra Deva rules the mind and emotions; offering Arghya aligns mental peace, removes depression, and strengthens the psychic field.'
      }
    ]
  },

  'amavasya': {
    slug: 'amavasya',
    name: 'Amavasya',
    hindiName: 'अमावस्या',
    description: 'Sacred new moon day dedicated to Pitru Tarpan, ancestral shraddha rites, and cleansing of negative domestic energies.',
    deity: 'Pitru Devatas & Lord Yama',
    category: 'Pitru Karma',
    icon: '🌑',
    canonicalScripture: 'Matsya Purana & Nirnayasindhu',
    dharmaShastraRule: {
      english: 'Aparahna Vyapini Amavasya (afternoon window from the 8th to 12th Muhurat of daylight) is strictly mandatory for Shraddha and Tarpan rites per Nirnayasindhu.',
      hindi: 'अपराह्न व्यापिनी अमावस्या ही पितृ तर्पण एवं श्राद्ध कर्म हेतु शास्त्रसम्मत है। स्नान-दान हेतु सूर्योदय व्यापिनी तिथि मान्य होती है।',
      shastraReference: 'Nirnayasindhu • Amavasya Shraddha Prakarana'
    },
    fastingRules: [
      'Perform holy river or water snana in the morning with black sesame seeds (Kala Til).',
      'Offer Tarpan and Pind Daan during Aparahna Kaal to departed ancestors.',
      'Feed cows, crows, and needy persons before consuming meals.'
    ],
    paranaRules: [
      'Meals are consumed after 1:30 PM following completion of Pitru Tarpan and cow feeding.'
    ],
    faqs: [
      {
        question: 'What is Somvati Amavasya?',
        answer: 'When Amavasya coincides with Monday (Somavara), it becomes Somvati Amavasya, offering infinite merits for circumambulating the sacred Peepal tree.'
      }
    ]
  },

  'sankashti-chaturthi': {
    slug: 'sankashti-chaturthi',
    name: 'Sankashti Chaturthi',
    hindiName: 'संकष्टी चतुर्थी',
    description: 'Monthly obstacle-removing fast on Krishna Paksha Chaturthi dedicated to Lord Ganesha, broken only after sighting the Moon.',
    deity: 'Lord Ganesha (Vighnaharta)',
    category: 'Ganesha Vrat',
    icon: '🐘',
    canonicalScripture: 'Ganesha Purana & Dharmasindhu',
    dharmaShastraRule: {
      english: 'Per Dharmasindhu, Sankashti Chaturthi fasting requires Chaturthi tithi to prevail during Moonrise (Chandrodaya Vyapti).',
      hindi: 'धर्मसिन्धु के अनुसार संकष्टी चतुर्थी में चन्द्रोदय व्यापिनी चतुर्थी ही ग्राह्य होती है। चन्द्र दर्शन एवं अर्घ्य उपरांत ही व्रत सम्पूर्ण होता है।',
      shastraReference: 'Dharmasindhu • Sankashti Nirnaya'
    },
    fastingRules: [
      'Fasting throughout the day with meditation on Lord Ganesha.',
      'Prepare Modaks or Til laddoos for naivedya.',
      'Perform Ganesha Atharvashirsha recitations.'
    ],
    paranaRules: [
      'Break fast after offering Arghya to the Moon when it rises at the exact local moonrise time.'
    ],
    faqs: [
      {
        question: 'What is Angaraki Chaturthi?',
        answer: 'When Sankashti Chaturthi falls on a Tuesday (Mangalavara), it is called Angaraki Chaturthi, considered the most potent day to eradicate debt and obstacles.'
      }
    ]
  },

  'satyanarayan-puja': {
    slug: 'satyanarayan-puja',
    name: 'Satyanarayan Puja',
    hindiName: 'सत्यनारायण पूजा',
    description: 'Supreme thanksgiving ritual of Lord Vishnu performed during Purnima and Sankranti to establish truth, peace, and prosperity.',
    deity: 'Bhagwan Satyanarayan (Lord Vishnu)',
    category: 'Vishnu Vrat',
    icon: '🪔',
    canonicalScripture: 'Skanda Purana • Reva Khanda',
    dharmaShastraRule: {
      english: 'Evening Pradosha or Godhuli Kaal on Purnima or Ekadashi is the most auspicious window for Shri Satyanarayan Katha recitation.',
      hindi: 'स्कन्द पुराण के रेवाखण्ड अनुसार गोधूलि वेला अथवा प्रदोष काल में सत्यनारायण कथा का श्रवण व पञ्चामृत प्रसाद वितरण सर्वकष्टहारी है।',
      shastraReference: 'Skanda Purana • Reva Khanda'
    },
    fastingRules: [
      'Day fasting with mental devotion.',
      'Offer Panjiri, banana, tulsi leaves, and Panchamrit.'
    ],
    paranaRules: [
      'Consume sacred Panchamrit and Mahaprasad after completing Katha and Aarti.'
    ],
    faqs: [
      {
        question: 'When can Satyanarayan Puja be performed?',
        answer: 'It can be performed on any Purnima, Ekadashi, Sankranti, or prior to any major family milestone like wedding or house entry.'
      }
    ]
  },

  'masik-shivaratri': {
    slug: 'masik-shivaratri',
    name: 'Masik Shivaratri',
    hindiName: 'मासिक शिवरात्रि',
    description: 'Monthly night of Lord Shiva observed on Krishna Paksha Chaturdashi during the midnight Nishita Kaal.',
    deity: 'Lord Shiva',
    category: 'Shiva Vrat',
    icon: '🔱',
    canonicalScripture: 'Shiva Purana & Nirnayasindhu',
    dharmaShastraRule: {
      english: 'Strict Nishita Kaal Vyapti (the 8th Muhurat of the night, centered at astronomical midnight) dictates the day of Masik Shivaratri.',
      hindi: 'निशीथ व्यापिनी कृष्ण चतुर्दशी ही शिवरात्रि व्रत हेतु मान्य है। जिस रात्रि में मध्यरात्रि काल में चतुर्दशी हो, उसी रात्रि पूजन किया जाता है।',
      shastraReference: 'Nirnayasindhu • Shivaratri Nirnaya'
    },
    fastingRules: [
      'Keep fast during the day and stay awake for midnight Shiva worship.',
      'Perform Abhishek with milk, honey, Ganga jal, and curd.'
    ],
    paranaRules: [
      'Parana next morning after sunrise before Amavasya begins.'
    ],
    faqs: [
      {
        question: 'What is Nishita Kaal for Shiva Puja?',
        answer: 'Nishita Kaal is the 48-minute astronomical midnight span when Lord Shiva manifested as the infinite Lingodbhava pillar of fire.'
      }
    ]
  },

  'navratri': {
    slug: 'navratri',
    name: 'Navratri',
    hindiName: 'नवरात्रि',
    description: 'Nine-night sacred festival celebrating Navadurga triumph over cosmic ignorance, occurring as Chaitra (Vasanta) and Sharadiya Navratri.',
    deity: 'Maa Durga (9 Forms)',
    category: 'Shakti Vrat',
    icon: '🌺',
    canonicalScripture: 'Devi Bhagavata Purana & Nirnayasindhu',
    dharmaShastraRule: {
      english: 'Ghatasthapana (Kalash Sthapana) must be performed during Shukla Pratipada before midday, avoiding Chitra Nakshatra and Vaidhriti Yoga, ideally during Abhijit Muhurat.',
      hindi: 'प्रतिपदा में चित्रा नक्षत्र एवं वैधृति योग का त्याग कर द्विस्वभाव लग्न अथवा अभिजित मुहूर्त में घटस्थापना करना शास्त्रोक्त है।',
      shastraReference: 'Nirnayasindhu • Sharadiya Navratri Prakarana'
    },
    fastingRules: [
      '9-day fasting on fruits, milk, buckwheat (Kuttu), and water chestnut flour (Singhara).',
      'Chant Durga Saptashati daily with Akhand Jyoti.'
    ],
    paranaRules: [
      'Parana on Navami or Dashami morning after Kanya Pujan.'
    ],
    faqs: [
      {
        question: 'When should Kalash Sthapana be done?',
        answer: 'During morning hours on Shukla Pratipada, preferably in Abhijit Muhurat or Fixed/Dual Ascendant, avoiding Chitra Nakshatra and Vaidhriti.'
      }
    ]
  },

  'diwali': {
    slug: 'diwali',
    name: 'Diwali',
    hindiName: 'दीपावली',
    description: 'Grand Vedic festival of lights celebrating Lakshmi Puja and victory of divine light over darkness on Kartika Amavasya.',
    deity: 'Maa Mahalakshmi, Lord Ganesha & Kuber',
    category: 'Grand Festival',
    icon: '🪔',
    canonicalScripture: 'Dharmasindhu, Skanda Purana & Nirnayasindhu',
    dharmaShastraRule: {
      english: 'Per Dharmasindhu, Lakshmi Puja strictly requires Amavasya prevailing during Pradosha Kaal and Nishita Kaal; worship in Fixed Ascendant (Taurus / Vrishabha) grants enduring prosperity.',
      hindi: 'धर्मसिन्धु के अनुसार प्रदोष काल एवं निशीथ काल में व्याप्त अमावस्या ही महालक्ष्मी पूजन हेतु शास्त्रसम्मत है; स्थिर लग्न (वृषभ) में पूजन चिरस्थायी समृद्धि देता है।',
      shastraReference: 'Dharmasindhu • Deepavali Nirnaya'
    },
    fastingRules: [
      'Daytime fasting followed by Grand Lakshmi-Ganesh Puja at evening Pradosha Kaal.',
      'Illuminate 21/51 oil lamps with pure mustard or sesame oil.'
    ],
    paranaRules: [
      'Prasad consumption following Maha Aarti and Deep Daan.'
    ],
    faqs: [
      {
        question: 'Why perform Lakshmi Puja in Sthira Lagna (Taurus)?',
        answer: 'Sthira (fixed) sign ascendants ensure that Goddess Lakshmi settles permanently in the home without fluctuating away.'
      }
    ]
  },

  'karwa-chauth': {
    slug: 'karwa-chauth',
    name: 'Karwa Chauth',
    hindiName: 'करवा चौथ',
    description: 'Sacred waterless fast observed by married women for the longevity and prosperity of their husbands on Kartika Krishna Chaturthi.',
    deity: 'Lord Shiva, Maa Parvati, Kartikeya & Chandra Deva',
    category: 'Suhag Vrat',
    icon: '🌙',
    canonicalScripture: 'Vratraj & Nirnayasindhu',
    dharmaShastraRule: {
      english: 'Fasting on Krishna Chaturthi with Moonrise (Chandrodaya) prevailing during Chaturthi tithi is mandatory per Vratraj and Nirnayasindhu.',
      hindi: 'निर्णयसिन्धु एवं व्रतराज: चन्द्रोदयव्यापिनी कार्तिक कृष्ण चतुर्थी ही करवा चौथ व्रत हेतु शास्त्रसम्मत है। चन्द्र दर्शन उपरांत ही व्रत सम्पन्न होता है।',
      shastraReference: 'Vratraj • Karak Chaturthi Vrat'
    },
    fastingRules: [
      'Strict Nirjala (waterless) fast from sunrise until Moonrise.',
      'Evening Karwa Chauth Katha with listening to the story of Queen Veeravati.'
    ],
    paranaRules: [
      'Offer Arghya to the Moon through a sieve (Chhalni) and drink water from husband\'s hands.'
    ],
    faqs: [
      {
        question: 'What time is Moonrise on Karwa Chauth?',
        answer: 'Moonrise varies by city latitude and longitude; always refer to local topocentric calculations on Daily Tithi for exact minute precision.'
      }
    ]
  }
};

export function getAllVratSlugs(): string[] {
  return Object.keys(VRAT_DEFINITIONS);
}

export function getVratBySlug(slug: string): VratDefinition | undefined {
  return VRAT_DEFINITIONS[slug.toLowerCase().trim()];
}

/**
 * Computes exact upcoming dates and Parana windows for 2027
 * using authentic Vedic astronomical positions.
 */
const DEFAULT_VRAT_LOCATION: LocationCoordinates = {
  name: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 5.5,
  ianaTimezone: 'Asia/Kolkata',
  regionName: 'Delhi NCR',
};

const PRADOSH_WEEKDAY_EN = ['Ravi', 'Soma', 'Bhauma', 'Budha', 'Guru', 'Shukra', 'Shani'];
const PRADOSH_WEEKDAY_HI = ['रवि', 'सोम', 'भौम', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const SANSKRIT_WEEKDAY_HI: Record<number, string> = {
  0: 'रविवार',
  1: 'सोमवार',
  2: 'मंगलवार',
  3: 'बुधवार',
  4: 'गुरुवार',
  5: 'शुक्रवार',
  6: 'शनिवार',
};

function computeAbhijitWindow(day: DailyAstronomyRecord): { start: Date; end: Date } {
  const dayLenMs = day.sunset.getTime() - day.sunrise.getTime();
  const half = dayLenMs / 30;
  const solarMidMs = day.sunrise.getTime() + dayLenMs / 2;
  return {
    start: new Date(Math.round(solarMidMs - half)),
    end: new Date(Math.round(solarMidMs + half)),
  };
}

/**
 * Computes exact 15-month Vrat & Parana schedules dynamically from Swiss Ephemeris
 * positions and authentic Dharmashastra Kaal Vyapti rules (zero hardcoded date tables).
 */
export function getVratUpcomingDates(
  slug: string,
  location: LocationCoordinates = DEFAULT_VRAT_LOCATION,
  options: VratScheduleOptions = {}
): VratDateEntry[] {
  const normalizedSlug = slug.toLowerCase().trim();
  const def = getVratBySlug(normalizedSlug);
  if (!def) return [];

  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const tzOffset = location.timezone ?? 5.5;
  const todayInTz = getTodayInTimezone(tzName, tzOffset);
  const startYear = options.startYear ?? Math.max(2027, todayInTz.year);
  const monthsCount = options.monthsCount ?? 15; // Full target year + Q1 next year
  const sampradaya = options.sampradaya ?? 'smarta';

  const days = getDailyAstronomyTimeline(startYear, monthsCount, location);
  if (days.length < 3) return [];

  const results: VratDateEntry[] = [];
  const seenOccurrenceKeys = new Set<string>();

  const buildCommonFields = (day: DailyAstronomyRecord, tithiBegins: Date, tithiEnds: Date) => ({
    isoDate: day.civil.isoDate,
    dayNumber: day.civil.day,
    monthNumber: day.civil.month,
    yearNumber: day.civil.year,
    date: day.noonTs,
    dateFormatted: formatShortDateInTimezone(day.noonTs, tzName),
    weekday: formatWeekdayInTimezone(day.noonTs, tzName, 'long'),
    weekdayShort: formatWeekdayInTimezone(day.noonTs, tzName, 'short'),
    tithiBegins: formatDateTimeRelativeInTimezone(tithiBegins, tzName, day.civil.isoDate, tzOffset),
    tithiEnds: formatDateTimeRelativeInTimezone(tithiEnds, tzName, day.civil.isoDate, tzOffset),
    tithiBeginsIso: tithiBegins.toISOString(),
    tithiEndsIso: tithiEnds.toISOString(),
  });

  if (normalizedSlug === 'ekadashi-vrat') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      const prev = i > 0 ? days[i - 1] : null;
      const next = days[i + 1];

      const sunriseTithi = curr.sunriseTithi;
      const candidateEkadashi = isEkadashi(sunriseTithi);
      const isVaishnavaDwadashiFallback =
        sampradaya === 'vaishnava' &&
        (sunriseTithi === TITHI_INDEX.SHUKLA_DWADASHI || sunriseTithi === TITHI_INDEX.KRISHNA_DWADASHI);

      let observed = false;
      let targetEkadashiNum = sunriseTithi;
      let vaishnavaSplitNote = '';

      if (candidateEkadashi) {
        const dashamiNum = sunriseTithi === TITHI_INDEX.SHUKLA_EKADASHI
          ? TITHI_INDEX.SHUKLA_DASHAMI
          : TITHI_INDEX.KRISHNA_DASHAMI;
        const touchesDashamiToday = curr.arunodayaStartTithi === dashamiNum;
        const nextIsAlsoEkadashi = next.sunriseTithi === sunriseTithi;
        const prevWasAlsoEkadashi = prev !== null && prev.sunriseTithi === sunriseTithi;
        const prevTouchedDashami = prev !== null && prev.sunriseTithi === sunriseTithi && prev.arunodayaStartTithi === dashamiNum;

        if (touchesDashamiToday) {
          if (nextIsAlsoEkadashi) {
            observed = false; // Shuddha Ekadashi tomorrow abandons Dashami-viddha Day 1 for both Smarta & Vaishnava
          } else if (sampradaya === 'vaishnava') {
            observed = false; // Deferred to Maha-Dwadashi tomorrow
          } else {
            observed = true;
            vaishnavaSplitNote = `Vaishnava Ekadashi observed on ${formatShortDateInTimezone(next.noonTs, tzName)}. `;
          }
        } else if (prevWasAlsoEkadashi) {
          if (prevTouchedDashami) {
            observed = true; // Yesterday abandoned due to Dashami Vedha -> today is Shuddha for both
          } else {
            observed = sampradaya === 'vaishnava'; // Vriddhi Day 2 -> Vaishnava only
          }
        } else if (nextIsAlsoEkadashi) {
          if (sampradaya === 'vaishnava') {
            observed = false;
          } else {
            observed = true;
            vaishnavaSplitNote = `Vaishnava Ekadashi observed on ${formatShortDateInTimezone(next.noonTs, tzName)}. `;
          }
        } else {
          observed = true;
        }
      } else if (isVaishnavaDwadashiFallback && prev) {
        const pushedEkNum = sunriseTithi === TITHI_INDEX.SHUKLA_DWADASHI
          ? TITHI_INDEX.SHUKLA_EKADASHI
          : TITHI_INDEX.KRISHNA_EKADASHI;
        const pushedDashami = pushedEkNum === TITHI_INDEX.SHUKLA_EKADASHI ? 10 : TITHI_INDEX.KRISHNA_DASHAMI;
        if (prev.sunriseTithi === pushedEkNum && prev.arunodayaStartTithi === pushedDashami) {
          observed = true;
          targetEkadashiNum = pushedEkNum;
          vaishnavaSplitNote = 'Maha-Dwadashi Vaishnava fast (previous day was Dashami-Viddha). ';
        }
      }

      if (!observed) continue;

      const isShukla = targetEkadashiNum === TITHI_INDEX.SHUKLA_EKADASHI;
      const bounds = findTithiBoundaries(targetEkadashiNum, curr.sunrise);
      const occKey = `${targetEkadashiNum}:${bounds.begins.toISOString().slice(0, 10)}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      // Next-day Parana (on Dwadashi after Sunrise & Hari Vasara)
      const dwadashiNum = targetEkadashiNum + 1;
      const dwadashiBounds = findTithiBoundaries(dwadashiNum, bounds.ends.getTime() + 6 * 3600000);
      const dwadashiDurationMs = Math.max(3600000, dwadashiBounds.ends.getTime() - bounds.ends.getTime());
      const hariVasaraEnd = new Date(bounds.ends.getTime() + dwadashiDurationMs / 4);
      const nextSunrise = next.sunrise;

      let paranaStart: Date;
      let paranaEnd: Date;
      let paranaSuffix = '';

      if (dwadashiBounds.ends.getTime() <= nextSunrise.getTime()) {
        // Rare Kshaya Dwadashi ending prior to next morning's sunrise -> immediate Pratah Parana
        paranaStart = nextSunrise;
        paranaEnd = new Date(nextSunrise.getTime() + 2 * 3600 * 1000);
        paranaSuffix = 'Dwadashi concluded prior to sunrise; break fast promptly at Sunrise.';
      } else {
        paranaStart = hariVasaraEnd.getTime() > nextSunrise.getTime() ? hariVasaraEnd : nextSunrise;
        // Prefer concluding before Madhyahna ends unless Hari Vasara ends after Madhyahna (extend to Sunset/Dwadashi end)
        const upperLimit =
          paranaStart.getTime() >= next.madhyahnaEnd.getTime()
            ? next.sunset.getTime()
            : next.madhyahnaEnd.getTime();
        paranaEnd = new Date(Math.min(dwadashiBounds.ends.getTime(), upperLimit));
        if (paranaEnd.getTime() <= paranaStart.getTime()) {
          paranaEnd = dwadashiBounds.ends;
        }
        if (paranaStart.getTime() >= dwadashiBounds.ends.getTime()) {
          paranaStart = nextSunrise;
          paranaEnd = dwadashiBounds.ends;
        }
        const hvLabel = formatTime12hInTimezone(hariVasaraEnd, tzName, tzOffset);
        paranaSuffix = `Break fast on Dwadashi (${formatInTimezone(next.noonTs, tzName, { month: 'short', day: 'numeric' })}) after Hari Vasara (${hvLabel}).`;
      }

      const monthIdx = isShukla ? curr.amantaMonthIndex : curr.purnimantaMonthIndex;
      const monthInfo = EKADASHI_DATABASE[monthIdx] || EKADASHI_DATABASE[0];
      const ekInfo = isShukla ? monthInfo.shukla : monthInfo.krishna;
      const vratTitle = curr.isAdhika
        ? (isShukla ? `Padmini Ekadashi (${curr.civil.year})` : `Parama Ekadashi (${curr.civil.year})`)
        : `${ekInfo.name} (${curr.civil.year})`;
      const vratHindi = curr.isAdhika
        ? (isShukla ? 'पद्मिनी एकादशी' : 'परमा एकादशी')
        : ekInfo.hindiName;
      const nextMd = formatInTimezone(next.noonTs, tzName, { month: 'short', day: 'numeric' });
      const paranaWindowStr = `${formatWindowInTimezone(paranaStart, paranaEnd, tzName, tzOffset)} (${nextMd})`;

      results.push({
        name: vratTitle,
        hindiName: vratHindi,
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: isShukla ? 'Shukla Ekadashi' : 'Krishna Ekadashi',
        paksha: isShukla ? 'Shukla Paksha' : 'Krishna Paksha',
        paranaTime: paranaWindowStr,
        pujaWindow: paranaWindowStr,
        paranaStartIso: paranaStart.toISOString(),
        paranaEndIso: paranaEnd.toISOString(),
        paranaDescription: `${vaishnavaSplitNote}${paranaSuffix}`,
        significance: ekInfo.description,
      });
    }
    return results;
  }

  if (normalizedSlug === 'pradosh-vrat') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      const prev = i > 0 ? days[i - 1] : null;
      const next = days[i + 1];

      for (const targetTrayodashi of [TITHI_INDEX.SHUKLA_TRAYODASHI, TITHI_INDEX.KRISHNA_TRAYODASHI]) {
        const vCurr = getTithiOverlapWithWindow(targetTrayodashi, curr.pradoshaStart, curr.pradoshaEnd);
        if (!vCurr.overlaps) continue;

        if (prev) {
          const vPrev = getTithiOverlapWithWindow(targetTrayodashi, prev.pradoshaStart, prev.pradoshaEnd);
          if (vPrev.overlaps && vCurr.fraction - vPrev.fraction <= 0.1) {
            continue; // Previous evening already captured this Trayodashi Pradosha
          }
        }
        const vNext = getTithiOverlapWithWindow(targetTrayodashi, next.pradoshaStart, next.pradoshaEnd);
        if (vNext.overlaps && vNext.fraction - vCurr.fraction > 0.1) {
          continue; // Next evening has strictly larger Pradosh Kaal coverage
        }

        const bounds = findTithiBoundaries(targetTrayodashi, curr.pradoshaStart);
        const occKey = `${targetTrayodashi}:${bounds.begins.toISOString().slice(0, 10)}`;
        if (seenOccurrenceKeys.has(occKey)) continue;
        seenOccurrenceKeys.add(occKey);

        const isShukla = targetTrayodashi === TITHI_INDEX.SHUKLA_TRAYODASHI;
        const prefixEn = PRADOSH_WEEKDAY_EN[curr.weekdayIndex] || 'Soma';
        const prefixHi = PRADOSH_WEEKDAY_HI[curr.weekdayIndex] || 'सोम';
        const pujaStart = new Date(Math.max(curr.pradoshaStart.getTime(), bounds.begins.getTime()));
        const pujaEnd = new Date(Math.min(curr.pradoshaEnd.getTime(), bounds.ends.getTime()));
        const pujaWindow = formatWindowInTimezone(
          pujaStart,
          pujaEnd.getTime() > pujaStart.getTime() ? pujaEnd : curr.pradoshaEnd,
          tzName,
          tzOffset
        );

        results.push({
          name: `${prefixEn} Pradosh Vrat (${isShukla ? 'Shukla' : 'Krishna'})`,
          hindiName: `${prefixHi} प्रदोष व्रत`,
          ...buildCommonFields(curr, bounds.begins, bounds.ends),
          tithiName: isShukla ? 'Shukla Trayodashi' : 'Krishna Trayodashi',
          paksha: isShukla ? 'Shukla Paksha' : 'Krishna Paksha',
          paranaTime: `Pradosh Puja: ${pujaWindow}`,
          pujaWindow,
          paranaDescription: `Sunset twilight worship during Pradosh Kaal (${formatWindowInTimezone(curr.pradoshaStart, curr.pradoshaEnd, tzName, tzOffset)}); break fast after Shiva Aarti or next sunrise.`,
          significance: 'Shiva–Parvati twilight worship, planetary harmony & obstacle removal',
        });
      }
    }
    return results;
  }

  if (normalizedSlug === 'masik-shivaratri') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      const prev = i > 0 ? days[i - 1] : null;
      const next = days[i + 1];

      const vCurr = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_CHATURDASHI, curr.nishitaStart, curr.nishitaEnd);
      if (!vCurr.overlaps) continue;

      if (prev) {
        const vPrev = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_CHATURDASHI, prev.nishitaStart, prev.nishitaEnd);
        if (vPrev.overlaps && vCurr.fraction - vPrev.fraction <= 0.1) continue;
      }
      const vNext = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_CHATURDASHI, next.nishitaStart, next.nishitaEnd);
      if (vNext.overlaps && vNext.fraction - vCurr.fraction > 0.1) continue;

      const bounds = findTithiBoundaries(TITHI_INDEX.KRISHNA_CHATURDASHI, curr.nishitaStart);
      const occKey = `29:${bounds.begins.toISOString().slice(0, 10)}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      const pujaStart = new Date(Math.max(curr.nishitaStart.getTime(), bounds.begins.getTime()));
      const pujaEnd = new Date(Math.min(curr.nishitaEnd.getTime(), bounds.ends.getTime()));
      const nishitaStr = formatWindowInTimezone(
        pujaStart,
        pujaEnd.getTime() > pujaStart.getTime() ? pujaEnd : curr.nishitaEnd,
        tzName,
        tzOffset
      );
      const isMahaShivaratri = curr.purnimantaMonthIndex === 11 || curr.amantaMonthIndex === 10;
      const nextMorningSunrise = formatTime12hInTimezone(next.sunrise, tzName, tzOffset);

      results.push({
        name: isMahaShivaratri && !curr.isAdhika
          ? `Maha Shivaratri / ${curr.purnimantaMonthName} Masik Shivaratri`
          : `Masik Shivaratri (${curr.purnimantaMonthName})`,
        hindiName: isMahaShivaratri && !curr.isAdhika ? 'महाशिवरात्रि / मासिक शिवरात्रि' : 'मासिक शिवरात्रि',
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: 'Krishna Chaturdashi',
        paksha: 'Krishna Paksha',
        paranaTime: `Nishita Puja: ${nishitaStr}`,
        pujaWindow: nishitaStr,
        paranaDescription: `Midnight Nishita Kaal worship ${nishitaStr}; break fast next morning after sunrise (${nextMorningSunrise}).`,
        significance: isMahaShivaratri ? 'Supreme cosmic night of Lord Shiva & Lingodbhava' : 'Midnight Shiva Abhishekam & inner purification',
      });
    }
    return results;
  }

  if (normalizedSlug === 'amavasya') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      const next = days[i + 1];

      // Evaluate each Amavasya occurrence using Aparahna (Pitru Tarpan) & Udaya precedence
      const currHasUdaya = curr.sunriseTithi === TITHI_INDEX.KRISHNA_AMAVASYA;
      const vCurrAparahna = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_AMAVASYA, curr.aparahnaStart, curr.aparahnaEnd);
      if (!currHasUdaya && !vCurrAparahna.overlaps) continue;

      const vNextAparahna = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_AMAVASYA, next.aparahnaStart, next.aparahnaEnd);
      // If Amavasya starts mid-day after sunrise and also spans tomorrow's Aparahna more strongly, defer if tomorrow has Udaya
      if (!currHasUdaya && next.sunriseTithi === TITHI_INDEX.KRISHNA_AMAVASYA && vNextAparahna.fraction >= vCurrAparahna.fraction) {
        continue;
      }

      const anchor = vCurrAparahna.overlaps ? curr.aparahnaStart : curr.sunrise;
      const bounds = findTithiBoundaries(TITHI_INDEX.KRISHNA_AMAVASYA, anchor);
      const occKey = `30:${bounds.begins.toISOString().slice(0, 10)}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      const isSomvati = curr.weekdayIndex === 1;
      const isShani = curr.weekdayIndex === 6;
      const monthNamePurn = curr.purnimantaMonthName;
      const monthNameAm = curr.amantaMonthName;
      const isMauni = !curr.isAdhika && monthNamePurn === 'Magha';
      const title = isSomvati
        ? `Somvati Amavasya (${monthNamePurn})`
        : isShani
          ? `Shani Amavasya (${monthNamePurn})`
          : isMauni
            ? 'Mauni / Magha Amavasya'
            : `${monthNamePurn} Amavasya`;
      const hindiTitle = isSomvati
        ? 'सोमवती अमावस्या'
        : isShani
          ? 'शनि अमावस्या'
          : isMauni
            ? 'मौनी अमावस्या'
            : 'दर्श / स्नान-दान अमावस्या';

      const tarpanStart = vCurrAparahna.overlaps
        ? new Date(Math.max(curr.aparahnaStart.getTime(), bounds.begins.getTime()))
        : curr.aparahnaStart;
      const tarpanEnd = vCurrAparahna.overlaps
        ? new Date(Math.min(curr.aparahnaEnd.getTime(), bounds.ends.getTime()))
        : bounds.ends;
      const tarpanStr = tarpanEnd.getTime() > tarpanStart.getTime()
        ? formatWindowInTimezone(tarpanStart, tarpanEnd, tzName, tzOffset)
        : `Until ${formatTime12hInTimezone(bounds.ends, tzName, tzOffset)}`;

      results.push({
        name: title,
        hindiName: hindiTitle,
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: 'Krishna Amavasya',
        paksha: 'Krishna Paksha',
        paranaTime: `Tarpan: ${tarpanStr}`,
        pujaWindow: tarpanStr,
        paranaDescription: `Aparahna Pitru Tarpan (${tarpanStr}) • Purnimanta ${monthNamePurn} / Amanta ${monthNameAm}.`,
        significance: isSomvati
          ? 'Auspicious Monday Amavasya for Peepal Parikrama & Pitru peace'
          : 'Ancestral Pitru Tarpan, sacred bath & charity',
      });
    }
    return results;
  }

  if (normalizedSlug === 'purnima-vrat' || normalizedSlug === 'satyanarayan-puja') {
    const isSatya = normalizedSlug === 'satyanarayan-puja';
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      const prev = i > 0 ? days[i - 1] : null;
      const next = days[i + 1];

      const vCurrPradosh = getTithiOverlapWithWindow(TITHI_INDEX.SHUKLA_PURNIMA, curr.pradoshaStart, curr.pradoshaEnd);
      const currHasUdaya = curr.sunriseTithi === TITHI_INDEX.SHUKLA_PURNIMA;

      // Vrat & Satyanarayan Puja prioritize evening Pradosh/Moonrise vyapti; fall back to Udaya only if neither evening touches Purnima
      let selected = false;
      if (vCurrPradosh.overlaps) {
        const vPrevPradosh = prev ? getTithiOverlapWithWindow(TITHI_INDEX.SHUKLA_PURNIMA, prev.pradoshaStart, prev.pradoshaEnd) : null;
        const vNextPradosh = getTithiOverlapWithWindow(TITHI_INDEX.SHUKLA_PURNIMA, next.pradoshaStart, next.pradoshaEnd);
        if (vPrevPradosh?.overlaps && vCurrPradosh.fraction - vPrevPradosh.fraction <= 0.1) {
          selected = false;
        } else if (vNextPradosh.overlaps && vNextPradosh.fraction - vCurrPradosh.fraction > 0.1) {
          selected = false;
        } else {
          selected = true;
        }
      } else if (currHasUdaya) {
        const prevAlreadyEvening = prev ? getTithiOverlapWithWindow(TITHI_INDEX.SHUKLA_PURNIMA, prev.pradoshaStart, prev.pradoshaEnd).overlaps : false;
        if (!prevAlreadyEvening) {
          selected = true;
        }
      }

      if (!selected) continue;

      const anchor = vCurrPradosh.overlaps ? curr.pradoshaStart : curr.sunrise;
      const bounds = findTithiBoundaries(TITHI_INDEX.SHUKLA_PURNIMA, anchor);
      const occKey = `15:${bounds.begins.toISOString().slice(0, 10)}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      const moon = curr.getMoonTimes();
      const moonriseStr = moon.moonriseDate
        ? formatTime12hInTimezone(moon.moonriseDate, tzName, tzOffset)
        : moon.moonriseLabel;
      const pujaStart = curr.pradoshaStart;
      const pujaEnd = vCurrPradosh.overlaps
        ? new Date(Math.min(curr.pradoshaEnd.getTime(), bounds.ends.getTime()))
        : curr.pradoshaEnd;
      const eveningStr = pujaEnd.getTime() > pujaStart.getTime()
        ? formatWindowInTimezone(pujaStart, pujaEnd, tzName, tzOffset)
        : `Ends ${formatTime12hInTimezone(bounds.ends, tzName, tzOffset)}`;

      const monthName = curr.isAdhika ? `Adhika ${curr.amantaMonthName}` : curr.amantaMonthName;
      results.push({
        name: isSatya
          ? `${monthName} Satyanarayan Puja (${curr.civil.year})`
          : `${monthName} Purnima Vrat (${curr.civil.year})`,
        hindiName: isSatya ? `${monthName} सत्यनारायण पूर्णिमा` : `${monthName} पूर्णिमा`,
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: 'Shukla Purnima',
        paksha: 'Shukla Paksha',
        paranaTime: isSatya ? `Puja: ${eveningStr}` : `Moonrise: ${moonriseStr}`,
        pujaWindow: eveningStr,
        moonriseTime: moonriseStr,
        moonriseIso: moon.moonriseDate?.toISOString(),
        paranaDescription: `Evening Pradosh / Satyanarayan Puja window ${eveningStr}; local Chandra Arghya around ${moonriseStr}.`,
        significance: isSatya
          ? 'Lord Satyanarayan Katha & full-moon spiritual nourishment'
          : 'Chandra Arghya, Satyanarayan worship & holy charity',
      });
    }
    return results;
  }

  if (normalizedSlug === 'sankashti-chaturthi') {
    const chaturthiCandidates: Array<{ curr: DailyAstronomyRecord; mrDate: Date | null; mrLabel: string; mrHasTithi: boolean }> = [];

    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      // Fast pre-filter: Krishna Chaturthi (19) only occurs near days with sunrise Tithi 18, 19, or 20
      if (curr.sunriseTithi < 18 || curr.sunriseTithi > 20) continue;
      const moon = curr.getMoonTimes();
      const mrHasTithi = Boolean(
        moon.moonriseDate &&
        getTithiIndexAtTimestamp(moon.moonriseDate, location) === TITHI_INDEX.KRISHNA_CHATURTHI
      );
      if (mrHasTithi || curr.sunriseTithi === TITHI_INDEX.KRISHNA_CHATURTHI) {
        chaturthiCandidates.push({
          curr,
          mrDate: moon.moonriseDate,
          mrLabel: moon.moonriseDate
            ? formatTime12hInTimezone(moon.moonriseDate, tzName, tzOffset)
            : moon.moonriseLabel,
          mrHasTithi,
        });
      }
    }

    // Group candidates by lunar occurrence (Chaturthi bounds) so Moonrise-Vyapti strictly wins over Udaya fallback
    const groupedByOcc = new Map<string, { bounds: ReturnType<typeof findTithiBoundaries>; items: typeof chaturthiCandidates }>();
    for (const cand of chaturthiCandidates) {
      const anchor = cand.mrHasTithi && cand.mrDate ? cand.mrDate : cand.curr.sunrise;
      const bounds = findTithiBoundaries(TITHI_INDEX.KRISHNA_CHATURTHI, anchor);
      const occKey = `19:${bounds.begins.toISOString().slice(0, 10)}`;
      const bucket = groupedByOcc.get(occKey);
      if (bucket) {
        bucket.items.push(cand);
      } else {
        groupedByOcc.set(occKey, { bounds, items: [cand] });
      }
    }

    for (const { bounds, items } of groupedByOcc.values()) {
      const chosen = items.find((c) => c.mrHasTithi) || items[0];
      if (!chosen) continue;

      const { curr, mrDate, mrLabel, mrHasTithi } = chosen;
      const isAngaraki = curr.weekdayIndex === 2;
      const isSakat = !curr.isAdhika && (curr.purnimantaMonthName === 'Magha' || curr.civil.month === 1);
      const fields = buildCommonFields(curr, bounds.begins, bounds.ends);
      const paranaText = mrHasTithi
        ? `Moonrise at ${mrLabel}`
        : `Chaturthi ends ${fields.tithiEnds} (Moonrise: ${mrLabel})`;
      const paranaDesc = mrHasTithi
        ? `Break fast only after local Moonrise (${mrLabel}) and offering Chandra–Ganesha Arghya on ${SANSKRIT_WEEKDAY_HI[curr.weekdayIndex] || curr.civil.isoDate}.`
        : `Krishna Chaturthi spans strictly between consecutive moonrises; observed on Udaya Chaturthi per Dharmasindhu (Chaturthi ends ${fields.tithiEnds}; Moonrise at ${mrLabel}).`;

      results.push({
        name: isAngaraki
          ? `Angaraki Sankashti Chaturthi (${curr.purnimantaMonthName})`
          : isSakat
            ? 'Sakat Chauth / Lambodara Sankashti'
            : `Sankashti Chaturthi (${curr.purnimantaMonthName})`,
        hindiName: isAngaraki
          ? 'अंगारकी संकष्टी चतुर्थी'
          : isSakat
            ? 'सकट चौथ (संकष्टी चतुर्थी)'
            : 'संकष्टी चतुर्थी',
        ...fields,
        tithiName: 'Krishna Chaturthi',
        paksha: 'Krishna Paksha',
        paranaTime: paranaText,
        pujaWindow: mrHasTithi ? `Moonrise ${mrLabel}` : `Until ${fields.tithiEnds}`,
        moonriseTime: mrLabel,
        moonriseIso: mrDate?.toISOString(),
        paranaDescription: paranaDesc,
        significance: isAngaraki
          ? 'Rare Tuesday Angaraki Ganesha fast dispelling debt & hurdles'
          : 'Lord Ganesha obstacle-removing fast concluded at Chandrodaya',
      });
    }
    return results;
  }

  if (normalizedSlug === 'navratri') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      if (curr.isAdhika || curr.sunriseTithi !== TITHI_INDEX.SHUKLA_PRATIPADA) continue;
      if (curr.amantaMonthIndex !== 0 && curr.amantaMonthIndex !== 6) continue;

      const bounds = findTithiBoundaries(TITHI_INDEX.SHUKLA_PRATIPADA, curr.sunrise);
      const isChaitra = curr.amantaMonthIndex === 0;
      const occKey = `navratri:${isChaitra ? 'chaitra' : 'sharad'}:${curr.civil.year}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      const abhijit = computeAbhijitWindow(curr);
      const abhijitStr = formatWindowInTimezone(abhijit.start, abhijit.end, tzName, tzOffset);
      const ghatStart = formatTime12hInTimezone(curr.sunrise, tzName, tzOffset);

      results.push({
        name: isChaitra
          ? `Chaitra Navratri Ghatasthapana (${curr.civil.year})`
          : `Sharadiya Navratri Ghatasthapana (${curr.civil.year})`,
        hindiName: isChaitra ? 'चैत्र नवरात्रि घटस्थापना' : 'शारदीय नवरात्रि घटस्थापना',
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: 'Shukla Pratipada',
        paksha: 'Shukla Paksha',
        paranaTime: `Abhijit Muhurat: ${abhijitStr}`,
        pujaWindow: `${ghatStart} – ${formatTime12hInTimezone(abhijit.end, tzName, tzOffset)}`,
        paranaDescription: `Kalash Sthapana morning window after sunrise (${ghatStart}) or supreme Abhijit Muhurat (${abhijitStr}).`,
        significance: isChaitra
          ? 'Vasanta Navratri & Hindu New Year Samvatsara beginning'
          : 'Nine nights of Maa Navadurga leading to Vijayadashami',
      });
    }
    return results;
  }

  if (normalizedSlug === 'diwali') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      const next = days[i + 1];
      // Diwali is non-Adhika Kartika (amantaMonthIndex === 7) Amavasya prevailing in Pradosh Kaal
      if (curr.isAdhika || (curr.amantaMonthIndex !== 7 && next.amantaMonthIndex !== 7)) continue;

      const vCurr = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_AMAVASYA, curr.pradoshaStart, curr.pradoshaEnd);
      if (!vCurr.overlaps) continue;

      const vNext = getTithiOverlapWithWindow(TITHI_INDEX.KRISHNA_AMAVASYA, next.pradoshaStart, next.pradoshaEnd);
      if (vNext.overlaps && vNext.fraction - vCurr.fraction > 0.1) continue;

      const bounds = findTithiBoundaries(TITHI_INDEX.KRISHNA_AMAVASYA, curr.pradoshaStart);
      const occKey = `diwali:${curr.civil.year}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      const pujaStart = new Date(Math.max(curr.pradoshaStart.getTime(), bounds.begins.getTime()));
      const pujaEnd = new Date(Math.min(curr.pradoshaEnd.getTime(), bounds.ends.getTime()));
      const lakshmiWindow = formatWindowInTimezone(
        pujaStart,
        pujaEnd.getTime() > pujaStart.getTime() ? pujaEnd : curr.pradoshaEnd,
        tzName,
        tzOffset
      );

      results.push({
        name: `Diwali Lakshmi Puja (${curr.civil.year})`,
        hindiName: 'दीपावली महालक्ष्मी पूजन',
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: 'Krishna Amavasya',
        paksha: 'Krishna Paksha',
        paranaTime: `Lakshmi Puja: ${lakshmiWindow}`,
        pujaWindow: lakshmiWindow,
        paranaDescription: `Pradosha Kaal Lakshmi–Ganesha Puja window: ${lakshmiWindow}.`,
        significance: 'Kartika Amavasya Maha Lakshmi, Ganesha & Kuber Puja',
      });
    }
    return results;
  }

  if (normalizedSlug === 'karwa-chauth') {
    for (let i = 0; i < days.length - 1; i++) {
      const curr = days[i];
      if (curr.isAdhika || curr.purnimantaMonthIndex !== 7) continue; // Kartika Krishna Paksha
      if (curr.sunriseTithi < 18 || curr.sunriseTithi > 20) continue;

      const moon = curr.getMoonTimes();
      if (!moon.moonriseDate) continue;

      const tithiAtMoonrise = getTithiIndexAtTimestamp(moon.moonriseDate, location);
      if (tithiAtMoonrise !== TITHI_INDEX.KRISHNA_CHATURTHI) continue;

      const bounds = findTithiBoundaries(TITHI_INDEX.KRISHNA_CHATURTHI, moon.moonriseDate);
      const occKey = `karwa-chauth:${curr.civil.year}`;
      if (seenOccurrenceKeys.has(occKey)) continue;
      seenOccurrenceKeys.add(occKey);

      const moonriseStr = formatTime12hInTimezone(moon.moonriseDate, tzName, tzOffset);
      const pujaStart = curr.pradoshaStart;
      const pujaEnd = new Date(curr.pradoshaStart.getTime() + 75 * 60000);
      const pujaStr = formatWindowInTimezone(pujaStart, pujaEnd, tzName, tzOffset);

      results.push({
        name: `Karwa Chauth Fast (${curr.civil.year})`,
        hindiName: 'करवा चौथ व्रत',
        ...buildCommonFields(curr, bounds.begins, bounds.ends),
        tithiName: 'Krishna Chaturthi',
        paksha: 'Krishna Paksha',
        paranaTime: `Moonrise at ${moonriseStr}`,
        pujaWindow: pujaStr,
        moonriseTime: moonriseStr,
        moonriseIso: moon.moonriseDate.toISOString(),
        paranaDescription: `Evening puja window ${pujaStr}; offer Chandra Arghya at Moonrise (${moonriseStr}).`,
        significance: 'Kartika Krishna Chaturthi Nirjala fast for spouse longevity',
      });
    }
    return results;
  }

  return results;
}


