import React, { useState } from 'react';
import { Modal } from './Modal';
import { BookOpen, Layers, Sparkles } from 'lucide-react';
import { getSimpleLang, type SimpleLang } from '../../i18n/simple';
import { useSlidingPill } from '../../hooks/useSlidingPill';

interface DailyGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTab = 'routine' | 'modes' | 'power';

const GUIDE_COPY: Record<
  SimpleLang,
  {
    title: string;
    subtitle: string;
    tabs: { id: GuideTab; label: string }[];
    sections: Record<GuideTab, { heading: string; points: { title: string; body: string }[] }>;
    close: string;
  }
> = {
  en: {
    title: 'Daily Life Guide & Power Tips',
    subtitle: 'Practical ways to use GrowLedger every day',
    tabs: [
      { id: 'routine', label: 'Daily Routine' },
      { id: 'modes', label: 'Modes Guide' },
      { id: 'power', label: 'Power Features' },
    ],
    sections: {
      routine: {
        heading: 'Make tracking effortless in under 10 seconds a day',
        points: [
          {
            title: 'Household Cash & Evening Reconcile',
            body: 'Keep a dedicated Household Cash account, use Simple Mode for 5-second logging, and enable the Evening Cash Reminder to reconcile pocket/drawer cash before bed.',
          },
          {
            title: 'Bank, UPI & Cards Memory',
            body: 'Log UPI/card spends in Essentials; GrowLedger automatically remembers the last account you used for each category (e.g., Groceries → UPI, Fuel → Credit Card).',
          },
          {
            title: "1-Tap Presets & Today's Entries",
            body: "Tap any preset (e.g. Vegetables ~₹100) to confirm or tweak the exact amount in one tap, and tap any entry in Today's list to fix a typo directly.",
          },
          {
            title: 'People Ledger & Splits',
            body: 'Track money lent/borrowed with friends, family, or staff without mixing it into your daily expenses.',
          },
        ],
      },
      modes: {
        heading: 'Three lenses, one encrypted vault',
        points: [
          {
            title: 'Simple Mode',
            body: 'Built for parents, elders, or ultra-fast cash tracking (3 big actions, English/हिन्दी/ગુજરાતી, zero clutter).',
          },
          {
            title: 'Essentials Mode (Default)',
            body: 'Daily balances, accounts, spending, upcoming bills, and people ledger.',
          },
          {
            title: 'Pro Mode',
            body: 'Full wealth cockpit — Assets & Holdings, Loans/EMIs, Financial Calculators, Encrypted Documents, Multi-Vaults, Reports & Health Score.',
          },
        ],
      },
      power: {
        heading: 'Hidden power features built for privacy & speed',
        points: [
          {
            title: 'Duress / Decoy PIN',
            body: 'Set a secondary PIN in Settings → Security that opens a believable decoy vault under pressure.',
          },
          {
            title: 'Instant Privacy + Biometric Reveal',
            body: 'Tap the Eye icon to mask all amounts; tap any masked amount to reveal it using native Fingerprint or Face Unlock.',
          },
          {
            title: 'Ctrl+K Command Palette',
            body: 'Jump to any page, account, entry, or Settings option (like Decoy PIN or Auto-Lock) in 1 second.',
          },
          {
            title: 'Auto-Lock & Silent Auto-Backup',
            body: 'Wipes the encryption key from RAM on app/tab switch and saves encrypted .growledger snapshots automatically on lock and close.',
          },
        ],
      },
    },
    close: 'Close Guide',
  },
  hi: {
    title: 'दैनिक उपयोग गाइड और टिप्स',
    subtitle: 'हर दिन GrowLedger को आसानी से इस्तेमाल करने के तरीके',
    tabs: [
      { id: 'routine', label: 'रोज़मर्रा का उपयोग' },
      { id: 'modes', label: 'मोड्स गाइड' },
      { id: 'power', label: 'पावर फ़ीचर्स' },
    ],
    sections: {
      routine: {
        heading: 'दिन में 10 सेकंड से कम में हिसाब रखें',
        points: [
          {
            title: 'घर का कैश और शाम की गिनती',
            body: 'घर के नकद खर्च के लिए अलग Household Cash खाता रखें, Simple Mode में तुरंत एंट्री करें, और सोने से पहले शाम का रिमाइंडर चालू रखें।',
          },
          {
            title: 'बैंक, UPI और कार्ड की याददाश्त',
            body: 'Essentials में खर्च डालते समय GrowLedger हर कैटेगरी के लिए आपका पिछला खाता (जैसे किराना → UPI) अपने आप याद रखता है।',
          },
          {
            title: '1-टैप प्रीसेट और आज की एंट्री',
            body: 'किसी भी प्रीसेट (जैसे सब्ज़ी ~₹100) पर टैप करके सही राशि तुरंत पक्की करें या बदलें, और आज की लिस्ट में किसी भी रकम पर टैप करके सुधारें।',
          },
          {
            title: 'उधार और हिसाब (People Ledger)',
            body: 'दोस्तों या परिवार के साथ लेन-देन को अपने रोज़ के खर्च से अलग साफ-सुथरा ट्रैक करें।',
          },
        ],
      },
      modes: {
        heading: 'एक ही सुरक्षित वॉल्ट, तीन आसान रूप',
        points: [
          {
            title: 'Simple Mode',
            body: 'माता-पिता, बुजुर्गों और तेज़ कैश एंट्री के लिए — 3 बड़े बटन, हिन्दी/ગુજરાતી/English और बिना किसी उलझन के।',
          },
          {
            title: 'Essentials Mode (डिफ़ॉल्ट)',
            body: 'रोज़ाना के खाते, खर्च, आने वाले बिल और उधार खाता।',
          },
          {
            title: 'Pro Mode',
            body: 'पूरा वेल्थ डैशबोर्ड — निवेश, लोन/EMI, कैलकुलेटर, एन्क्रिप्टेड डॉक्यूमेंट्स, रिपोर्ट्स और हेल्थ स्कोर।',
          },
        ],
      },
      power: {
        heading: 'प्राइवेसी और सुरक्षा के खास फ़ीचर्स',
        points: [
          {
            title: 'Decoy / नकली PIN',
            body: 'Settings → Security में एक दूसरा PIN सेट करें जो ज़रूरत पड़ने पर एक अलग नकली वॉल्ट खोले।',
          },
          {
            title: 'प्राइवेसी शील्ड + बायोमेट्रिक अनलॉक',
            body: 'आँख वाले आइकन से सभी रकम छुपाएं; किसी भी छुपी रकम पर टैप करके फिंगरप्रिंट से तुरंत देखें।',
          },
          {
            title: 'Ctrl+K कमांड सर्च',
            body: 'किसी भी पेज, खाते या Settings विकल्प (जैसे Auto-Lock या Decoy PIN) पर 1 सेकंड में पहुँचें।',
          },
          {
            title: 'ऑटो-लॉक और साइलेंट ऑटो-बैकअप',
            body: 'ऐप बदलने पर RAM से चाबी तुरंत हटती है और लॉक/बंद करते समय .growledger बैकअप अपने आप सेव होता है।',
          },
        ],
      },
    },
    close: 'बंद करें',
  },
  gu: {
    title: 'દૈનિક ઉપયોગ માર્ગદર્શિકા અને ટિપ્સ',
    subtitle: 'દરરોજ GrowLedger સરળતાથી વાપરવાની રીત',
    tabs: [
      { id: 'routine', label: 'દૈનિક ઉપયોગ' },
      { id: 'modes', label: 'મોડ્સ ગાઇડ' },
      { id: 'power', label: 'પાવર ફીચર્સ' },
    ],
    sections: {
      routine: {
        heading: 'દરરોજ 10 સેકન્ડથી ઓછા સમયમાં હિસાબ રાખો',
        points: [
          {
            title: 'ઘરનું કેશ અને સાંજની ગણતરી',
            body: 'ઘરના રોકડ ખર્ચ માટે Household Cash ખાતું રાખો, Simple Mode માં ઝડપી એન્ટ્રી કરો અને સાંજનું રિમાઇન્ડર ચાલુ રાખો.',
          },
          {
            title: 'બેંક, UPI અને કાર્ડની યાદશક્તિ',
            body: 'Essentials માં ખર્ચ ઉમેરતી વખતે GrowLedger દરેક કેટેગરી માટે તમારું છેલ્લું ખાતું (જેમ કે કરિયાણું → UPI) આપોઆપ યાદ રાખે છે.',
          },
          {
            title: '1-ટેપ પ્રીસેટ અને આજની એન્ટ્રીઓ',
            body: 'કોઈપણ પ્રીસેટ (જેમ કે શાકભાજી ~₹100) પર ટેપ કરીને ચોક્કસ રકમ નક્કી કરો કે બદલો, અને આજની યાદીમાં રકમ પર ટેપ કરીને સુધારો.',
          },
          {
            title: 'ઉધાર અને હિસાબ (People Ledger)',
            body: 'મિત્રો કે પરિવાર સાથેની લેવડદેવડને રોજિંદા ખર્ચથી અલગ રાખો.',
          },
        ],
      },
      modes: {
        heading: 'એક જ સુરક્ષિત વોલ્ટ, ત્રણ સરળ સ્વરૂપ',
        points: [
          {
            title: 'Simple Mode',
            body: 'વડીલો અને ઝડપી રોકડ હિસાબ માટે — 3 મોટા બટન, ગુજરાતી/हिन्दी/English અને કોઈ ગૂંચવણ વગર.',
          },
          {
            title: 'Essentials Mode (ડિફોલ્ટ)',
            body: 'રોજિંદા ખાતા, ખર્ચ, આવતા બિલ અને ઉધાર ખાતું.',
          },
          {
            title: 'Pro Mode',
            body: 'સંપૂર્ણ વેલ્થ ડેશબોર્ડ — રોકાણ, લોન/EMI, કેલ્ક્યુલેટર, એન્ક્રિપ્ટેડ ડોક્યુમેન્ટ્સ, રિપોર્ટ્સ અને હેલ્થ સ્કોર.',
          },
        ],
      },
      power: {
        heading: 'ગોપનીયતા અને સુરક્ષાના ખાસ ફીચર્સ',
        points: [
          {
            title: 'Decoy / નકલી PIN',
            body: 'Settings → Security માં બીજો PIN સેટ કરો જે જરૂર પડ્યે અલગ નકલી વોલ્ટ ખોલે.',
          },
          {
            title: 'પ્રાઇવસી શીલ્ડ + બાયોમેટ્રિક અનલોક',
            body: 'આંખના આઇકનથી બધી રકમ છુપાવો; છુપાયેલી રકમ પર ટેપ કરીને ફિંગરપ્રિન્ટથી જુઓ.',
          },
          {
            title: 'Ctrl+K કમાન્ડ સર્ચ',
            body: 'કોઈપણ પેજ, ખાતા કે Settings વિકલ્પ પર 1 સેકન્ડમાં પહોંચો.',
          },
          {
            title: 'ઓટો-લોક અને સાયલન્ટ ઓટો-બેકઅપ',
            body: 'એપ બદલતા જ RAM માંથી ચાવી દૂર થાય છે અને લોક/બંધ કરતી વખતે .growledger બેકઅપ આપોઆપ સેવ થાય છે.',
          },
        ],
      },
    },
    close: 'બંધ કરો',
  },
};

