/**
 * HIV and STI testing safeguards, shown on the sexual-health hub, every HIV/STI test page and
 * in the booking flow. Reflects QXL policy and the HIV and AIDS (Prevention and Control) Act, 2017
 * (section 5: informed consent, including pre- and post-test counselling).
 *
 * The Kannada text must be checked by a Kannada-speaking clinician before publishing.
 */
import { facts } from '../../lib/qxl/facts';

type Locale = 'en' | 'kn';

const age = facts.hivTestingPolicy.minimumAge;

const HIV = {
  en: {
    title: 'Before your HIV test',
    items: [
      ['Written consent.', 'You sign an HIV test consent form before we take your sample. We never test without it.'],
      ['Pre-test counselling.', 'A QXL doctor explains the test, the window period and what each result means, in private.'],
      [
        'If a result is reactive.',
        'We arrange confirmatory testing and post-test counselling at a government ICTC, and our doctor guides your next steps.',
      ],
      ['Adults only.', `We test people aged ${age} and over.`],
      [
        'Booking in your own name.',
        "Bookings must be in the patient's own name. Your details stay confidential and the report goes only to you.",
      ],
      [
        'Confidentiality.',
        'We do not disclose your HIV status to anyone, including employers, insurers or family, without your consent, except where the law requires it.',
      ],
    ],
    note: 'These steps follow the HIV and AIDS (Prevention and Control) Act, 2017.',
  },
  kn: {
    title: 'ನಿಮ್ಮ ಎಚ್‌ಐವಿ ಪರೀಕ್ಷೆಗೂ ಮೊದಲು',
    items: [
      ['ಲಿಖಿತ ಒಪ್ಪಿಗೆ:', 'ಮಾದರಿ ಸಂಗ್ರಹಿಸುವ ಮೊದಲು ನೀವು ಎಚ್‌ಐವಿ ಪರೀಕ್ಷೆಯ ಒಪ್ಪಿಗೆ ಪತ್ರಕ್ಕೆ ಸಹಿ ಮಾಡುತ್ತೀರಿ. ಒಪ್ಪಿಗೆ ಇಲ್ಲದೆ ನಾವು ಪರೀಕ್ಷೆ ಮಾಡುವುದಿಲ್ಲ.'],
      ['ಪರೀಕ್ಷೆಗೂ ಮುನ್ನ ಆಪ್ತಸಮಾಲೋಚನೆ:', 'QXL ವೈದ್ಯರು ಪರೀಕ್ಷೆ, ವಿಂಡೋ ಅವಧಿ ಮತ್ತು ಪ್ರತಿಯೊಂದು ಫಲಿತಾಂಶದ ಅರ್ಥವನ್ನು ಖಾಸಗಿಯಾಗಿ ವಿವರಿಸುತ್ತಾರೆ.'],
      [
        'ಫಲಿತಾಂಶ ರಿಯಾಕ್ಟಿವ್ ಆಗಿದ್ದರೆ:',
        'ಸರ್ಕಾರಿ ICTC ಕೇಂದ್ರದಲ್ಲಿ ದೃಢೀಕರಣ ಪರೀಕ್ಷೆ ಮತ್ತು ಪರೀಕ್ಷೆಯ ನಂತರದ ಆಪ್ತಸಮಾಲೋಚನೆಯನ್ನು ನಾವು ಏರ್ಪಡಿಸುತ್ತೇವೆ; ಮುಂದಿನ ಹಂತಗಳಿಗೆ ನಮ್ಮ ವೈದ್ಯರು ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತಾರೆ.',
      ],
      ['ವಯಸ್ಕರಿಗೆ ಮಾತ್ರ:', `${age} ವರ್ಷ ಮತ್ತು ಮೇಲ್ಪಟ್ಟವರಿಗೆ ಮಾತ್ರ ನಾವು ಪರೀಕ್ಷೆ ಮಾಡುತ್ತೇವೆ.`],
      [
        'ನಿಮ್ಮ ಸ್ವಂತ ಹೆಸರಿನಲ್ಲಿ ಬುಕಿಂಗ್:',
        'ಬುಕಿಂಗ್ ರೋಗಿಯ ಸ್ವಂತ ಹೆಸರಿನಲ್ಲೇ ಇರಬೇಕು. ನಿಮ್ಮ ವಿವರಗಳು ಗೌಪ್ಯವಾಗಿರುತ್ತವೆ ಮತ್ತು ವರದಿ ನಿಮಗೆ ಮಾತ್ರ ತಲುಪುತ್ತದೆ.',
      ],
      [
        'ಗೌಪ್ಯತೆ:',
        'ಕಾನೂನು ಅಗತ್ಯಪಡಿಸಿದ ಸಂದರ್ಭಗಳನ್ನು ಹೊರತುಪಡಿಸಿ, ನಿಮ್ಮ ಒಪ್ಪಿಗೆ ಇಲ್ಲದೆ ನಿಮ್ಮ ಎಚ್‌ಐವಿ ಸ್ಥಿತಿಯನ್ನು ಉದ್ಯೋಗದಾತರು, ವಿಮಾ ಸಂಸ್ಥೆಗಳು ಅಥವಾ ಕುಟುಂಬ ಸೇರಿದಂತೆ ಯಾರಿಗೂ ನಾವು ತಿಳಿಸುವುದಿಲ್ಲ.',
      ],
    ],
    note: 'ಈ ಕ್ರಮಗಳು ಎಚ್‌ಐವಿ ಮತ್ತು ಏಡ್ಸ್ (ತಡೆಗಟ್ಟುವಿಕೆ ಮತ್ತು ನಿಯಂತ್ರಣ) ಕಾಯ್ದೆ, 2017 ಅನ್ನು ಅನುಸರಿಸುತ್ತವೆ.',
  },
} as const;

