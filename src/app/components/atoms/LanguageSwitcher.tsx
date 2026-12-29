'use client';

import {useLocale} from 'next-intl';
import {useRouter, usePathname} from 'next/navigation';
import {locales, localeNames, defaultLocale, type Locale} from '@/i18n/config';
import {Select} from '@/app/components/atoms/Select';

/** Cookie next-intl reads to resolve URLs that carry no locale segment. */
const NEXT_LOCALE_COOKIE = 'NEXT_LOCALE';

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  // Validate that the locale is one of our supported locales
  const validLocale = locales.includes(locale as Locale) ? locale as Locale : defaultLocale;

  const handleChange = (newLocale: Locale) => {
    const segments = pathname.split('/');
    if (locales.includes(segments[1] as Locale)) {
      segments[1] = newLocale;
    } else {
      segments.splice(1, 0, newLocale);
    }

    // Carries the current query string and anchor across the switch, so a
    // deep link like /en/encounter-builder?partySize=5 keeps its state.
    const search = `${window.location.search}${window.location.hash}`;

    // Keep next-intl's locale detection in sync with the choice. Otherwise any
    // URL that arrives without a locale segment resolves against a stale
    // cookie and bounces the user back to the previous language.
    document.cookie = `${NEXT_LOCALE_COOKIE}=${newLocale}; path=/; max-age=31536000; samesite=lax`;

    router.push(`${segments.join('/')}${search}`);
  };

  return (
    <Select
      value={validLocale}
      onChange={(e) => handleChange(e.target.value as Locale)}
      aria-label="Select language"
      className="text-sm rounded-sm"
    >
      {locales.map((loc) => (
        <option key={loc} value={loc}>
          {localeNames[loc]}
        </option>
      ))}
    </Select>
  );
}
