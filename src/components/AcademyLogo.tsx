import React, { useCallback, useState } from 'react';

export interface AcademyBrand {
  logoDataUrl: string | null;
  nameEn: string;
  nameAr: string;
}

const STORAGE_KEY = 'bcd_academy_brand_v1';

const DEFAULT_BRAND: AcademyBrand = {
  logoDataUrl: null,
  nameEn: 'Modern Academy for Engineering & Technology',
  nameAr: 'الأكاديمية الحديثة للهندسة والتكنولوجيا',
};

function readStoredBrand(): AcademyBrand {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND;
    const parsed = JSON.parse(raw) as Partial<AcademyBrand>;
    return {
      logoDataUrl: typeof parsed.logoDataUrl === 'string' ? parsed.logoDataUrl : null,
      nameEn: typeof parsed.nameEn === 'string' && parsed.nameEn.trim() ? parsed.nameEn : DEFAULT_BRAND.nameEn,
      nameAr: typeof parsed.nameAr === 'string' && parsed.nameAr.trim() ? parsed.nameAr : DEFAULT_BRAND.nameAr,
    };
  } catch {
    return DEFAULT_BRAND;
  }
}

export function useAcademyBrand() {
  const [brand, setBrandState] = useState<AcademyBrand>(() => readStoredBrand());

  const updateBrand = useCallback((patch: Partial<AcademyBrand>) => {
    setBrandState((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const resetBrand = useCallback(() => {
    setBrandState(DEFAULT_BRAND);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { brand, updateBrand, resetBrand };
}

interface AcademyLogoMarkProps {
  logoDataUrl: string | null;
  size?: 'sm' | 'md' | 'lg';
  alt?: string;
}

export const AcademyLogoMark: React.FC<AcademyLogoMarkProps> = ({
  logoDataUrl,
  size = 'md',
  alt = 'Modern Academy Emblem',
}) => {
  const dim =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-20 h-20' : 'w-12 h-12';

  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt={alt}
        className={`${dim} object-contain rounded-sm border border-slate-700/70 bg-slate-900/60 p-1`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`${dim} flex items-center justify-center rounded-sm border border-amber-500/40 bg-[#0D1320] text-amber-400 font-display font-bold tracking-tight select-none`}
    >
      <span className={size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-xs' : 'text-base'}>MA</span>
    </div>
  );
};
