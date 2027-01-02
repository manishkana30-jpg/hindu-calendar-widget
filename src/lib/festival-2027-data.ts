import {
  LocationCoordinates,
  getLahiriAyanamsha,
  getJulianDay,
  getSunLongitude,
  normalizeDeg,
  calculateSunTimes,
  resolveTimezoneOffset,
  TITHIS,
  HINDU_MONTHS,
  getLunarMonthDetails,
} from './vedic-astronomy';
import { CANONICAL_DEFAULT_LOCATION } from './seo-city-helpers';
import {
  addCivilDays,
  formatInTimezone,
  formatShortDateInTimezone,
  formatTime12hInTimezone,
  getCanonicalNoonTimestamp,
  getCivilDateInTimezone,
  getCivilWeekdayIndex,
} from './date-utils';
import {
  TITHI_INDEX,
  findTithiBoundaries,
  getDailyAstronomyTimeline,
  getTithiOverlapWithWindow,
  signedDegDiff,
} from './tithi-transitions';
import { getVratUpcomingDates, VratDateEntry } from './vrat-data';

export type FestivalKalaRule =
  | 'Solar'
  | 'Pratah'
  | 'Purvahna'
  | 'Madhyahna'
  | 'Aparahna'
  | 'Pradosha'
  | 'Nishita'
  | 'Chandrodaya'
  | 'Ekadashi';

export interface Festival2027Definition {
  slug: string;
  name: string;
  shortName: string;
  hindiName: string;
  marathiName: string;
  gujaratiName: string;
  icon: string;
  category: 'Major Festival' | 'Ekadashi' | 'Navratri' | 'Pitru Paksha' | 'Jayanti';
  tithiIndex?: number; // 1..30 (ignored when isSolar or ekadashiMatch is set)
  amantaMonthIndex?: number; // 0=Chaitra..11=Phalguna
  kalaRule: FestivalKalaRule;
  isSolar?: boolean;
  ekadashiMatch?: string;
  afterFestivalSlug?: string; // e.g., Holi = next sunrise after Holika Dahan
  seoTitle: string; // <= 60 chars
  metaDescription: string; // 140-158 chars
  tagline: string;
  muhuratLabel: string;
  dharmaShastraRule: string;
  ritualSteps: string[];
  vratSlugLink?: string;
  faqs: Array<{ question: string; answer: string }>;
}

export interface Festival2027Occurrence {
  slug: string;
  name: string;
  shortName: string;
  hindiName: string;
  marathiName: string;
  gujaratiName: string;
  icon: string;
  category: string;
  isoDate: string;
  monthNumber: number;
  dayNumber: number;
  yearNumber: number;
  dateFormatted: string;
  weekday: string;
  paksha: string;
  tithiName: string;
  tithiBegins: string;
  tithiEnds: string;
  tithiBeginsIso: string;
  tithiEndsIso: string;
  sunrise: string;
  sunset: string;
  moonrise?: string;
  muhuratLabel: string;
  muhuratWindow: string;
  paranaTime?: string;
  amantaMonthName: string;
  purnimantaMonthName: string;
  dharmaShastraRule: string;
  ritualSteps: string[];
  tagline: string;
  vratSlugLink?: string;
  seoTitle: string;
  metaDescription: string;
  faqs: Array<{ question: string; answer: string }>;
  notes?: string;
}

