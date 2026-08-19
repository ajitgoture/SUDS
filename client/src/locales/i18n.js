import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      "app_name": "SUDS",
      "tagline": "Connecting Surplus to Need — In Real Time.",
      "hero_title": "Donate What You Can. Save Who You Can.",
      "hero_subtitle": "A real-time platform connecting surplus resources and blood donors with people who need them.",
      "donate_now": "Donate Now",
      "request_help": "Request Help",
      "find_blood": "Find Blood",
      "dashboard": "Dashboard",
      "food": "Food",
      "clothes": "Clothes",
      "blood": "Blood",
      "chat": "Chat",
      "tracking": "Live Tracking",
      "profile": "Profile",
      "settings": "Settings",
      "admin_panel": "Admin Panel",
      "sign_in": "Sign In",
      "sign_up": "Sign Up",
      "logout": "Logout"
    }
  },
  hi: {
    translation: {
      "app_name": "सड्स",
      "tagline": "अधिशेष को आवश्यकता से जोड़ना — वास्तविक समय में।",
      "hero_title": "जो हो सके दान करें। जिसे बचा सकें बचाएं।",
      "hero_subtitle": "अधिशेष संसाधनों और रक्त दाताओं को जरूरतमंद लोगों से जोड़ने वाला एक वास्तविक समय का मंच।",
      "donate_now": "अभी दान करें",
      "request_help": "मदद मांगें",
      "find_blood": "रक्त ढूंढें",
      "dashboard": "डैशबोर्ड",
      "food": "भोजन",
      "clothes": "कपड़े",
      "blood": "रक्त",
      "chat": "चैट",
      "tracking": "लाइव ट्रैकिंग",
      "profile": "प्रोफ़ाइल",
      "settings": "सेटिंग्स",
      "admin_panel": "एडमिन पैनल",
      "sign_in": "लॉग इन करें",
      "sign_up": "पंजीकरण करें",
      "logout": "लॉगआउट"
    }
  },
  kn: {
    translation: {
      "app_name": "ಸಡ್ಸ್",
      "tagline": "ಹೆಚ್ಚುವರಿ ಸಂಪನ್ಮೂಲಗಳನ್ನು ಅಗತ್ಯವಿರುವವರಿಗೆ ಜೋಡಿಸುವುದು — ನೈಜ ಸಮಯದಲ್ಲಿ.",
      "hero_title": "ನಿಮ್ಮ ಕೈಲಾದದ್ದನ್ನು ದಾನ ಮಾಡಿ. ಉಳಿಸಬಹುದಾದವರನ್ನು ಉಳಿಸಿ.",
      "hero_subtitle": "ಹೆಚ್ಚುವರಿ ಆಹಾರ, ಬಟ್ಟೆ ಮತ್ತು ರಕ್ತದಾನಿಗಳನ್ನು ಅಗತ್ಯವಿರುವ ಜನರೊಂದಿಗೆ ಜೋಡಿಸುವ ನೈಜ-ಸಮಯದ ವೇದಿಕೆ.",
      "donate_now": "ದಾನ ಮಾಡಿ",
      "request_help": "ಸಹಾಯ ಕೇಳಿ",
      "find_blood": "ರಕ್ತ ಹುಡುಕಿ",
      "dashboard": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
      "food": "ಆಹಾರ",
      "clothes": "ಬಟ್ಟೆಗಳು",
      "blood": "ರಕ್ತ",
      "chat": "ಚಾಟ್",
      "tracking": "ಲೈವ್ ಟ್ರ್ಯಾಕಿಂಗ್",
      "profile": "ಪ್ರೊಫೈಲ್",
      "settings": "ಸಂಯೋಜನೆಗಳು",
      "admin_panel": "ನಿರ್ವಾಹಕ ಫಲಕ",
      "sign_in": "ಸೈನ್ ಇನ್",
      "sign_up": "ನೋಂದಾಯಿಸಿ",
      "logout": "ಲಾಗ್ ಔಟ್"
    }
  },
  mr: {
    translation: {
      "app_name": "सड्स",
      "tagline": "अतिरिक्त संसाधने गरजेच्या लोकांशी जोडणे — वास्तव वेळेत.",
      "hero_title": "तुम्हाला जे शक्य आहे ते दान करा. ज्यांना वाचवू शकता त्यांना वाचवा.",
      "hero_subtitle": "अतिरिक्त अन्न, कपडे आणि रक्तदात्यांना गरजू लोकांशी जोडणारे वास्तव-वेळेतील व्यासपीठ.",
      "donate_now": "आता दान करा",
      "request_help": "मदत मागा",
      "find_blood": "रक्त शोधा",
      "dashboard": "डॅशबोर्ड",
      "food": "अन्न",
      "clothes": "कपडे",
      "blood": "रक्त",
      "chat": "चॅट",
      "tracking": "लाइव्ह ट्रॅकिंग",
      "profile": "प्रोफाइल",
      "settings": "सेटिंग्ज",
      "admin_panel": "अ‍ॅडमिन पॅनेल",
      "sign_in": "लॉग इन करा",
      "sign_up": "नोंदणी करा",
      "logout": "लॉगआउट"
    }
  }
};

// We dynamically initialize i18n safely.
// Note: Fallback to window or basic object if 'i18n' import is from npm/vite resolution,
// but since i18next standard imports, we configure it.
// To prevent compilation issues in case of i18next version updates, we configure the library:
i18n
  .use(initReactI18next)
  .use(LanguageDetector)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    }
  });

export default i18n;
