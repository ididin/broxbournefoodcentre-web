export interface DeliveryAreaGroup {
  label: string;
  range: string;
  codes: readonly string[];
  areas: string;
}

export const POSTAL_CITY_MAP: Record<string, string> = {
  // EN Postcodes (EN1 – EN11)
  EN1: 'Enfield',
  EN2: 'Enfield',
  EN3: 'Enfield',
  EN4: 'Barnet',
  EN5: 'Barnet',
  EN6: 'Potters Bar',
  EN7: 'Waltham Cross',
  EN8: 'Waltham Cross',
  EN9: 'Waltham Abbey',
  EN10: 'Broxbourne',
  EN11: 'Hoddesdon',
  // SG Postcodes (SG11 – SG13)
  SG11: 'Ware',
  SG12: 'Ware',
  SG13: 'Hertford',
  // CM Postcodes (CM17 – CM20)
  CM17: 'Harlow',
  CM18: 'Harlow',
  CM19: 'Harlow',
  CM20: 'Harlow',
};

export const SERVED_POSTAL_CODES = Object.keys(POSTAL_CITY_MAP) as readonly string[];

export const DELIVERY_AREA_GROUPS: readonly DeliveryAreaGroup[] = [
  {
    label: 'EN Postcodes (EN1 – EN11)',
    range: 'EN1–EN11',
    codes: ['EN1', 'EN2', 'EN3', 'EN4', 'EN5', 'EN6', 'EN7', 'EN8', 'EN9', 'EN10', 'EN11'],
    areas: 'Enfield, Barnet, Potters Bar, Cheshunt, Waltham Cross, Waltham Abbey, Broxbourne & Hoddesdon',
  },
  {
    label: 'SG Postcodes (SG11 – SG13)',
    range: 'SG11–SG13',
    codes: ['SG11', 'SG12', 'SG13'],
    areas: 'Ware, Hertford & surrounding villages',
  },
  {
    label: 'CM Postcodes (CM17 – CM20)',
    range: 'CM17–CM20',
    codes: ['CM17', 'CM18', 'CM19', 'CM20'],
    areas: 'Harlow & Old Harlow',
  },
] as const;

export const DELIVERY_POSTCODES_SHORT = 'EN1–EN11, SG11–SG13 & CM17–CM20';

export const DELIVERY_POSTCODES_LIST = SERVED_POSTAL_CODES.join(', ');

export const DELIVERY_TOWNS = [
  'Broxbourne',
  'Hoddesdon',
  'Cheshunt',
  'Waltham Cross',
  'Waltham Abbey',
  'Enfield',
  'Barnet',
  'Potters Bar',
  'Hertford',
  'Ware',
  'Harlow',
  'Wormley',
  'Turnford',
  'Nazeing',
] as const;

/**
 * Extracts a matching served postcode prefix from a full or partial UK postcode.
 * E.g. "EN10 6RF" -> "EN10", "sg13 8ab" -> "SG13", "CM18" -> "CM18".
 */
export function extractServedPostcodePrefix(input: string | null | undefined): string {
  if (!input) return '';
  const normalized = input.trim().toUpperCase();
  if (SERVED_POSTAL_CODES.includes(normalized)) {
    return normalized;
  }
  const outward = normalized.split(/\s+/)[0];
  if (SERVED_POSTAL_CODES.includes(outward)) {
    return outward;
  }
  // Sort by length descending so EN10/EN11 match before EN1
  const sorted = [...SERVED_POSTAL_CODES].sort((a, b) => b.length - a.length);
  for (const code of sorted) {
    if (normalized.startsWith(code)) {
      const nextChar = normalized[code.length];
      if (!nextChar || nextChar === ' ' || /\d/.test(nextChar)) {
        return code;
      }
    }
  }
  return '';
}
