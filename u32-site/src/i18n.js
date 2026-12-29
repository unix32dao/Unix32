import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './i18n/en.json';
import zh from './i18n/zh.json';
import ko from './i18n/ko.json';
import ja from './i18n/ja.json';
import th from './i18n/th.json';
import ar from './i18n/ar.json';
import de from './i18n/de.json';
import fr from './i18n/fr.json';
import es from './i18n/es.json';
import pt from './i18n/pt.json';
import ru from './i18n/ru.json';
import tr from './i18n/tr.json';
import hi from './i18n/hi.json';
import it from './i18n/it.json';
import nl from './i18n/nl.json';
import uk from './i18n/uk.json';
import vi from './i18n/vi.json';
import pl from './i18n/pl.json';
import id from './i18n/id.json';
import el from './i18n/el.json';
import cs from './i18n/cs.json';
import sv from './i18n/sv.json';
import ro from './i18n/ro.json';
import hu from './i18n/hu.json';
import tl from './i18n/tl.json';
import ms from './i18n/ms.json';
import bg from './i18n/bg.json';
import fi from './i18n/fi.json';
import da from './i18n/da.json';
import no from './i18n/no.json';
import sk from './i18n/sk.json';
import sr from './i18n/sr.json';
import hr from './i18n/hr.json';
import he from './i18n/he.json';
import fa from './i18n/fa.json';
import ur from './i18n/ur.json';
import bn from './i18n/bn.json';
import si from './i18n/si.json';
import my from './i18n/my.json';
import km from './i18n/km.json';

const resources = {
  en: { translation: en },
  zh: { translation: zh },
  ko: { translation: ko },
  ja: { translation: ja },
  th: { translation: th },
  ar: { translation: ar },
  de: { translation: de },
  fr: { translation: fr },
  es: { translation: es },
  pt: { translation: pt },
  ru: { translation: ru },
  tr: { translation: tr },
  hi: { translation: hi },
  it: { translation: it },
  nl: { translation: nl },
  uk: { translation: uk },
  vi: { translation: vi },
  pl: { translation: pl },
  id: { translation: id },
  el: { translation: el },
  cs: { translation: cs },
  sv: { translation: sv },
  ro: { translation: ro },
  hu: { translation: hu },
  tl: { translation: tl },
  ms: { translation: ms },
  bg: { translation: bg },
  fi: { translation: fi },
  da: { translation: da },
  no: { translation: no },
  sk: { translation: sk },
  sr: { translation: sr },
  hr: { translation: hr },
  he: { translation: he },
  fa: { translation: fa },
  ur: { translation: ur },
  bn: { translation: bn },
  si: { translation: si },
  my: { translation: my },
  km: { translation: km },
};

export const SUPPORTED_LANGS = Object.keys(resources);
// Only genuine right-to-left scripts. Everything else is always rendered LTR.
export const RTL_LANGS = ['ar', 'fa', 'he', 'ur'];
export const LANG_STORAGE_KEY = 'u32-lang';
// Old key from earlier builds. It stored whatever language the old auto-detector cached
// (this is how a stray 'fa' got stuck and flipped the whole site to RTL), so it is ignored and removed.
const LEGACY_KEYS = ['unix32-language', 'i18nextLng'];

export const isRtlLang = (lng) => RTL_LANGS.includes(String(lng || '').split('-')[0]);

function browserDefault() {
  const list = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  const first = String(list[0] || 'en').toLowerCase();
  return first.startsWith('zh') ? 'zh' : 'en';
}

function initialLanguage() {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q && SUPPORTED_LANGS.includes(q)) return q; // explicit ?lang=xx link
  } catch { /* ignore */ }
  try {
    LEGACY_KEYS.forEach((k) => window.localStorage.removeItem(k));
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved; // only set by an explicit click in the language menu
  } catch { /* storage blocked */ }
  return browserDefault();
}

export function applyDocumentLanguage(lng) {
  const code = String(lng || 'en').split('-')[0];
  const el = document.documentElement;
  el.setAttribute('lang', code === 'zh' ? 'zh-CN' : code);
  el.setAttribute('dir', isRtlLang(code) ? 'rtl' : 'ltr');
}

/** Called only from the language menu: switches and remembers the user's explicit choice. */
export function selectLanguage(lng) {
  try { window.localStorage.setItem(LANG_STORAGE_KEY, lng); } catch { /* ignore */ }
  return i18n.changeLanguage(lng);
}

i18n.on('languageChanged', applyDocumentLanguage);

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLanguage(),
    supportedLngs: SUPPORTED_LANGS,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false,
  });

applyDocumentLanguage(i18n.language);

export default i18n;
