export const AD_REMOVAL_REASONS = {
  prohibited: "Produs sau serviciu interzis",
  misleading: "Informații false sau înșelătoare",
  spam: "Spam sau anunț duplicat",
  inappropriate: "Conținut nepotrivit (text sau imagini)",
  other: "Alt motiv",
} as const;

export type AdRemovalReason = keyof typeof AD_REMOVAL_REASONS;

export const AD_REMOVAL_REASON_KEYS = Object.keys(AD_REMOVAL_REASONS) as [
  AdRemovalReason,
  ...AdRemovalReason[],
];

export const AD_REMOVAL_NOTE_MAX = 500;