const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const FESTIVAL_2027_DEFINITIONS: Festival2027Definition[] = [
  {
    slug: 'makar-sankranti',
    name: 'Makar Sankranti 2027',
    shortName: 'Makar Sankranti',
    hindiName: 'मकर संक्रान्ति',
    marathiName: 'मकर संक्रांत',
    gujaratiName: 'મકર સંક્રાંતિ',
    icon: '🪁',
    category: 'Major Festival',
    kalaRule: 'Solar',
    isSolar: true,
    seoTitle: 'Makar Sankranti 2027 Date, Punya Kaal & Snan Timing',
    metaDescription:
      'Check Makar Sankranti 2027 exact Sun transit into Makara Rashi, Punya Kaal, Maha Punya Kaal, sunrise, and Khichdi charity rules for your city.',
    tagline: 'Uttarayana Punya Kaal & Sun Ingress into Sidereal Makara (Capricorn)',
    muhuratLabel: 'Punya Kaal Muhurat',
    dharmaShastraRule:
      'Dharmasindhu states Makar Sankranti Punya Kaal lasts from Surya Sankranti until Sunset when ingress occurs during daylight, or from sunrise onward the next morning if ingress occurs at night.',
    ritualSteps: [
      'Perform holy river snan or sesame-infused bath during Maha Punya Kaal.',
      'Offer Arghya to Lord Surya with red flowers and copper vessel.',
      'Donate black sesame (til), jaggery, khichdi, and warm woolens.',
    ],
    faqs: [
      {
        question: 'When is Makar Sankranti in 2027?',
        answer:
          'Makar Sankranti 2027 is computed directly from the Sun crossing 270° Nirayana (Lahiri) longitude into Makara Rashi; see the city-specific Punya Kaal timing above.',
      },
      {
        question: 'What is the difference between Punya Kaal and Maha Punya Kaal?',
        answer:
          'Punya Kaal covers the broader auspicious daytime donation window, while Maha Punya Kaal is the prime initial 1 hour 45 minutes right around Sankranti or sunrise.',
      },
      {
        question: 'Does Uttarayana begin on Makar Sankranti?',
        answer:
          'Astrologically (Nirayana), Makar Sankranti marks Surya moving into Makara Rashi and the traditional Uttarayana festival season of harvest and charity.',
      },
    ],
  },
  {
    slug: 'vasant-panchami',
    name: 'Vasant Panchami 2027',
    shortName: 'Vasant Panchami',
    hindiName: 'बसंत पंचमी',
    marathiName: 'वसंत पंचमी',
    gujaratiName: 'વસંત પંચમી',
    icon: '🌼',
    category: 'Major Festival',
    tithiIndex: 5, // Shukla Panchami
    amantaMonthIndex: 10, // Magha
    kalaRule: 'Purvahna',
    seoTitle: 'Vasant Panchami 2027 Date & Saraswati Puja Muhurat',
    metaDescription:
      'Find Vasant Panchami 2027 exact Magha Shukla Panchami timings, Saraswati Puja Purvahna Muhurat, sunrise, and Vidyarambha rules by city.',
    tagline: 'Magha Shukla Panchami • Maa Saraswati Puja & Spring Awakening',
    muhuratLabel: 'Purvahna Saraswati Puja',
    dharmaShastraRule:
      'Nirnayasindhu specifies that Vasant Panchami is observed on the day when Magha Shukla Panchami prevails during Purvahna (forenoon/sunrise to midday).',
    ritualSteps: [
      'Wear yellow attire and worship Maa Saraswati on a yellow cloth altar.',
      'Place books, musical instruments, and pens near the deity for Vidyarambha.',
      'Offer kesar rice, yellow flowers, and chant Saraswati Vandana.',
    ],
    faqs: [
      {
        question: 'What is the best time for Saraswati Puja on Vasant Panchami 2027?',
        answer:
          'Purvahna Kaal (morning window between sunrise and midday while Shukla Panchami is active) is considered most auspicious for Saraswati Puja.',
      },
      {
        question: 'Why is Vasant Panchami called an Abujh Muhurat?',
        answer:
          'Vasant Panchami is revered as an all-auspicious Swatantra Siddha day for Vidyarambha, Aksharabhyasam, and new ventures.',
      },
      {
        question: 'Which lunar month is Vasant Panchami observed in?',
        answer:
          'Vasant Panchami always falls on Shukla Paksha Panchami of Magha Masa in both Purnimanta and Amanta calendars.',
      },
    ],
  },
  {
    slug: 'maha-shivaratri',
    name: 'Maha Shivaratri 2027',
    shortName: 'Maha Shivaratri',
    hindiName: 'महाशिवरात्रि',
    marathiName: 'महाशिवरात्री',
    gujaratiName: 'મહાશિવરાત્રિ',
    icon: '🔱',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.KRISHNA_CHATURDASHI,
    amantaMonthIndex: 10, // Magha in Amanta, Phalguna in Purnimanta
    kalaRule: 'Nishita',
    vratSlugLink: 'masik-shivaratri',
    seoTitle: 'Maha Shivaratri 2027 Date, Nishita Kaal & Char Prahar',
    metaDescription:
      'Exact Maha Shivaratri 2027 date, Nishita Kaal midnight puja Muhurat, Chaturdashi start/end times, and Char Prahar Rudrabhishek schedule.',
    tagline: 'Nishita Kaal Chaturdashi • Great Night of Lord Shiva',
    muhuratLabel: 'Nishita Kaal Puja',
    dharmaShastraRule:
      'Per Nirnayasindhu & Dharmasindhu, Maha Shivaratri MUST be observed on the night where Krishna Chaturdashi overlaps solar midnight (Nishita Kaal).',
    ritualSteps: [
      'Observe fasting with Shiva Smaranam and bathe Shivlinga with milk, curd, honey, ghee, and Gangajal.',
      'Offer Bilva leaves (Belpatra) and chant Om Namah Shivaya through Nishita Kaal.',
      'Perform Parana the next morning during Chaturdashi before Amavasya, or after sunrise.',
    ],
    faqs: [
      {
        question: 'When is Maha Shivaratri 2027?',
        answer:
          'Maha Shivaratri 2027 falls on the exact night when Phalguna (Purnimanta) / Magha (Amanta) Krishna Chaturdashi prevails at Nishita Kaal; see your city timing above.',
      },
      {
        question: 'What is Nishita Kaal on Maha Shivaratri?',
        answer:
          'Nishita Kaal is the 48-minute sacred midnight window centered halfway between local sunset and the next morning sunrise.',
      },
      {
        question: 'Why does Maha Shivaratri month name differ between North and West India?',
        answer:
          'In North India (Purnimanta), it falls in Phalguna Krishna Chaturdashi; in Maharashtra and Gujarat (Amanta), the same astronomical night belongs to Magha Krishna Chaturdashi.',
      },
    ],
  },
  {
    slug: 'holika-dahan',
    name: 'Holika Dahan 2027',
    shortName: 'Holika Dahan',
    hindiName: 'होलिका दहन',
    marathiName: 'होलिका दहन',
    gujaratiName: 'હોલિકા દહન',
    icon: '🔥',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.SHUKLA_PURNIMA,
    amantaMonthIndex: 11, // Phalguna
    kalaRule: 'Pradosha',
    vratSlugLink: 'purnima-vrat',
    seoTitle: 'Holika Dahan 2027 Date, Pradosh Muhurat & Bhadra Check',
    metaDescription:
      'Get exact Holika Dahan 2027 Phalguna Purnima date, Pradosh Kaal bonfire Muhurat, Bhadra avoidance guidelines, and city sunset timings.',
    tagline: 'Phalguna Purnima Pradosh Kaal • Sacred Bonfire & Prahlad Smaran',
    muhuratLabel: 'Pradosh Holika Muhurat',
    dharmaShastraRule:
      'Nirnayasindhu prescribes lighting Holika during Pradosh Kaal (after sunset) on Phalguna Purnima, strictly avoiding Bhadra (Vishti Karana) except Bhadra Puchha.',
    ritualSteps: [
      'Gather cow-dung cakes, sacred wood, new wheat stalks, and coconut for the pyre.',
      'Perform Holika Puja at dusk after Bhadra concludes, circumambulating 3 or 7 times.',
      'Roast new barley/wheat grains in the auspicious flame for family health.',
    ],
    faqs: [
      {
        question: 'When is Holika Dahan 2027?',
        answer:
          'Holika Dahan 2027 occurs on Phalguna Shukla Purnima evening during Pradosh Kaal after local sunset; see your city window above.',
      },
      {
        question: 'Why must Bhadra be checked before lighting Holika?',
        answer:
          'Vishti Karana (Bhadra) spans the first half of Shukla Purnima; scriptures forbid lighting Holika while Bhadra Mukha is active.',
      },
      {
        question: 'When is Rangwali Holi played relative to Holika Dahan?',
        answer:
          'Rangwali Holi (Dhulandi) is celebrated on the very next sunrise morning after Holika Dahan.',
      },
    ],
  },
  {
    slug: 'holi',
    name: 'Holi 2027 (Rangwali Holi)',
    shortName: 'Holi',
    hindiName: 'होली / धुलेंडी',
    marathiName: 'होळी / धूलिवंदन',
    gujaratiName: 'ધૂળેટી / હોળી',
    icon: '🎨',
    category: 'Major Festival',
    afterFestivalSlug: 'holika-dahan',
    kalaRule: 'Pratah',
    seoTitle: 'Holi 2027 Date (Dhulandi / Rangwali Holi) & Timings',
    metaDescription:
      'Check Holi 2027 (Rangwali Holi / Dhulandi) exact date after Holika Dahan, Chaitra Krishna Pratipada timings, and sunrise calculations.',
    tagline: 'Chaitra Krishna Pratipada • Festival of Colors & Brotherhood',
    muhuratLabel: 'Dhulandi Morning Window',
    dharmaShastraRule:
      'Dhulandi (Rangwali Holi) is celebrated the morning immediately following Holika Dahan as Chaitra Purnimanta begins.',
    ritualSteps: [
      'Offer Holika ashes and morning gulal to family deities before playing with natural colors.',
      'Apply Abir-Gulal to elders and seek blessings for harmony.',
    ],
    faqs: [
      {
        question: 'When is Holi (Dhulandi) in 2027?',
        answer:
          'Rangwali Holi (Dhulandi) in 2027 falls on the morning immediately following Phalguna Purnima Holika Dahan.',
      },
      {
        question: 'Why is Dhulandi called Chaitra Krishna Pratipada in North India?',
        answer:
          'Under the Purnimanta calendar, the new lunar month of Chaitra begins right after Phalguna Purnima ends.',
      },
      {
        question: 'Which colors are traditional for Holi?',
        answer:
          'Palash (Tesu) flower saffron, turmeric yellow, and herbal rose-petal gulal are the authentic Vedic colors.',
      },
    ],
  },
  {
    slug: 'chaitra-navratri',
    name: 'Chaitra Navratri 2027 & Gudi Padwa',
    shortName: 'Chaitra Navratri',
    hindiName: 'चैत्र नवरात्रि / गुड़ी पड़वा',
    marathiName: 'गुढीपाडवा / चैत्र नवरात्र',
    gujaratiName: 'ચૈત્ર નવરાત્રિ / ગુડી પડવો',
    icon: '🚩',
    category: 'Navratri',
    tithiIndex: TITHI_INDEX.SHUKLA_PRATIPADA,
    amantaMonthIndex: 0, // Chaitra
    kalaRule: 'Pratah',
    vratSlugLink: 'navratri',
    seoTitle: 'Chaitra Navratri & Gudi Padwa 2027 Date & Kalash Time',
    metaDescription:
      'Check Chaitra Navratri, Gudi Padwa, and Ugadi 2027 date, Ghatasthapana morning and Abhijit Muhurat, plus Hindu New Year Vikram Samvat 2084 details.',
    tagline: 'Chaitra Shukla Pratipada • Hindu New Year (Vikram Samvat 2084) & Ghatasthapana',
    muhuratLabel: 'Ghatasthapana Morning Window',
    dharmaShastraRule:
      'Ghatasthapana is performed on Udaya Chaitra Shukla Pratipada during the auspicious morning window (first third of daytime) or Abhijit Muhurat.',
    ritualSteps: [
      'Clean the home altar, raise the Gudi / Kalash with mango leaves and coconut.',
      'Recite Devi Mahatmya (Durga Saptashati) and begin nine days of Devi Sadhana.',
    ],
    faqs: [
      {
        question: 'When is Chaitra Navratri and Gudi Padwa in 2027?',
        answer:
          'Chaitra Navratri 2027 begins on Chaitra Shukla Pratipada Udaya Tithi, marking Vikram Samvat 2084; exact date and Ghatasthapana time are shown above.',
      },
      {
        question: 'What is the ideal time for Kalash Sthapana?',
        answer:
          'The morning Pratah window immediately after sunrise (or noon Abhijit Muhurat) on Shukla Pratipada is most auspicious.',
      },
      {
        question: 'Are Ugadi and Gudi Padwa on the same day?',
        answer:
          'Yes, Chaitra Shukla Pratipada Udaya Tithi celebrates Chaitra Navratri Ghatasthapana, Gudi Padwa in Maharashtra, and Ugadi in South India.',
      },
    ],
  },
  {
    slug: 'ram-navami',
    name: 'Ram Navami 2027',
    shortName: 'Ram Navami',
    hindiName: 'श्रीराम नवमी',
    marathiName: 'श्रीराम नवमी',
    gujaratiName: 'શ્રીરામ નવમી',
    icon: '🏹',
    category: 'Jayanti',
    tithiIndex: 9, // Shukla Navami
    amantaMonthIndex: 0, // Chaitra
    kalaRule: 'Madhyahna',
    seoTitle: 'Ram Navami 2027 Date & Madhyahna Puja Muhurat Time',
    metaDescription:
      'Find Ram Navami 2027 Chaitra Shukla Navami date, exact Madhyahna Lord Rama birth Muhurat, sunrise/sunset, and Vrat Parana timing.',
    tagline: 'Chaitra Shukla Navami Madhyahna Kaal • Shri Rama Janmotsav',
    muhuratLabel: 'Madhyahna Janma Muhurat',
    dharmaShastraRule:
      'Lord Shri Rama manifested at Madhyahna (midday) on Chaitra Shukla Navami; therefore Madhyahna-vyapini Navami takes precedence over pure sunrise.',
    ritualSteps: [
      'Fast till midday and recite Shri Ramcharitmanas or Aditya Hridaya Stotra.',
      'Perform Shri Rama Janmotsav Aarti at the exact Madhyahna midpoint shown above.',
    ],
    faqs: [
      {
        question: 'When is Ram Navami 2027 and what is the Puja time?',
        answer:
          'Ram Navami 2027 is governed by Chaitra Shukla Navami prevailing at local Madhyahna (midday); check the exact city Madhyahna Muhurat above.',
      },
      {
        question: 'Why is Ram Navami observed at noon instead of sunrise?',
        answer:
          'Valmiki Ramayana and Dharmashastra place Shri Rama’s incarnation at Abhijit/Madhyahna Kaal (midday), so midday Navami prevalence determines the festival day.',
      },
      {
        question: 'How long is Ram Navami Madhyahna Muhurat?',
        answer:
          'The central Madhyahna fifth of daylight typically spans around 2 hours 20 minutes centered on solar noon.',
      },
    ],
  },
  {
    slug: 'hanuman-jayanti',
    name: 'Hanuman Jayanti 2027',
    shortName: 'Hanuman Jayanti',
    hindiName: 'श्री हनुमान जयन्ती',
    marathiName: 'हनुमान जयंती',
    gujaratiName: 'હનુમાન જયંતિ',
    icon: '🚩',
    category: 'Jayanti',
    tithiIndex: TITHI_INDEX.SHUKLA_PURNIMA,
    amantaMonthIndex: 0, // Chaitra
    kalaRule: 'Pratah',
    vratSlugLink: 'purnima-vrat',
    seoTitle: 'Hanuman Jayanti 2027 Date, Chaitra Purnima Puja Time',
    metaDescription:
      'Check Hanuman Jayanti 2027 Chaitra Purnima exact date, morning Puja Muhurat, sunrise/sunset, and Sundarkand recitation timings.',
    tagline: 'Chaitra Shukla Purnima • Shri Hanuman Prakatyotsav',
    muhuratLabel: 'Pratah & Abhijit Puja',
    dharmaShastraRule:
      'Chaitra Shukla Purnima Udaya Tithi marks Hanuman Janmotsav across India with morning Sindoor-Chameli offerings and Sundarkand recitation.',
    ritualSteps: [
      'Take early bath at sunrise and apply orange Sindoor mixed with Jasmine (Chameli) oil.',
      'Recite Hanuman Chalisa, Bajrang Baan, and Sundarkand offering besan laddus and Tulsi.',
    ],
    faqs: [
      {
        question: 'When is Hanuman Jayanti celebrated in 2027?',
        answer:
          'Chaitra Purnima Hanuman Jayanti 2027 date and sunrise-adjusted Purnima timings are displayed above for your city.',
      },
      {
        question: 'Which mantra or path is best on Hanuman Jayanti?',
        answer:
          'Reciting Sundarkand or 11 / 108 paths of Shri Hanuman Chalisa during morning or Abhijit Muhurat is especially recommended.',
      },
      {
        question: 'Does Hanuman Jayanti fall on Purnima every year?',
        answer:
          'Yes, Chaitra Shukla Purnima is celebrated as Shri Hanuman Janmotsav across North, West, and Central India.',
      },
    ],
  },
  {
    slug: 'akshaya-tritiya',
    name: 'Akshaya Tritiya 2027',
    shortName: 'Akshaya Tritiya',
    hindiName: 'अक्षय तृतीया (आखा तीज)',
    marathiName: 'अक्षय्य तृतीया',
    gujaratiName: 'અક્ષય તૃતીયા (અખાત્રીજ)',
    icon: '🪙',
    category: 'Major Festival',
    tithiIndex: 3, // Shukla Tritiya
    amantaMonthIndex: 1, // Vaishakha
    kalaRule: 'Purvahna',
    seoTitle: 'Akshaya Tritiya 2027 Date, Gold Buying Muhurat & Timings',
    metaDescription:
      'Get Akshaya Tritiya 2027 Vaishakha Shukla Tritiya date, best gold buying Muhurat window, Parashurama Jayanti details, and Abujh Muhurat timings.',
    tagline: 'Vaishakha Shukla Tritiya • Eternal Prosperity & Abujh Swayam Siddha Muhurat',
    muhuratLabel: 'Purvahna Gold & Puja Window',
    dharmaShastraRule:
      'Nirnayasindhu holds Vaishakha Shukla Tritiya during Purvahna/Aparahna as Akshaya (imperishable) for charity, Vishnu Puja, Griha Pravesh, and gold acquisition.',
    ritualSteps: [
      'Perform morning Vishnu-Lakshmi Puja and fill earthen water pots (Jal-kumbha Daan) for travelers.',
      'Purchase gold/silver during the auspicious Purvahna window avoiding Rahu Kaal.',
    ],
    faqs: [
      {
        question: 'When is Akshaya Tritiya 2027?',
        answer:
          'Akshaya Tritiya 2027 occurs in Vaishakha Shukla Tritiya; the exact date and Purvahna gold buying window are calculated above.',
      },
      {
        question: 'Why do people buy gold on Akshaya Tritiya?',
        answer:
          'Any spiritual charity, sacred vow, or precious acquisition on Akshaya Tritiya is believed to never diminish ("Akshaya").',
      },
      {
        question: 'Do we need to check Muhurat for weddings on Akshaya Tritiya?',
        answer:
          'Akshaya Tritiya is one of the 3.5 Swayam Siddha (Abujh) Muhurats of the year, inherently auspicious without planetary dosha.',
      },
    ],
  },
  {
    slug: 'nirjala-ekadashi',
    name: 'Nirjala Ekadashi 2027',
    shortName: 'Nirjala Ekadashi',
    hindiName: 'निर्जला एकादशी',
    marathiName: 'निर्जला एकादशी',
    gujaratiName: 'નિર્જલા એકાદશી (ભીમ અગિયારસ)',
    icon: '🏺',
    category: 'Ekadashi',
    ekadashiMatch: 'Nirjala',
    kalaRule: 'Ekadashi',
    vratSlugLink: 'ekadashi-vrat',
    seoTitle: 'Nirjala Ekadashi 2027 Date, Parana Time & Fasting Rules',
    metaDescription:
      'Find Nirjala Ekadashi 2027 (Bhimseni Ekadashi) Jyeshtha Shukla Ekadashi date, Arunodaya Dashami Vedha verification, and exact Dwadashi Parana time.',
    tagline: 'Jyeshtha Shukla Ekadashi • Pandava Bhimseni Waterless Fast',
    muhuratLabel: 'Next-Day Dwadashi Parana',
    dharmaShastraRule:
      'Evaluated strictly by Arunodaya Dashami Vedha screening; breaking fast (Parana) occurs after Sunrise and after Hari Vasara ends on Jyeshtha Shukla Dwadashi.',
    ritualSteps: [
      'Observe strict waterless (Nirjala) or satvik fast from sunrise through Dwadashi Parana.',
      'Donate pitchers of cool water, hand fans, umbrellas, and fruits to passersby.',
    ],
    faqs: [
      {
        question: 'When is Nirjala Ekadashi in 2027?',
        answer:
          'Nirjala Ekadashi 2027 date and next-day Dwadashi Parana window are dynamically verified from our Arunodaya Ekadashi engine above.',
      },
      {
        question: 'When should Nirjala Ekadashi fast be broken (Parana)?',
        answer:
          'Break the fast strictly within the Dwadashi Parana window shown above, after drinking Tulsi-infused water first.',
      },
      {
        question: 'Why is Nirjala Ekadashi also called Bhimseni Ekadashi?',
        answer:
          'Sage Vyasa blessed Pandava Bhima that observing Nirjala Ekadashi once with full devotion yields the merit of all 24 Ekadashis.',
      },
    ],
  },
  {
    slug: 'devshayani-ekadashi',
    name: 'Devshayani Ekadashi 2027',
    shortName: 'Devshayani Ekadashi',
    hindiName: 'देवशयनी / आषाढ़ी एकादशी',
    marathiName: 'आषाढी एकादशी / देवशयनी',
    gujaratiName: 'દેવપોઢી એકાદશી 2027',
    icon: '🪷',
    category: 'Ekadashi',
    ekadashiMatch: 'Devshayani',
    kalaRule: 'Ekadashi',
    vratSlugLink: 'ekadashi-vrat',
    seoTitle: 'Devshayani (Ashadhi) Ekadashi 2027 Date & Parana Time',
    metaDescription:
      'Check Devshayani / Ashadhi Ekadashi 2027 date, Chaturmas commencement rules, and next-day Dwadashi Parana Muhurat by city.',
    tagline: 'Ashadha Shukla Ekadashi • Start of Sacred Chaturmas & Pandharpur Wari',
    muhuratLabel: 'Dwadashi Parana Window',
    dharmaShastraRule:
      'Marks the beginning of 4-month Chaturmas when Lord Narayana enters Yoganidra; dated via pure Arunodaya Ekadashi without Dashami Vedha.',
    ritualSteps: [
      'Offer Tulsi Dal, yellow flowers, and Panchamrit Snan to Shaligram / Shri Vitthala.',
      'Begin four months of Chaturmas spiritual study, chanting, and restraint.',
    ],
    faqs: [
      {
        question: 'When is Devshayani / Ashadhi Ekadashi 2027?',
        answer:
          'Devshayani Ekadashi 2027 date and next-day Parana window are shown in the calculation panel above.',
      },
      {
        question: 'What begins on Devshayani Ekadashi?',
        answer:
          'Chaturmas (four sacred months from Ashadha to Kartika) begins on Devshayani Ekadashi and ends on Devutthana / Prabodhini Ekadashi.',
      },
      {
        question: 'Are weddings performed after Devshayani Ekadashi?',
        answer:
          'Traditional Hindu weddings and Griha Pravesh pause during Chaturmas until Prabodhini Ekadashi in Kartika.',
      },
    ],
  },
  {
    slug: 'guru-purnima',
    name: 'Guru Purnima 2027',
    shortName: 'Guru Purnima',
    hindiName: 'गुरु पूर्णिमा / व्यास पूर्णिमा',
    marathiName: 'गुरुपौर्णिमा / व्यास पौर्णिमा',
    gujaratiName: 'ગુરુ પૂર્ણિમા 2027',
    icon: '🙏',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.SHUKLA_PURNIMA,
    amantaMonthIndex: 3, // Ashadha
    kalaRule: 'Pratah',
    vratSlugLink: 'purnima-vrat',
    seoTitle: 'Guru Purnima 2027 Date, Ashadha Purnima & Puja Timings',
    metaDescription:
      'Find Guru Purnima (Vyasa Purnima) 2027 exact Ashadha Shukla Purnima date, start and end times, Guru Paduka Puja rules, and Moonrise timings.',
    tagline: 'Ashadha Shukla Purnima • Maharshi Veda Vyasa Jayanti',
    muhuratLabel: 'Morning Guru Puja Window',
    dharmaShastraRule:
      'Ashadha Purnima Udaya Tithi celebrates Adi Guru Veda Vyasa and honors spiritual teachers; Satyavrata/Vrat observers check evening Purnima.',
    ritualSteps: [
      'Offer Guru Paduka Puja, yellow shawl, Dakshina, and fruits to your spiritual preceptor.',
      'Recite Guru Gita, Vishnu Sahasranama, and honor parents and teachers.',
    ],
    faqs: [
      {
        question: 'When is Guru Purnima in 2027?',
        answer:
          'Guru Purnima 2027 falls on Ashadha Shukla Purnima; exact sunrise, Purnima end time, and morning Puja Muhurat are displayed above.',
      },
      {
        question: 'Why is Guru Purnima called Vyasa Purnima?',
        answer:
          'It marks the birth anniversary of Maharshi Krishna Dvaipayana Veda Vyasa, who classified the four Vedas and authored the Mahabharata.',
      },
      {
        question: 'What is the best time for Guru Puja?',
        answer:
          'Morning hours immediately following sunrise through Abhijit Muhurat while Ashadha Purnima prevails are ideal.',
      },
    ],
  },
  {
    slug: 'raksha-bandhan',
    name: 'Raksha Bandhan 2027',
    shortName: 'Raksha Bandhan',
    hindiName: 'रक्षाबन्धन (राखी)',
    marathiName: 'रक्षाबंधन / नारळी पौर्णिमा',
    gujaratiName: 'રક્ષાબંધન / બળેવ 2027',
    icon: '🧵',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.SHUKLA_PURNIMA,
    amantaMonthIndex: 4, // Shravana
    kalaRule: 'Aparahna',
    vratSlugLink: 'purnima-vrat',
    seoTitle: 'Raksha Bandhan 2027 Date, Rakhi Aparahna Muhurat & Bhadra',
    metaDescription:
      'Exact Raksha Bandhan 2027 Shravana Purnima date, auspicious Aparahna Rakhi tying Muhurat without Bhadra, sunrise/sunset, and city timings.',
    tagline: 'Shravana Shukla Purnima Aparahna • Rakhi Bond & Shravani Upakarma',
    muhuratLabel: 'Aparahna Rakhi Muhurat',
    dharmaShastraRule:
      'Dharmasindhu prohibits tying Rakhi during Bhadra (first half of Shravana Purnima) and recommends Aparahna / Pradosh Kaal once Bhadra ends.',
    ritualSteps: [
      'Offer first Rakhi thread at the altar to Lord Ganesha, Shri Krishna, or Kuladevata.',
      'Perform Aarti, apply Tilak with Akshata, and tie Rakhi on brother’s right wrist during Bhadra-free Aparahna.',
    ],
    faqs: [
      {
        question: 'When is Raksha Bandhan 2027?',
        answer:
          'Raksha Bandhan 2027 occurs on Shravana Shukla Purnima; the exact Aparahna Rakhi window for your city is computed above.',
      },
      {
        question: 'Why must Bhadra Kaal be avoided while tying Rakhi?',
        answer:
          'Classical Panchang texts regard Vishti Karana (Bhadra) on Purnima morning as inauspicious for auspicious rituals like Rakhi.',
      },
      {
        question: 'Is Narali Purnima celebrated on the same day?',
        answer:
          'Yes, coastal communities in Maharashtra and Gujarat celebrate Narali Purnima and Shravani Upakarma on Shravana Purnima.',
      },
    ],
  },
  {
    slug: 'krishna-janmashtami',
    name: 'Krishna Janmashtami 2027',
    shortName: 'Janmashtami',
    hindiName: 'श्रीकृष्ण जन्माष्टमी',
    marathiName: 'श्रीकृष्ण जन्माष्टमी / गोकुळाष्टमी',
    gujaratiName: 'શ્રીકૃષ્ણ જન્માષ્ટમી 2027',
    icon: '🦚',
    category: 'Jayanti',
    tithiIndex: TITHI_INDEX.KRISHNA_ASHTAMI,
    amantaMonthIndex: 4, // Shravana in Amanta / Bhadrapada in Purnimanta
    kalaRule: 'Nishita',
    seoTitle: 'Krishna Janmashtami 2027 Date, Nishita Midnight Puja Time',
    metaDescription:
      'Check Krishna Janmashtami 2027 date, Nishita Kaal midnight birth Puja Muhurat, Rohini Nakshatra notes, and next-day Parana rules.',
    tagline: 'Nishita Kaal Ashtami • Shri Krishna Janmotsav Midnight Vigil',
    muhuratLabel: 'Nishita Midnight Puja',
    dharmaShastraRule:
      'Kalamadhava & Nirnayasindhu mandate Krishna Janmashtami on the night when Krishna Ashtami prevails during Nishita Kaal (solar midnight).',
    ritualSteps: [
      'Fast throughout Ashtami and decorate Bal Gopal cradle with peacock feathers and tulsi.',
      'Perform Panchamrit Abhishek and midnight Chhappan Bhog Aarti during Nishita Kaal.',
    ],
    faqs: [
      {
        question: 'When is Krishna Janmashtami in 2027?',
        answer:
          'Janmashtami 2027 is fixed by the night when Bhadrapada (Purnimanta) / Shravana (Amanta) Krishna Ashtami prevails at Nishita midnight.',
      },
      {
        question: 'Why does North India say Bhadrapada while Maharashtra/Gujarat say Shravana?',
        answer:
          'Krishna Paksha after Shravana Purnima belongs to Bhadrapada in the Purnimanta calendar and to Shravana in the Amanta calendar.',
      },
      {
        question: 'When should Janmashtami fast be broken?',
        answer:
          'Parana is performed after midnight Janma Aarti or the next morning after sunrise once Ashtami and Rohini conclude.',
      },
    ],
  },
  {
    slug: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi 2027',
    shortName: 'Ganesh Chaturthi',
    hindiName: 'गणेश चतुर्थी',
    marathiName: 'श्री गणेश चतुर्थी 2027',
    gujaratiName: 'ગણેશ ચતુર્થી 2027',
    icon: '🌺',
    category: 'Major Festival',
    tithiIndex: 4, // Shukla Chaturthi
    amantaMonthIndex: 5, // Bhadrapada
    kalaRule: 'Madhyahna',
    seoTitle: 'Ganesh Chaturthi 2027 Date & Madhyahna Murti Sthapana',
    metaDescription:
      'Find Ganesh Chaturthi 2027 Bhadrapada Shukla Chaturthi exact date, Madhyahna Ganesha Sthapana Puja Muhurat, and Moon-avoidance timing.',
    tagline: 'Bhadrapada Shukla Chaturthi • Madhyahna Ganesha Pratishtha',
    muhuratLabel: 'Madhyahna Sthapana Muhurat',
    dharmaShastraRule:
      'Dharmasindhu anchors Ganesha Sthapana strictly to Madhyahna Kaal (midday) on Bhadrapada Shukla Chaturthi; sighting the Moon on this evening is traditionally avoided.',
    ritualSteps: [
      'Bring eco-friendly clay Ganpati Murti and perform Pranapratishtha during Madhyahna Muhurat.',
      'Offer Durva grass blades, red hibiscus, and 21 Modaks.',
    ],
    faqs: [
      {
        question: 'When is Ganesh Chaturthi in 2027?',
        answer:
          'Ganesh Chaturthi 2027 occurs on Bhadrapada Shukla Chaturthi with Sthapana during the Madhyahna midday window shown above.',
      },
      {
        question: 'What time is Ganesh Murti Sthapana best?',
        answer:
          'The 2 hour 20 minute Madhyahna Kaal window around solar noon is scripturally supreme for Ganesha Sthapana.',
      },
      {
        question: 'Why should we avoid moon-sighting on Ganesh Chaturthi?',
        answer:
          'Puranic lore warns against Chaturthi Moon-sighting (Mithya Dosha); reading the Syamantaka story provides remedy if accidentally glimpsed.',
      },
    ],
  },
  {
    slug: 'pitru-paksha',
    name: 'Pitru Paksha & Sarva Pitru Amavasya 2027',
    shortName: 'Sarva Pitru Amavasya',
    hindiName: 'पितृ पक्ष / सर्वपितृ अमावस्या',
    marathiName: 'पितृपक्ष / सर्वपित्री अमावास्या',
    gujaratiName: 'પિતૃપક્ષ / સર્વપિતૃ અમાસ 2027',
    icon: '🌾',
    category: 'Pitru Paksha',
    tithiIndex: TITHI_INDEX.KRISHNA_AMAVASYA,
    amantaMonthIndex: 5, // Bhadrapada Amanta / Ashwina Purnimanta
    kalaRule: 'Aparahna',
    vratSlugLink: 'amavasya',
    seoTitle: 'Pitru Paksha 2027 Dates & Sarva Pitru Amavasya Timings',
    metaDescription:
      'Complete Pitru Paksha 2027 start and end dates, Mahalaya Shraddha Aparahna Kutap & Rohina Muhurat, and Sarva Pitru Amavasya Tarpana timings.',
    tagline: 'Bhadrapada Amanta / Ashwina Purnimanta • 16-Day Ancestral Shraddha',
    muhuratLabel: 'Aparahna Kutap Shraddha',
    dharmaShastraRule:
      'Dharmashastra places Shraddha, Tarpana, and Pinda Daan during Aparahna Kaal (Kutap and Rohina Muhurats) of Mahalaya Amavasya.',
    ritualSteps: [
      'Offer black sesame (til), Kusha grass, and water facing South for Pitru Tarpana.',
      'Feed Brahmins, cows, crows, and needy persons during Aparahna.',
    ],
    faqs: [
      {
        question: 'When does Pitru Paksha 2027 start and end?',
        answer:
          'Pitru Paksha 2027 runs for 16 lunar days starting from Bhadrapada Purnima / Pratipada and culminating on Sarva Pitru (Mahalaya) Amavasya shown above.',
      },
      {
        question: 'What is the best time for Pitru Tarpan and Shraddha?',
        answer:
          'Kutap Muhurat and Aparahna Kaal (late afternoon window calculated above) are the canonical Shraddha hours.',
      },
      {
        question: 'Why does Pitru Paksha immediately precede Sharad Navratri?',
        answer:
          'Honoring ancestors during Ashwina Krishna Paksha prepares the lineage with gratitude before welcoming Maa Durga on Shukla Pratipada.',
      },
    ],
  },
  {
    slug: 'sharad-navratri',
    name: 'Sharad Navratri 2027',
    shortName: 'Sharad Navratri',
    hindiName: 'शारदीय नवरात्रि घटस्थापना',
    marathiName: 'शारदीय नवरात्र घटस्थापना',
    gujaratiName: 'શારદીય નવરાત્રિ 2027',
    icon: '🪔',
    category: 'Navratri',
    tithiIndex: TITHI_INDEX.SHUKLA_PRATIPADA,
    amantaMonthIndex: 6, // Ashwina
    kalaRule: 'Pratah',
    vratSlugLink: 'navratri',
    seoTitle: 'Sharad Navratri 2027 Start Date & Ghatasthapana Time',
    metaDescription:
      'Find Sharad Navratri 2027 Ashwina Shukla Pratipada start date, Ghatasthapana morning and Abhijit Muhurat, Maha Ashtami, and Navami timings.',
    tagline: 'Ashwina Shukla Pratipada • Shardiya Navratri Ghatasthapana',
    muhuratLabel: 'Ghatasthapana Morning Window',
    dharmaShastraRule:
      'Kalash Sthapana occurs during the Pratah morning window on Ashwina Shukla Pratipada immediately following Sarva Pitru Amavasya.',
    ritualSteps: [
      'Sow sacred barley (Jau) in earthen pot, install Akhand Jyoti and Devi Kalash.',
      'Worship Maa Shailaputri on Day 1 and celebrate Garba, Dandiya, and Durga Puja.',
    ],
    faqs: [
      {
        question: 'When does Sharad Navratri 2027 start?',
        answer:
          'Sharad Navratri 2027 starts immediately the day after Sarva Pitru Amavasya on Ashwina Shukla Pratipada; exact date and Kalash window appear above.',
      },
      {
        question: 'What is the Shubh Muhurat for Kalash Sthapana?',
        answer:
          'Morning Pratah Kaal or midday Abhijit Muhurat on Pratipada free from Vaidhriti Yoga is preferred.',
      },
      {
        question: 'How many days after Pratipada is Dussehra?',
        answer:
          'Vijayadashami (Dussehra) falls on Ashwina Shukla Dashami, concluding the nine nights of Navratri.',
      },
    ],
  },
  {
    slug: 'dussehra',
    name: 'Dussehra (Vijayadashami) 2027',
    shortName: 'Dussehra',
    hindiName: 'विजयादशमी / दशहरा',
    marathiName: 'दसरा / विजयादशमी',
    gujaratiName: 'દશેરા / વિજયાદશમી 2027',
    icon: '🏹',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.SHUKLA_DASHAMI,
    amantaMonthIndex: 6, // Ashwina
    kalaRule: 'Aparahna',
    seoTitle: 'Dussehra 2027 Date, Vijayadashami Aparahna Muhurat',
    metaDescription:
      'Check Dussehra (Vijayadashami) 2027 Ashwina Shukla Dashami date, Aparahna Aparajita & Shami Puja Muhurat, and Ravana Dahan sunset timing.',
    tagline: 'Ashwina Shukla Dashami Aparahna • Victory of Dharma',
    muhuratLabel: 'Aparahna Vijay Muhurat',
    dharmaShastraRule:
      'Dharmasindhu stipulates that Vijayadashami must be observed on the day Ashwina Shukla Dashami prevails during Aparahna Kaal.',
    ritualSteps: [
      'Worship Maa Aparajita, sacred Shami leaves (sona/apata), and tools/books (Ayudha/Saraswati Puja).',
      'Perform Ravana Dahan at dusk celebrating Shri Rama’s victory over evil.',
    ],
    faqs: [
      {
        question: 'When is Dussehra / Vijayadashami in 2027?',
        answer:
          'Vijayadashami 2027 falls on Ashwina Shukla Dashami governing Aparahna Kaal; see your city’s exact Aparahna Muhurat above.',
      },
      {
        question: 'Why is Dussehra also considered a Sade Teen Muhurat?',
        answer:
          'In Maharashtra and West India, Vijayadashami is an Abujh Muhurat ideal for starting new education, businesses, vehicles, and gold purchases.',
      },
      {
        question: 'Why is Shami / Apta leaf exchanged on Dussehra?',
        answer:
          'Exchanging Shami leaves symbolizes sharing golden prosperity, humility, and victory of righteousness.',
      },
    ],
  },
  {
    slug: 'karwa-chauth',
    name: 'Karwa Chauth 2027',
    shortName: 'Karwa Chauth',
    hindiName: 'करवा चौथ',
    marathiName: 'करवा चौथ',
    gujaratiName: 'કરવા ચોથ 2027',
    icon: '🌕',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.KRISHNA_CHATURTHI,
    amantaMonthIndex: 6, // Ashwina in Amanta / Kartika in Purnimanta
    kalaRule: 'Chandrodaya',
    vratSlugLink: 'karwa-chauth',
    seoTitle: 'Karwa Chauth 2027 Date, Moonrise & Puja Timing',
    metaDescription:
      'Get exact Karwa Chauth 2027 date, evening Shiva-Gauri Puja Muhurat, and local Moonrise (Chandrodaya) time calculated for your city.',
    tagline: 'Chandrodaya Chaturthi • Nirjala Fast & Sacred Moon Arghya',
    muhuratLabel: 'Evening Puja & Moonrise',
    dharmaShastraRule:
      'Per Dharmasindhu, Karwa Chauth MUST be observed on the day Krishna Chaturthi prevails at local Moonrise (Chandrodaya).',
    ritualSteps: [
      'Take pre-dawn Sargi before sunrise and observe Nirjala fast till evening.',
      'Listen to Karwa Chauth Vrat Katha at dusk and break fast after Moonrise Arghya.',
    ],
    faqs: [
      {
        question: 'When is Karwa Chauth 2027 and what time is Moonrise?',
        answer:
          'Karwa Chauth 2027 date and your city’s exact local Moonrise (Chandrodaya) timestamp are calculated astronomically in the summary card above.',
      },
      {
        question: 'Why does Karwa Chauth Moonrise vary by 30+ minutes across India?',
        answer:
          'Moonrise occurs earlier in Eastern cities like Kolkata/Patna and later in Western cities like Mumbai/Ahmedabad/Jaipur due to longitude.',
      },
      {
        question: 'What lunar month is Karwa Chauth in North vs West India?',
        answer:
          'It falls on Kartika Krishna Chaturthi in North India (Purnimanta) and Ashwina Krishna Chaturthi in Maharashtra & Gujarat (Amanta).',
      },
    ],
  },
  {
    slug: 'dhanteras',
    name: 'Dhanteras 2027',
    shortName: 'Dhanteras',
    hindiName: 'धनतेरस / धनत्रयोदशी',
    marathiName: 'धनत्रयोदशी',
    gujaratiName: 'ધનતેરસ 2027',
    icon: '🪙',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.KRISHNA_TRAYODASHI,
    amantaMonthIndex: 6, // Ashwina Amanta / Kartika Purnimanta
    kalaRule: 'Pradosha',
    vratSlugLink: 'diwali',
    seoTitle: 'Dhanteras 2027 Date, Pradosh Kuber Puja & Buying Time',
    metaDescription:
      'Check Dhanteras (Dhanatrayodashi) 2027 date, evening Pradosh Kaal Dhanvantari & Kuber Puja Muhurat, Yam Deepdaan, and gold buying timings.',
    tagline: 'Pradosh Krishna Trayodashi • Dhanvantari Jayanti & Yam Deepdaan',
    muhuratLabel: 'Pradosh Kuber Puja',
    dharmaShastraRule:
      'Skanda Purana and Dharmasindhu designate Krishna Trayodashi prevailing in Pradosh Kaal (sunset + 2h24m) for Dhanvantari Puja and South-facing Yam Deepdaan.',
    ritualSteps: [
      'Purchase silver coins, gold, brass/copper utensils, or broom during auspicious windows.',
      'Light four-wick South-facing oil lamp outside home for Yam Deepdaan after sunset.',
    ],
    faqs: [
      {
        question: 'When is Dhanteras 2027?',
        answer:
          'Dhanteras 2027 falls on Krishna Trayodashi overlapping evening Pradosh Kaal; exact date and evening Puja window are shown above.',
      },
      {
        question: 'What is Yam Deepdaan on Dhanteras evening?',
        answer:
          'Lighting an earthen mustard-oil lamp outside the threshold facing South wards off untimely misfortune and invokes health from Lord Dhanvantari.',
      },
      {
        question: 'Why are metals purchased on Dhanteras?',
        answer:
          'Lord Dhanvantari emerged carrying Amrit Kalasha on Trayodashi, making sacred vessels and precious metals auspicious.',
      },
    ],
  },
  {
    slug: 'diwali',
    name: 'Diwali 2027 (Lakshmi Puja)',
    shortName: 'Diwali',
    hindiName: 'दीपावली / लक्ष्मी पूजा',
    marathiName: 'दिवाळी / लक्ष्मीपूजन',
    gujaratiName: 'દિવાળી / ચોપડા પૂજન 2027',
    icon: '🪔',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.KRISHNA_AMAVASYA,
    amantaMonthIndex: 6, // Ashwina Amanta / Kartika Purnimanta
    kalaRule: 'Pradosha',
    vratSlugLink: 'diwali',
    seoTitle: 'Diwali 2027 Date, Lakshmi Puja Pradosh Muhurat & Timings',
    metaDescription:
      'Exact Diwali 2027 Lakshmi Puja date, Pradosh Kaal Puja Muhurat, Amavasya start/end times, Chopda Pujan, and sunset timings for your city.',
    tagline: 'Amavasya Pradosh Kaal • Shri Mahalakshmi & Ganesha Puja',
    muhuratLabel: 'Pradosh Lakshmi Puja',
    dharmaShastraRule:
      'Per Nirnayasindhu & Dharmasindhu, Diwali Lakshmi Puja MUST be performed during Pradosh Kaal on the evening when Krishna Amavasya prevails after sunset.',
    ritualSteps: [
      'Clean business ledgers (Chopda Pujan), draw Swastik with Kumkum, and illuminate entrance with ghee diyas.',
      'Chant Shri Suktam and perform Lakshmi-Ganesha-Kuber Aarti in Pradosh Kaal.',
    ],
    faqs: [
      {
        question: 'When is Diwali 2027 celebrated?',
        answer:
          'Diwali 2027 Lakshmi Puja occurs on the exact evening when Kartika (Purnimanta) / Ashwina (Amanta) Amavasya overlaps Pradosh Kaal; verify your city timing above.',
      },
      {
        question: 'Why is Pradosh Kaal crucial for Diwali Lakshmi Puja?',
        answer:
          'Pradosh Kaal (sunset plus 2 hours 24 minutes) on Amavasya evening is the supreme Dharma Shastra window for invoking Maa Mahalakshmi.',
      },
      {
        question: 'Does Gujarati New Year (Bestu Varas) happen the day after Diwali?',
        answer:
          'Yes! Under the Gujarati Amanta calendar, Diwali concludes Ashwina Masa and the very next morning (Kartika Shukla Pratipada) begins Bestu Varas.',
      },
    ],
  },
  {
    slug: 'govardhan-puja',
    name: 'Govardhan Puja 2027 (Annakut)',
    shortName: 'Govardhan Puja',
    hindiName: 'गोवर्धन पूजा / अन्नकूट',
    marathiName: 'बलिप्रतिपदा / दिवाळी पाडवा',
    gujaratiName: 'બેસતું વર્ષ / ગોવર્ધન પૂજા 2027',
    icon: '🏔️',
    category: 'Major Festival',
    tithiIndex: TITHI_INDEX.SHUKLA_PRATIPADA,
    amantaMonthIndex: 7, // Kartika
    kalaRule: 'Pratah',
    seoTitle: 'Govardhan Puja 2027 Date, Annakut & Bestu Varas Time',
    metaDescription:
      'Find Govardhan Puja, Bali Pratipada (Diwali Padwa), and Gujarati New Year Bestu Varas 2027 Kartika Shukla Pratipada date and Puja timings.',
    tagline: 'Kartika Shukla Pratipada • Annakut, Padwa & Gujarati Bestu Varas',
    muhuratLabel: 'Pratah Govardhan & Padwa',
    dharmaShastraRule:
      'Observed on Udaya Kartika Shukla Pratipada honoring Giriraj Govardhan, Gau Puja, and King Bali (Bali Pratipada / Bestu Varas).',
    ritualSteps: [
      'Offer fresh 56-Bhog Annakut to Shri Krishna / Giriraj and decorate cows in morning.',
      'Exchange New Year greetings (Saal Mubarak / Diwali Padwa) during early sunrise hours.',
    ],
    faqs: [
      {
        question: 'When is Govardhan Puja / Diwali Padwa / Bestu Varas 2027?',
        answer:
          'Kartika Shukla Pratipada Udaya Tithi marks Govardhan Puja, Marathi Bali Pratipada, and Gujarati New Year Bestu Varas; check the exact date above.',
      },
      {
        question: 'Can Govardhan Puja fall two days after Diwali?',
        answer:
          'Occasionally if Amavasya extends well past sunrise the day after Diwali night, Pratipada Udaya Tithi shifts to the subsequent sunrise; our astronomical check captures that automatically.',
      },
      {
        question: 'What is Annakut?',
        answer:
          'Annakut ("Mountain of Food") is the thanksgiving offering of seasonal vegetables, grains, and sweets to Lord Krishna.',
      },
    ],
  },
  {
    slug: 'bhai-dooj',
    name: 'Bhai Dooj 2027',
    shortName: 'Bhai Dooj',
    hindiName: 'भाई दूज / यम द्वितीया',
    marathiName: 'भाऊबीज 2027',
    gujaratiName: 'ભાઈબીજ 2027',
    icon: '👫',
    category: 'Major Festival',
    tithiIndex: 2, // Shukla Dwitiya
    amantaMonthIndex: 7, // Kartika
    kalaRule: 'Aparahna',
    seoTitle: 'Bhai Dooj 2027 Date, Yama Dwitiya Aparahna Tilak Time',
    metaDescription:
      'Check Bhai Dooj (Bhau Beej / Yama Dwitiya) 2027 Kartika Shukla Dwitiya exact date, Aparahna Tilak Muhurat, and Dwitiya Tithi end time.',
    tagline: 'Kartika Shukla Dwitiya Aparahna • Yama Dwitiya Sibling Bond',
    muhuratLabel: 'Aparahna Tilak Muhurat',
    dharmaShastraRule:
      'Bhavishya Purana and Nirnayasindhu anchor Bhai Dooj Tilak strictly to Aparahna Kaal when Kartika Shukla Dwitiya prevails.',
    ritualSteps: [
      'Sister applies auspicious saffron-vermilion Tilak and performs Aarti facing East/North.',
      'Share festive meal honoring Yama and Yamuna’s sacred promise.',
    ],
    faqs: [
      {
        question: 'When is Bhai Dooj 2027 and what is the Tilak Muhurat?',
        answer:
          'Bhai Dooj 2027 is governed by Kartika Shukla Dwitiya prevailing during afternoon Aparahna Kaal; see your city’s Tilak window above.',
      },
      {
        question: 'Why is Bhai Dooj called Yama Dwitiya?',
        answer:
          'On this day Yamuna invited her brother Lord Yama for a loving meal, earning the boon of protection and longevity.',
      },
      {
        question: 'Which Tithi is Bhai Dooj?',
        answer:
          'Shukla Paksha Dwitiya of Kartika Masa in both Amanta and Purnimanta traditions.',
      },
    ],
  },
  {
    slug: 'devutthana-ekadashi',
    name: 'Devutthana Ekadashi 2027 (Tulsi Vivah)',
    shortName: 'Devutthana Ekadashi',
    hindiName: 'देवउठनी एकादशी / तुलसी विवाह',
    marathiName: 'कार्तिकी एकादशी / देवउठणी',
    gujaratiName: 'દેવઊઠી અગિયારસ 2027',
    icon: '🌿',
    category: 'Ekadashi',
    ekadashiMatch: 'Devutthana',
    kalaRule: 'Ekadashi',
    vratSlugLink: 'ekadashi-vrat',
    seoTitle: 'Devutthana (Prabodhini) Ekadashi 2027 Date & Parana',
    metaDescription:
      'Exact Devutthana / Kartiki / Prabodhini Ekadashi 2027 date, Chaturmas end & Tulsi Vivah rules, and next-day Dwadashi Parana Muhurat.',
    tagline: 'Kartika Shukla Ekadashi • End of Chaturmas & Tulsi Vivah Season',
    muhuratLabel: 'Next-Day Dwadashi Parana',
    dharmaShastraRule:
      'Kartika Shukla Ekadashi verified via Arunodaya Dashami Vedha rules marks Lord Vishnu awakening from Yoganidra, ending Chaturmas.',
    ritualSteps: [
      'Light lamps around Tulsi plant, perform Vishnu Prabodhan Puja, and welcome wedding season.',
      'Observe Dwadashi Parana in the morning window shown above.',
    ],
    faqs: [
      {
        question: 'When is Devutthana / Kartiki Ekadashi 2027?',
        answer:
          'Devutthana Ekadashi 2027 date and next-day Dwadashi Parana Muhurat are dynamically calculated above.',
      },
      {
        question: 'When is Tulsi Vivah performed?',
        answer:
          'Tulsi Vivah begins from Devutthana Ekadashi through Kartika Purnima, most commonly on Shukla Dwadashi evening.',
      },
      {
        question: 'What resumes after Devutthana Ekadashi?',
        answer:
          'Chaturmas ends, reopening auspicious Vedic dates for Vivah (weddings) and Griha Pravesh.',
      },
    ],
  },
  {
    slug: 'gita-jayanti',
    name: 'Gita Jayanti 2027 (Mokshada Ekadashi)',
    shortName: 'Gita Jayanti',
    hindiName: 'गीता जयन्ती / मोक्षदा एकादशी',
    marathiName: 'गीता जयंती / मोक्षदा एकादशी',
    gujaratiName: 'ગીતા જયંતી / મોક્ષદા એકાદશી 2027',
    icon: '📖',
    category: 'Ekadashi',
    ekadashiMatch: 'Mokshada',
    kalaRule: 'Ekadashi',
    vratSlugLink: 'ekadashi-vrat',
    seoTitle: 'Gita Jayanti 2027 Date (Mokshada Ekadashi) & Parana Time',
    metaDescription:
      'Get Gita Jayanti and Mokshada Ekadashi 2027 Margashirsha Shukla Ekadashi date, Parana Muhurat, and Shrimad Bhagavad Gita recitation timings.',
    tagline: 'Margashirsha Shukla Ekadashi • Advent of Shrimad Bhagavad Gita',
    muhuratLabel: 'Next-Day Dwadashi Parana',
    dharmaShastraRule:
      'Gita Jayanti coincides with Margashirsha Shukla Mokshada Ekadashi, marking the divine discourse of Bhagavad Gita by Lord Krishna to Arjuna.',
    ritualSteps: [
      'Recite all 18 chapters (or key Moksha Sannyasa verses) of Shrimad Bhagavad Gita.',
      'Observe Mokshada Ekadashi fast and break it during Dwadashi Parana.',
    ],
    faqs: [
      {
        question: 'When is Gita Jayanti in 2027?',
        answer:
          'Gita Jayanti 2027 coincides with Margashirsha Shukla Ekadashi (Mokshada Ekadashi); see the verified date and Parana timing above.',
      },
      {
        question: 'Why are Gita Jayanti and Mokshada Ekadashi on the same day?',
        answer:
          'Scriptures record that Lord Krishna spoke the Bhagavad Gita on the battlefield of Kurukshetra on Margashirsha Shukla Ekadashi.',
      },
      {
        question: 'When is Mokshada Ekadashi Parana in 2027?',
        answer:
          'The next morning Dwadashi Parana window excluding Hari Vasara is displayed in the calculation card above.',
      },
    ],
  },
];

