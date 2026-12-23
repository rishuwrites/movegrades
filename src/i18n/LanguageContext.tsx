import React, { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'en' | 'hi';

const LANG_KEY = 'mg_lang_v1';

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const LangContext = createContext<LangContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'hi' : 'en');

  return (
    <LangContext.Provider value={{ lang, setLang, toggleLang }}>{children}</LangContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useLang(): LangContextValue {
  return useContext(LangContext);
}

export const UI_STRINGS = {
  en: {
    tagline: 'Every Move Graded. Instantly.',
    heroBadge: '100% Offline Stockfish 19 WASM • Zero Paywalls',
    heroTitleLead: 'Every Move Graded.',
    heroTitleGold: 'Instantly.',
    heroSubtitle:
      'Analyze your Chess.com, Lichess, or PGN games locally on your device. Uncover brilliancies, turn blunders into spaced-repetition drills, and export 9:16 review cards.',
    ctaImport: 'Import & Grade Game',
    ctaDownload: 'Get Android App',
    demoHeading: 'Try It Live — Paste a PGN & Get a Review',
    demoSubtitle:
      'Runs Stockfish 19 (depth 8) right in your browser. Zero uploads, zero sign-up needed.',
    demoHowLink: 'How scoring works →',
    demoBtn: 'Grade PGN Offline',
    demoReset: 'Reset Sample Game',
    featuresBadge: '100% Free & Local-First • GPL-3.0',
    featuresTitleLead: 'Everything You Need to Review Chess Games',
    featuresTitleGold: 'Offline',
    featuresSubtitle:
      'MoveGrades combines a bundled Stockfish 19 engine, transparent move grading, spaced repetition training, and clean exports — on Web and Android without forced logins or subscriptions.',
    howBadge: 'Transparent Methodology',
    howTitle: 'How MoveGrades Analyzes & Grades Moves',
    howSubtitle:
      'No black boxes or borrowed proprietary names. Here is the exact engine, maths, and set of limits behind every number shown in MoveGrades.',
    downloadBadge: 'Direct Android APK • No Play Store Required',
    downloadSubtitle:
      'Full offline Stockfish 19 (lite-single WASM) bundled inside the app. Analyze games on flights, trains, or tournaments with zero internet and zero subscriptions.',
    faqBadge: 'Frequently Asked Questions',
    faqTitle: 'FAQ',
    faqSubtitle:
      'Quick answers about offline analysis, accuracy maths, privacy, Android APK safety, and backups.',
    supportBadge: 'Help & Troubleshooting',
    supportTitle: 'Support',
    supportSubtitle:
      'Report bugs, request features, verify APK checksums, or troubleshoot offline Stockfish 19.',
    notFoundTitle: '404 — Square Not Found',
    notFoundBody: 'That route is not on the MoveGrades board. Jump back to a working page below.',
    backHome: 'Home',
    nav: {
      '/': 'Home',
      '/import': 'Import Games',
      '/analyze': 'Game Review',
      '/learn': 'Learn',
      '/mistakes': 'Blunder Bank',
      '/brilliants': 'Brilliant Bank',
      '/benchmark': 'Accuracy Benchmark',
      '/openings': 'Openings & Stats',
      '/play': 'Play Stockfish',
      '/editor': 'Board Editor',
      '/domination': 'Domination Arcade',
      '/features': 'Features',
      '/how-it-works': 'How It Works',
      '/download': 'Get Android App',
      '/faq': 'FAQ',
      '/support': 'Support',
      '/settings': 'Settings',
    } as Record<string, string>,
  },
  hi: {
    tagline: 'हर चाल का सटीक विश्लेषण। तुरंत।',
    heroBadge: '100% ऑफ़लाइन Stockfish 19 WASM • बिल्कुल मुफ़्त',
    heroTitleLead: 'हर चाल की ग्रेडिंग।',
    heroTitleGold: 'तुरंत।',
    heroSubtitle:
      'अपने Chess.com, Lichess या PGN गेम सीधे अपने डिवाइस पर बिना इंटरनेट के जाँचें। बेहतरीन चालें खोजें, गलतियों (Blunder) की प्रैक्टिस करें और 9:16 शेयर कार्ड बनाएँ।',
    ctaImport: 'गेम इम्पोर्ट करें',
    ctaDownload: 'Android ऐप डाउनलोड करें',
    demoHeading: 'लाइव आज़माएँ — PGN पेस्ट करें और रिव्यू पाएं',
    demoSubtitle:
      'आपके ब्राउज़र में ही Stockfish 19 (डेप्थ 8) चलता है। कोई अपलोड नहीं, कोई लॉगिन ज़रूरी नहीं।',
    demoHowLink: 'स्कोरिंग कैसे काम करती है →',
    demoBtn: 'ऑफ़लाइन PGN जाँचें',
    demoReset: 'सैंपल गेम रीसेट करें',
    featuresBadge: '100% मुफ़्त और लोकल-फ़र्स्ट • GPL-3.0',
    featuresTitleLead: 'शतरंज गेम विश्लेषण के लिए ज़रूरी सब कुछ',
    featuresTitleGold: 'ऑफ़लाइन',
    featuresSubtitle:
      'MoveGrades में Stockfish 19 इंजन, पारदर्शी चाल ग्रेडिंग, SM-2 प्रैक्टिस बैंक और आसान एक्सपोर्ट मिलता है — बिना किसी सब्सक्रिप्शन या ज़बरदस्ती लॉगिन के।',
    howBadge: 'पारदर्शी तरीका',
    howTitle: 'MoveGrades चालों का विश्लेषण और ग्रेडिंग कैसे करता है',
    howSubtitle:
      'कोई छुपा हुआ फ़ॉर्मूला नहीं। यहाँ हर स्कोर के पीछे का इंजन, गणित और उसकी सीमाएँ स्पष्ट बताई गई हैं।',
    downloadBadge: 'सीधा Android APK • बिना Play Store के',
    downloadSubtitle:
      'पूरा ऑफ़लाइन Stockfish 19 (lite-single WASM) ऐप के अंदर शामिल है। सफ़र, ट्रेन या टूर्नामेंट में बिना इंटरनेट के अपने गेम का विश्लेषण करें।',
    faqBadge: 'अक्सर पूछे जाने वाले सवाल',
    faqTitle: 'FAQ (सवाल-जवाब)',
    faqSubtitle:
      'ऑफ़लाइन विश्लेषण, एक्यूरेसी फ़ॉर्मूला, गोपनीयता, APK सुरक्षा और बैकअप से जुड़े त्वरित उत्तर।',
    supportBadge: 'मदद और सहायता',
    supportTitle: 'सपोर्ट',
    supportSubtitle:
      'बग रिपोर्ट करें, नए फ़ीचर सुझाएँ, APK SHA-256 चेकसम जाँचें या Stockfish 19 की समस्या हल करें।',
    notFoundTitle: '404 — यह पेज नहीं मिला',
    notFoundBody: 'यह पता MoveGrades पर मौजूद नहीं है। नीचे से किसी सही पेज पर जाएँ।',
    backHome: 'होम',
    nav: {
      '/': 'होम',
      '/import': 'गेम इम्पोर्ट',
      '/analyze': 'गेम रिव्यू',
      '/learn': 'सीखें',
      '/mistakes': 'ब्लंडर बैंक',
      '/brilliants': 'ब्रिलियंट बैंक',
      '/benchmark': 'एक्यूरेसी बेंचमार्क',
      '/openings': 'ओपनिंग्स और आँकड़े',
      '/play': 'Stockfish से खेलें',
      '/editor': 'बोर्ड एडिटर',
      '/domination': 'डॉमिनेशन आर्केड',
      '/features': 'फ़ीचर्स',
      '/how-it-works': 'यह कैसे काम करता है',
      '/download': 'Android ऐप',
      '/faq': 'FAQ',
      '/support': 'सपोर्ट',
      '/settings': 'सेटिंग्स',
    } as Record<string, string>,
  },
} as const;
