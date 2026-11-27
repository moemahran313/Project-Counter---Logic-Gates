import React, { useCallback, useEffect, useState } from 'react';

const LOGO_STORAGE_KEY = 'bcd_project_academy_logo_v1';
const ACADEMY_NAME_EN_KEY = 'bcd_project_academy_name_en_v1';
const ACADEMY_NAME_AR_KEY = 'bcd_project_academy_name_ar_v1';

export interface AcademyBrand {
  logoDataUrl: string | null;
  nameEn: string;
  nameAr: string;
}

const DEFAULT_BRAND: AcademyBrand = {
  logoDataUrl: null,
  nameEn: 'Engineering Academy · Digital Logic Department',
  nameAr: 'الأكاديمية الهندسية · قسم الإلكترونيات الرقمية',
};

export function useAcademyBrand() {
  const [brand, setBrand] = useState<AcademyBrand>(() => {
    try {
      return {
        logoDataUrl: window.localStorage.getItem(LOGO_STORAGE_KEY),
        nameEn: window.localStorage.getItem(ACADEMY_NAME_EN_KEY) || DEFAULT_BRAND.nameEn,
        nameAr: window.localStorage.getItem(ACADEMY_NAME_AR_KEY) || DEFAULT_BRAND.nameAr,
      };
    } catch {
      return DEFAULT_BRAND;
    }
  });

  useEffect(() => {
    const onSync = () => {
      try {
        setBrand({
          logoDataUrl: window.localStorage.getItem(LOGO_STORAGE_KEY),
          nameEn: window.localStorage.getItem(ACADEMY_NAME_EN_KEY) || DEFAULT_BRAND.nameEn,
          nameAr: window.localStorage.getItem(ACADEMY_NAME_AR_KEY) || DEFAULT_BRAND.nameAr,
        });
      } catch {
        // Ignore storage restrictions
      }
    };
    window.addEventListener('academy-brand-updated', onSync);
    return () => window.removeEventListener('academy-brand-updated', onSync);
  }, []);

  const updateLogo = useCallback((dataUrl: string | null) => {
    try {
      if (dataUrl) {
        window.localStorage.setItem(LOGO_STORAGE_KEY, dataUrl);
      } else {
        window.localStorage.removeItem(LOGO_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
    setBrand((prev) => ({ ...prev, logoDataUrl: dataUrl }));
    window.dispatchEvent(new Event('academy-brand-updated'));
  }, []);

  const updateNames = useCallback((nameEn: string, nameAr: string) => {
    const cleanEn = nameEn.trim() || DEFAULT_BRAND.nameEn;
    const cleanAr = nameAr.trim() || DEFAULT_BRAND.nameAr;
    try {
      window.localStorage.setItem(ACADEMY_NAME_EN_KEY, cleanEn);
      window.localStorage.setItem(ACADEMY_NAME_AR_KEY, cleanAr);
    } catch {
      // Ignore storage restrictions
    }
    setBrand((prev) => ({ ...prev, nameEn: cleanEn, nameAr: cleanAr }));
    window.dispatchEvent(new Event('academy-brand-updated'));
  }, []);

  const resetBrand = useCallback(() => {
    try {
      window.localStorage.removeItem(LOGO_STORAGE_KEY);
      window.localStorage.removeItem(ACADEMY_NAME_EN_KEY);
      window.localStorage.removeItem(ACADEMY_NAME_AR_KEY);
    } catch {
      // Ignore
    }
    setBrand(DEFAULT_BRAND);
    window.dispatchEvent(new Event('academy-brand-updated'));
  }, []);

  return { brand, updateLogo, updateNames, resetBrand };
}

interface AcademyLogoMarkProps {
  logoDataUrl: string | null;
  size?: 'sm' | 'lg';
  alt?: string;
}

/** Crisp custom engineering academy shield emblem, or the student's uploaded official academy logo */
export const AcademyLogoMark: React.FC<AcademyLogoMarkProps> = ({
  logoDataUrl,
  size = 'sm',
  alt = 'Academy Emblem',
}) => {
  const dim = size === 'sm' ? 'w-8 h-8' : 'w-14 h-14';

  if (logoDataUrl) {
    return (
      <div
        className={`${dim} rounded-md bg-slate-900 border border-slate-700/80 overflow-hidden flex items-center justify-center shrink-0 p-0.5`}
      >
        <img
          src={logoDataUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dim} rounded-md bg-[#111620] border border-amber-500/40 flex items-center justify-center shrink-0`}
      aria-label={alt}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full p-1" role="img" aria-hidden="true">
        {/* Academic Shield Outline */}
        <path
          d="M20 3 L34 8.5 V19.5 C34 27.8 28 33.8 20 37 C12 33.8 6 27.8 6 19.5 V8.5 Z"
          fill="#0B0E14"
          stroke="#F59E0B"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Inner DIP IC + Square Wave Emblem */}
        <rect
          x="13"
          y="12"
          width="14"
          height="13"
          rx="1.5"
          fill="#161D2B"
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        {/* IC Leads */}
        <g stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round">
          <line x1="10" y1="15" x2="13" y2="15" />
          <line x1="10" y1="18.5" x2="13" y2="18.5" />
          <line x1="10" y1="22" x2="13" y2="22" />
          <line x1="27" y1="15" x2="30" y2="15" />
          <line x1="27" y1="18.5" x2="30" y2="18.5" />
          <line x1="27" y1="22" x2="30" y2="22" />
        </g>
        {/* Digital Clock Pulse Inside Chip */}
        <polyline
          points="15.2,20.5 17.2,20.5 17.2,16.2 20,16.2 20,20.5 22.8,20.5 22.8,16.2 24.8,16.2"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.4"
          strokeLinejoin="miter"
        />
        {/* Academic Star / Node */}
        <circle cx="20" cy="30" r="1.5" fill="#F59E0B" />
      </svg>
    </div>
  );
};