const STI = {
  en: {
    title: 'Before your STI test',
    items: [
      ['Adults only.', `We test people aged ${age} and over.`],
      [
        'Booking in your own name.',
        "Bookings must be in the patient's own name. Your details stay confidential and the report goes only to you.",
      ],
      ['Private collection.', 'Home collection uses unmarked packaging, and you can ask for a numeric ID in place of your name on lab paperwork.'],
      [
        'Turnaround.',
        `PCR (NAAT) tests for chlamydia, gonorrhoea, trichomonas, M. genitalium and herpes are run in our own lab; reports take ${facts.hivTestingPolicy.naatPcrTurnaroundDays} days.`,
      ],
      ['HIV test included.', 'Every QXL STI profile includes an HIV test, so written consent and pre-test counselling with a QXL doctor come first.'],
    ],
    note: '',
  },
  kn: {
    title: 'ನಿಮ್ಮ ಎಸ್‌ಟಿಐ ಪರೀಕ್ಷೆಗೂ ಮೊದಲು',
    items: [
      ['ವಯಸ್ಕರಿಗೆ ಮಾತ್ರ:', `${age} ವರ್ಷ ಮತ್ತು ಮೇಲ್ಪಟ್ಟವರಿಗೆ ಮಾತ್ರ ನಾವು ಪರೀಕ್ಷೆ ಮಾಡುತ್ತೇವೆ.`],
      [
        'ನಿಮ್ಮ ಸ್ವಂತ ಹೆಸರಿನಲ್ಲಿ ಬುಕಿಂಗ್:',
        'ಬುಕಿಂಗ್ ರೋಗಿಯ ಸ್ವಂತ ಹೆಸರಿನಲ್ಲೇ ಇರಬೇಕು. ನಿಮ್ಮ ವಿವರಗಳು ಗೌಪ್ಯವಾಗಿರುತ್ತವೆ ಮತ್ತು ವರದಿ ನಿಮಗೆ ಮಾತ್ರ ತಲುಪುತ್ತದೆ.',
      ],
      ['ಖಾಸಗಿ ಮಾದರಿ ಸಂಗ್ರಹ:', 'ಮನೆ ಸಂಗ್ರಹಕ್ಕೆ ಗುರುತುರಹಿತ ಪ್ಯಾಕೇಜಿಂಗ್ ಬಳಸುತ್ತೇವೆ; ಲ್ಯಾಬ್ ದಾಖಲೆಗಳಲ್ಲಿ ಹೆಸರಿನ ಬದಲು ಸಂಖ್ಯಾ ಗುರುತು ಕೇಳಬಹುದು.'],
      [
        'ವರದಿ ಸಮಯ:',
        `ಕ್ಲಮೈಡಿಯಾ, ಗೊನೊರಿಯಾ, ಟ್ರೈಕೊಮೊನಾಸ್, ಎಂ. ಜೆನಿಟಾಲಿಯಂ ಮತ್ತು ಹರ್ಪಿಸ್ PCR (NAAT) ಪರೀಕ್ಷೆಗಳು ನಮ್ಮದೇ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ನಡೆಯುತ್ತವೆ; ವರದಿಗೆ ${facts.hivTestingPolicy.naatPcrTurnaroundDays} ದಿನಗಳು ಬೇಕಾಗುತ್ತವೆ.`,
      ],
      ['ಎಚ್‌ಐವಿ ಪರೀಕ್ಷೆ ಸೇರಿದೆ:', 'QXL ನ ಪ್ರತಿಯೊಂದು ಎಸ್‌ಟಿಐ ಪ್ರೊಫೈಲ್‌ನಲ್ಲೂ ಎಚ್‌ಐವಿ ಪರೀಕ್ಷೆ ಇದೆ; ಆದ್ದರಿಂದ ಮೊದಲು ಲಿಖಿತ ಒಪ್ಪಿಗೆ ಮತ್ತು QXL ವೈದ್ಯರೊಂದಿಗೆ ಪರೀಕ್ಷೆಗೂ ಮುನ್ನ ಆಪ್ತಸಮಾಲೋಚನೆ.'],
    ],
    note: '',
  },
} as const;

export interface HivTestingSafeguardsProps {
  variant?: 'hiv' | 'sti';
  locale?: Locale;
  className?: string;
}

export function HivTestingSafeguards({ variant = 'hiv', locale = 'en', className }: HivTestingSafeguardsProps) {
  const t = (variant === 'hiv' ? HIV : STI)[locale];
  return (
    <section className={['qxl-safeguards', className].filter(Boolean).join(' ')} aria-labelledby={`qxl-safeguards-${variant}`}>
      <h2 id={`qxl-safeguards-${variant}`}>{t.title}</h2>
      <ul>
        {t.items.map(([label, text]) => (
          <li key={label}>
            <strong>{label}</strong> {text}
          </li>
        ))}
      </ul>
      {t.note ? <p className="qxl-safeguards__note">{t.note}</p> : null}
    </section>
  );
}
