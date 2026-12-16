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

export const ACCOUNT_DISABLE_REASONS = {
  fraud: "Fraudă sau tentativă de înșelăciune",
  spam: "Spam sau anunțuri repetate",
  abuse: "Comportament abuziv sau hărțuire",
  prohibited: "Vânzare de produse sau servicii interzise",
  other: "Alt motiv",
} as const;

export type AccountDisableReason = keyof typeof ACCOUNT_DISABLE_REASONS;

export const ACCOUNT_DISABLE_REASON_KEYS = Object.keys(
  ACCOUNT_DISABLE_REASONS,
) as [AccountDisableReason, ...AccountDisableReason[]];

export const ACCOUNT_DISABLE_NOTE_MAX = 400;