import { getBoundedCache, setBoundedCache } from './cache-utils';

const festival2027Cache = new Map<string, Festival2027Occurrence[]>();

function getSiderealSunDeg(ms: number): number {
  const jd = getJulianDay(new Date(ms));
  return normalizeDeg(getSunLongitude(jd) - getLahiriAyanamsha(jd));
}

/**
 * Finds exact UTC timestamp when Nirayana Sun longitude crosses 270.0 degrees (Makara Sankranti) in a given year.
 */
function findMakarSankrantiInstant(year: number): Date {
  const startMs = Date.UTC(year, 0, 12, 0, 0, 0);
  const endMs = Date.UTC(year, 0, 17, 0, 0, 0);
  const stepMs = 6 * 3600 * 1000;

  let lo = startMs;
  let hi = startMs + stepMs;

  for (let ms = startMs; ms < endMs; ms += stepMs) {
    const d1 = signedDegDiff(getSiderealSunDeg(ms), 270);
    const d2 = signedDegDiff(getSiderealSunDeg(ms + stepMs), 270);
    if (d1 <= 0 && d2 >= 0) {
      lo = ms;
      hi = ms + stepMs;
      break;
    }
  }

  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const diff = signedDegDiff(getSiderealSunDeg(mid), 270);
    if (diff < 0) lo = mid;
    else hi = mid;
  }

  return new Date((lo + hi) / 2);
}