export const DailyGuideModal: React.FC<DailyGuideModalProps> = ({ isOpen, onClose }) => {
  const [lang, setLang] = useState<SimpleLang>(() => getSimpleLang());
  const [tab, setTab] = useState<GuideTab>('routine');
  const { containerRef: tabRef, registerItem: registerTab, pillStyle: tabPillStyle } =
    useSlidingPill(tab);
  const { containerRef: langRef, registerItem: registerLang, pillStyle: langPillStyle } =
    useSlidingPill(lang);
  const copy = GUIDE_COPY[lang];
  const currentSection = copy.sections[tab];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={copy.title}
      description={copy.subtitle}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            ref={tabRef}
            className="relative inline-flex items-center gap-1 rounded-xl bg-card2 border border-line p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 rounded-lg bg-pine shadow-xs transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={tabPillStyle}
            />
            {copy.tabs.map((t) => {
              const Icon = t.id === 'routine' ? BookOpen : t.id === 'modes' ? Layers : Sparkles;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  ref={registerTab(t.id)}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active ? 'text-on-accent' : 'text-muted hover:text-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div
            ref={langRef}
            className="relative inline-flex items-center gap-1 rounded-xl bg-card2 border border-line p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 rounded-lg bg-pine shadow-xs transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={langPillStyle}
            />
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'hi', label: 'हिन्दी' },
                { code: 'gu', label: 'ગુજરાતી' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                ref={registerLang(opt.code)}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`relative z-10 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  lang === opt.code ? 'text-on-accent' : 'text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs font-bold uppercase tracking-wider text-pine-text">
          {currentSection.heading}
        </p>

        <div className="space-y-2.5">
          {currentSection.points.map((pt) => (
            <div key={pt.title} className="rounded-2xl border border-line bg-card2 p-3.5 space-y-1">
              <h4 className="text-sm font-bold text-ink">{pt.title}</h4>
              <p className="text-xs text-muted leading-relaxed">{pt.body}</p>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold cursor-pointer"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </Modal>
  );
};
