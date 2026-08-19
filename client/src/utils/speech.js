// Text-To-Speech (TTS) Voice Guidance Helper for Low-Literacy & Illiterate Accessibility

let currentUtterance = null;

export const speakText = (text, language = 'en') => {
  if (!('speechSynthesis' in window)) {
    console.warn('Text-to-speech not supported in this browser.');
    return;
  }

  // Stop any active speech
  window.speechSynthesis.cancel();

  if (!text) return;

  // Clean text from emojis for smoother speech output
  const cleanText = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');

  const utterance = new SpeechSynthesisUtterance(cleanText);

  // Map language codes
  const langMap = {
    'en': 'en-IN',
    'hi': 'hi-IN',
    'kn': 'kn-IN',
    'mr': 'mr-IN'
  };

  utterance.lang = langMap[language] || 'en-IN';
  utterance.rate = 0.9; // Slightly slower pace for clarity
  utterance.pitch = 1.0;

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
};

export const stopSpeech = () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

export const isSpeaking = () => {
  return 'speechSynthesis' in window && window.speechSynthesis.speaking;
};