/**
 * Resolves city-specific festival dates, Tithi spans, and local Puja/Parana/Moonrise windows for all 25 festivals in 2027.
 */
export function computeAll2027Festivals(
  location: LocationCoordinates = CANONICAL_DEFAULT_LOCATION
): Festival2027Occurrence[] {
  const cacheKey = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)},${
    location.ianaTimezone || 'Asia/Kolkata'
  }`;
  const cached = getBoundedCache(festival2027Cache, cacheKey);
  if (cached) return cached;

  const tzName = location.ianaTimezone || 'Asia/Kolkata';
  const timeline = getDailyAstronomyTimeline(2027, 13, location);
  const byIso = new Map(timeline.map((r) => [r.civil.isoDate, r]));
  const ekadashis = getVratUpcomingDates('ekadashi-vrat', location, {
    startYear: 2027,
    monthsCount: 12,
  });

  const resolvedMap = new Map<string, Festival2027Occurrence>();

  const buildStandardRecord = (
    def: Festival2027Definition,
    isoDate: string,
    extra?: { muhuratWindow?: string; paranaTime?: string; notes?: string; moonriseStr?: string }
  ): Festival2027Occurrence => {
    const rec = byIso.get(isoDate) || timeline[0];
    const [y, m, d] = isoDate.split('-').map(Number);
    const noonDate = getCanonicalNoonTimestamp(rec.civil, tzName, resolveTimezoneOffset(new Date(rec.noonTs), location));
    const tIdx = def.tithiIndex || rec.sunriseTithi;
    const bounds = findTithiBoundaries(tIdx, rec.noonTs);
    const tObj = TITHIS[(tIdx - 1) % 30];
    const tzOffset = resolveTimezoneOffset(noonDate, location);
    const sunTimes = calculateSunTimes(noonDate, location.latitude, location.longitude, tzOffset, location.elevation ?? 0, tzName);
    const probeMs =
      tIdx <= 3
        ? noonDate.getTime() + 6 * 86400_000
        : tIdx >= 28
        ? noonDate.getTime() - 6 * 86400_000
        : noonDate.getTime();
    const tithiMonthInfo = def.isSolar ? null : getLunarMonthDetails(new Date(probeMs));
    const resolvedAmantaMonth = tithiMonthInfo && !tithiMonthInfo.isAdhika ? tithiMonthInfo.amantaMonth : rec.amantaMonthName;
    const resolvedPurnimantaMonth = tithiMonthInfo && !tithiMonthInfo.isAdhika ? tithiMonthInfo.purnimantaMonth : rec.purnimantaMonthName;

    const srMs = rec.sunrise.getTime();
    const ssMs = rec.sunset.getTime();
    const srStr = formatTime12hInTimezone(sunTimes.sunriseDate, tzName);
    const ssStr = formatTime12hInTimezone(sunTimes.sunsetDate, tzName);
    let defaultWindow = `${srStr} – ${ssStr}`;
    if (def.kalaRule === 'Pratah') {
      const pratahEnd = new Date(srMs + Math.round((ssMs - srMs) * 0.25));
      defaultWindow = `${srStr} – ${formatTime12hInTimezone(pratahEnd, tzName)}`;
    } else if (def.kalaRule === 'Purvahna') {
      const purvahnaEnd = new Date(srMs + Math.round((ssMs - srMs) * 0.4));
      defaultWindow = `${srStr} – ${formatTime12hInTimezone(purvahnaEnd, tzName)}`;
    } else if (def.kalaRule === 'Madhyahna') {
      const madhStart = new Date(srMs + Math.round((ssMs - srMs) * 0.4));
      defaultWindow = `${formatTime12hInTimezone(madhStart, tzName)} – ${formatTime12hInTimezone(rec.madhyahnaEnd, tzName)}`;
    } else if (def.kalaRule === 'Aparahna') {
      defaultWindow = `${formatTime12hInTimezone(rec.aparahnaStart, tzName)} – ${formatTime12hInTimezone(rec.aparahnaEnd, tzName)}`;
    } else if (def.kalaRule === 'Pradosha') {
      defaultWindow = `${formatTime12hInTimezone(rec.pradoshaStart, tzName)} – ${formatTime12hInTimezone(rec.pradoshaEnd, tzName)}`;
    } else if (def.kalaRule === 'Nishita') {
      defaultWindow = `${formatTime12hInTimezone(rec.nishitaStart, tzName)} – ${formatTime12hInTimezone(rec.nishitaEnd, tzName)}`;
    }

    const moon = rec.getMoonTimes();
    const moonriseStr = extra?.moonriseStr || (moon.moonriseDate ? formatTime12hInTimezone(moon.moonriseDate, tzName) : undefined);

    return {
      slug: def.slug,
      name: def.name,
      shortName: def.shortName,
      hindiName: def.hindiName,
      marathiName: def.marathiName,
      gujaratiName: def.gujaratiName,
      icon: def.icon,
      category: def.category,
      isoDate,
      monthNumber: m,
      dayNumber: d,
      yearNumber: y,
      dateFormatted: formatInTimezone(noonDate, tzName, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      weekday: WEEKDAYS_EN[getCivilWeekdayIndex(rec.civil)],
      paksha: tObj ? `${tObj.paksha} Paksha` : 'Shukla Paksha',
      tithiName: tObj ? `${tObj.paksha} ${tObj.pureName}` : 'Tithi',
      tithiBegins: formatShortDateInTimezone(bounds.begins, tzName),
      tithiEnds: formatShortDateInTimezone(bounds.ends, tzName),
      tithiBeginsIso: bounds.begins.toISOString(),
      tithiEndsIso: bounds.ends.toISOString(),
      sunrise: srStr,
      sunset: ssStr,
      moonrise: moonriseStr,
      muhuratLabel: def.muhuratLabel,
      muhuratWindow: extra?.muhuratWindow || defaultWindow,
      paranaTime: extra?.paranaTime,
      amantaMonthName: resolvedAmantaMonth,
      purnimantaMonthName: resolvedPurnimantaMonth,
      dharmaShastraRule: def.dharmaShastraRule,
      ritualSteps: def.ritualSteps,
      tagline: def.tagline,
      vratSlugLink: def.vratSlugLink,
      seoTitle: def.seoTitle,
      metaDescription: def.metaDescription,
      faqs: def.faqs,
      notes: extra?.notes,
    };
  };

  for (const def of FESTIVAL_2027_DEFINITIONS) {
    if (def.isSolar) {
      const sankranti = findMakarSankrantiInstant(2027);
      const civilSankranti = getCivilDateInTimezone(sankranti, tzName);
      const rec = byIso.get(civilSankranti.isoDate) || timeline[13];
      // Dharmasindhu: if Sankranti occurs before sunset on that day, observe that day; if after sunset/night, next day
      const obsRec = sankranti.getTime() <= rec.sunset.getTime() ? rec : (byIso.get(addCivilDays(civilSankranti.isoDate, 1).isoDate) || rec);
      const punyaStart = new Date(Math.max(obsRec.sunrise.getTime(), sankranti.getTime()));
      const punyaEnd = obsRec.sunset;
      const sankrantiLabel = formatTime12hInTimezone(sankranti, tzName);
      const windowStr = `${formatTime12hInTimezone(punyaStart, tzName)} – ${formatTime12hInTimezone(punyaEnd, tzName)}`;
      resolvedMap.set(
        def.slug,
        buildStandardRecord(def, obsRec.civil.isoDate, {
          muhuratWindow: windowStr,
          notes: `Surya Makara Sankranti moment: ${formatShortDateInTimezone(sankranti, tzName)} (${sankrantiLabel})`,
        })
      );
      continue;
    }

    if (def.ekadashiMatch) {
      const match: VratDateEntry | undefined = ekadashis.find((e) =>
        e.name.toLowerCase().includes(def.ekadashiMatch!.toLowerCase())
      );
      if (match) {
        resolvedMap.set(
          def.slug,
          buildStandardRecord(def, match.isoDate, {
            muhuratWindow: match.paranaTime,
            paranaTime: match.paranaTime,
            notes: match.paranaDescription,
          })
        );
      }
      continue;
    }

    if (def.afterFestivalSlug) {
      // Defer until base festival (e.g. Holika Dahan) is resolved
      continue;
    }

    // Standard Tithi + Month + Kala matching strictly in Nija month of 2027
    // Check both sunrise month and solar-noon/evening month to capture Tithis starting mid-morning (e.g. Sep 30, 2027 Sharad Pratipada)
    const targetTithi = def.tithiIndex!;
    const targetMonth = def.amantaMonthIndex!;
    const targetMonthName = HINDU_MONTHS[targetMonth];
    const candidates = timeline.filter((rec) => {
      if (rec.civil.year !== 2027 || rec.isAdhika) return false;
      if (rec.amantaMonthIndex === targetMonth) return true;
      // Near New Moon boundaries, evaluate the lunation 6 days into the Paksha to avoid New Moon self-bracketing
      const noonMs = typeof rec.noonTs === 'number' ? rec.noonTs : rec.noonTs.getTime();
      const probeMs =
        targetTithi <= 3
          ? noonMs + 6 * 86400_000
          : targetTithi >= 28
          ? noonMs - 6 * 86400_000
          : noonMs;
      const probeLunar = getLunarMonthDetails(new Date(probeMs));
      return !probeLunar.isAdhika && probeLunar.amantaMonth === targetMonthName;
    });

    let chosenIso: string | null = null;
    let bestScore = -1;
    let chosenMoonStr: string | undefined;

    for (const rec of candidates) {
      const srMs = rec.sunrise.getTime();
      const ssMs = rec.sunset.getTime();
      let winStart: Date = rec.sunrise;
      let winEnd: Date = rec.sunset;
      if (def.kalaRule === 'Pratah') {
        winEnd = new Date(srMs + Math.round((ssMs - srMs) * 0.25));
      } else if (def.kalaRule === 'Purvahna') {
        winEnd = new Date(srMs + Math.round((ssMs - srMs) * 0.4));
      } else if (def.kalaRule === 'Madhyahna') {
        winStart = new Date(srMs + Math.round((ssMs - srMs) * 0.4));
        winEnd = rec.madhyahnaEnd;
      } else if (def.kalaRule === 'Aparahna') {
        winStart = rec.aparahnaStart;
        winEnd = rec.aparahnaEnd;
      } else if (def.kalaRule === 'Pradosha') {
        winStart = rec.pradoshaStart;
        winEnd = rec.pradoshaEnd;
      } else if (def.kalaRule === 'Nishita') {
        winStart = rec.nishitaStart;
        winEnd = rec.nishitaEnd;
      } else if (def.kalaRule === 'Chandrodaya') {
        const moon = rec.getMoonTimes();
        if (moon.moonriseDate) {
          const mrMs = moon.moonriseDate.getTime();
          const ov = getTithiOverlapWithWindow(
            targetTithi,
            new Date(mrMs - 10 * 60_000),
            new Date(mrMs + 10 * 60_000)
          );
          if (ov.overlaps && ov.overlapMinutes > bestScore) {
            bestScore = ov.overlapMinutes;
            chosenIso = rec.civil.isoDate;
            chosenMoonStr = formatTime12hInTimezone(moon.moonriseDate, tzName);
          }
        }
        continue;
      }

      const ov = getTithiOverlapWithWindow(targetTithi, winStart, winEnd);
      if (ov.overlaps) {
        const score = ov.overlapMinutes;
        if (score > bestScore) {
          bestScore = score;
          chosenIso = rec.civil.isoDate;
        }
      }
    }

    // Fallback to full-day / Udaya overlap (handles Kshaya Pratipada starting mid-morning after Amavasya)
    if (!chosenIso) {
      for (const rec of candidates) {
        const ovFull = getTithiOverlapWithWindow(targetTithi, rec.sunrise, rec.sunset);
        if (ovFull.overlaps && ovFull.overlapMinutes > bestScore) {
          bestScore = ovFull.overlapMinutes;
          chosenIso = rec.civil.isoDate;
        }
      }
    }

    if (chosenIso) {
      const chosenRec = byIso.get(chosenIso)!;
      const b = findTithiBoundaries(targetTithi, chosenRec.noonTs);
      let customWindow: string | undefined;
      let notes: string | undefined;

      if (def.slug === 'pitru-paksha') {
        notes = `Pitru Paksha spans 16 days starting ${addCivilDays(chosenIso, -15).isoDate} through Sarva Pitru Amavasya (${chosenIso}).`;
      } else if (def.kalaRule === 'Chandrodaya' && chosenMoonStr) {
        notes = `Local Moonrise (Chandrodaya): ${chosenMoonStr}`;
        customWindow = `Moonrise at ${chosenMoonStr}`;
      } else if (def.kalaRule === 'Pratah' && b.begins.getTime() > chosenRec.sunrise.getTime()) {
        // Pratipada begins after sunrise (e.g. Amavasya ends at 08:07 AM): Abhijit / daytime Ghatasthapana
        const abhStart = new Date(
          chosenRec.sunrise.getTime() +
            Math.round((chosenRec.sunset.getTime() - chosenRec.sunrise.getTime()) * 0.4667)
        );
        const abhEnd = new Date(
          chosenRec.sunrise.getTime() +
            Math.round((chosenRec.sunset.getTime() - chosenRec.sunrise.getTime()) * 0.5333)
        );
        customWindow = `${formatTime12hInTimezone(b.begins, tzName)} – ${formatTime12hInTimezone(abhEnd, tzName)}`;
        notes = `Shukla Pratipada begins at ${formatTime12hInTimezone(b.begins, tzName)} after Amavasya ends; Abhijit Ghatasthapana Muhurat: ${formatTime12hInTimezone(abhStart, tzName)} – ${formatTime12hInTimezone(abhEnd, tzName)}.`;
      } else if (def.slug === 'krishna-janmashtami') {
        const nextIso = addCivilDays(chosenIso, 1).isoDate;
        notes = `Smarta Nishita Midnight Puja occurs on the night of ${chosenIso} (post-midnight ${formatTime12hInTimezone(chosenRec.nishitaStart, tzName)} – ${formatTime12hInTimezone(chosenRec.nishitaEnd, tzName)}, ${nextIso}); Vaishnava Udaya observance is ${nextIso}.`;
      }

      resolvedMap.set(
        def.slug,
        buildStandardRecord(def, chosenIso, {
          muhuratWindow: customWindow,
          moonriseStr: chosenMoonStr,
          notes,
        })
      );
    }
  }

  // Second pass: relative festivals (e.g. Holi = morning after Holika Dahan)
  for (const def of FESTIVAL_2027_DEFINITIONS) {
    if (def.afterFestivalSlug) {
      const anchor = resolvedMap.get(def.afterFestivalSlug);
      if (anchor) {
        const nextIso = addCivilDays(anchor.isoDate, 1).isoDate;
        resolvedMap.set(
          def.slug,
          buildStandardRecord(
            { ...def, tithiIndex: TITHI_INDEX.KRISHNA_PRATIPADA },
            nextIso
          )
        );
      }
    }
  }

  const result = Array.from(resolvedMap.values()).sort((a, b) =>
    a.isoDate.localeCompare(b.isoDate)
  );
  return setBoundedCache(festival2027Cache, cacheKey, result, 48);
}

export function getFestival2027BySlug(
  slug: string,
  location: LocationCoordinates = CANONICAL_DEFAULT_LOCATION
): Festival2027Occurrence | undefined {
  return computeAll2027Festivals(location).find((f) => f.slug === slug);
}

export interface Calendar2027EventItem {
  id: string;
  isoDate: string;
  dayNumber: number;
  weekdayShort: string;
  name: string;
  hindiName: string;
  tithiName: string;
  timingLabel: string;
  kind: 'festival' | 'ekadashi' | 'pradosh' | 'purnima' | 'amavasya' | 'sankashti' | 'shivaratri';
  href: string;
  icon: string;
}

export interface Calendar2027MonthGroup {
  monthNumber: number;
  monthName: string;
  hindiMonthHint: string;
  items: Calendar2027EventItem[];
}

const GREGORIAN_MONTHS_2027 = [
  { name: 'January', hint: 'Pausha – Magha' },
  { name: 'February', hint: 'Magha – Phalguna' },
  { name: 'March', hint: 'Phalguna – Chaitra' },
  { name: 'April', hint: 'Chaitra – Vaishakha' },
  { name: 'May', hint: 'Vaishakha – Jyeshtha' },
  { name: 'June', hint: 'Jyeshtha – Ashadha' },
  { name: 'July', hint: 'Ashadha – Shravana' },
  { name: 'August', hint: 'Shravana – Bhadrapada' },
  { name: 'September', hint: 'Bhadrapada – Ashwina' },
  { name: 'October', hint: 'Ashwina – Kartika' },
  { name: 'November', hint: 'Kartika – Margashirsha' },
  { name: 'December', hint: 'Margashirsha – Pausha' },
];

/**
 * Builds complete 12-month Hindu Calendar 2027 combining major festivals and recurring monthly Vrats.
 */
export function computeHinduCalendar2027Months(
  location: LocationCoordinates = CANONICAL_DEFAULT_LOCATION
): Calendar2027MonthGroup[] {
  const festivals = computeAll2027Festivals(location);
  const ekadashis = getVratUpcomingDates('ekadashi-vrat', location, { startYear: 2027, monthsCount: 12 });
  const pradosh = getVratUpcomingDates('pradosh-vrat', location, { startYear: 2027, monthsCount: 12 });
  const purnima = getVratUpcomingDates('purnima-vrat', location, { startYear: 2027, monthsCount: 12 });
  const amavasya = getVratUpcomingDates('amavasya', location, { startYear: 2027, monthsCount: 12 });
  const sankashti = getVratUpcomingDates('sankashti-chaturthi', location, { startYear: 2027, monthsCount: 12 });
  const shivaratri = getVratUpcomingDates('masik-shivaratri', location, { startYear: 2027, monthsCount: 12 });

  const allItems: Calendar2027EventItem[] = [];

  for (const f of festivals) {
    allItems.push({
      id: `fest-${f.slug}`,
      isoDate: f.isoDate,
      dayNumber: f.dayNumber,
      weekdayShort: f.weekday.slice(0, 3),
      name: f.shortName,
      hindiName: f.hindiName,
      tithiName: f.tithiName,
      timingLabel: f.paranaTime ? `Parana: ${f.paranaTime}` : `${f.muhuratLabel}: ${f.muhuratWindow}`,
      kind: f.category === 'Ekadashi' ? 'ekadashi' : 'festival',
      href: `/festival/${f.slug}`,
      icon: f.icon,
    });
  }

  const pushVratList = (
    entries: VratDateEntry[],
    kind: Calendar2027EventItem['kind'],
    slug: string,
    icon: string
  ) => {
    for (const e of entries) {
      if (!e.isoDate.startsWith('2027-')) continue;
      // Avoid duplicating Ekadashis already represented with dedicated festival pages on the same date
      if (
        kind === 'ekadashi' &&
        festivals.some((f) => f.category === 'Ekadashi' && f.isoDate === e.isoDate)
      ) {
        continue;
      }
      allItems.push({
        id: `${kind}-${e.isoDate}-${e.name}`,
        isoDate: e.isoDate,
        dayNumber: e.dayNumber,
        weekdayShort: e.weekdayShort,
        name: e.name.replace(/\s*\(2027\)/g, ''),
        hindiName: e.tithiName,
        tithiName: e.tithiName,
        timingLabel: e.paranaTime || `Ends: ${e.tithiEnds}`,
        kind,
        href: `/vrat/${slug}`,
        icon,
      });
    }
  };

  pushVratList(ekadashis, 'ekadashi', 'ekadashi-vrat', '✨');
  pushVratList(pradosh, 'pradosh', 'pradosh-vrat', '🔱');
  pushVratList(purnima, 'purnima', 'purnima-vrat', '🌕');
  pushVratList(amavasya, 'amavasya', 'amavasya', '🌑');
  pushVratList(sankashti, 'sankashti', 'sankashti-chaturthi', '🌺');
  pushVratList(shivaratri, 'shivaratri', 'masik-shivaratri', '🕉️');

  return GREGORIAN_MONTHS_2027.map((meta, idx) => {
    const monthNumber = idx + 1;
    const prefix = `2027-${String(monthNumber).padStart(2, '0')}-`;
    const items = allItems
      .filter((item) => item.isoDate.startsWith(prefix))
      .sort((a, b) => a.isoDate.localeCompare(b.isoDate));

    return {
      monthNumber,
      monthName: meta.name,
      hindiMonthHint: meta.hint,
      items,
    };
  });
}
