import { useEffect } from 'react';
import { Globe } from 'lucide-react';

export default function GoogleTranslate() {
  useEffect(() => {
    // Define the callback for Google Translate
    window.googleTranslateElementInit = () => {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'hi,ur,ar,fr,es,de,zh-CN,ja,ko,pt,ru,bn,ta,te,mr,gu,kn,ml,pa,en',
          layout: window.google.translate.TranslateElement.InlineLayout.HORIZONTAL,
          autoDisplay: false,
        },
        'google_translate_element'
      );
    };

    // Load the Google Translate script if not already loaded
    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src =
        'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate) {
      window.googleTranslateElementInit();
    }
  }, []);

  return (
    <div className="google-translate-wrapper">
      <Globe className="translate-globe-icon" />
      <div id="google_translate_element" />
    </div>
  );
}
