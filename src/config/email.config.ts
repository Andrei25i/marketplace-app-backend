export const APP_NAME = "reVinde";

export const EMAIL_CONTENT = {
  greeting: "Salut",

  passwordReset: {
    subject: `Resetarea parolei pentru contul tău ${APP_NAME}`,
    title: "Resetare parolă",
    intro:
      "Am primit o solicitare pentru resetarea parolei contului tău. Dacă ai făcut această solicitare, poți seta o parolă nouă folosind butonul de mai jos.",
    button: "Setează o parolă nouă",
    expiry:
      "Din motive de securitate, acest link va expira în <strong>15 minute</strong>.",
    noteTitle: "Nu ai solicitat această modificare?",
    note: "Poți ignora acest email în siguranță. Contul tău rămâne protejat.",
  },

  adRemoved: {
    subject: "Unul dintre anunțurile tale a fost eliminat",
    title: "Anunț eliminat",
    intro:
      "Unul dintre anunțurile tale a fost eliminat de un administrator, deoarece nu respectă regulile platformei.",
    adLabel: "Anunț",
    reasonLabel: "Motiv:",
    detailsLabel: "Detalii:",
    outro:
      "Anunțul și imaginile lui au fost șterse definitiv. Poți publica oricând un anunț nou, cu condiția să respecte regulile platformei.",
    button: `Mergi la ${APP_NAME}`,
  },

  adminInvite: {
    subject: `Contul tău de administrator ${APP_NAME}`,
    title: "Cont de administrator",
    intro: `Ai primit un cont de administrator pe ${APP_NAME}. Alege-ți o parolă folosind butonul de mai jos, apoi conectează-te cu această adresă de email.`,
    button: "Alege parola",
    expiry:
      "Linkul expiră în <strong>24 de ore</strong>. Dacă a expirat, folosește opțiunea „Am uitat parola” din pagina de autentificare.",
    note: "Dacă nu te așteptai la acest email, îl poți ignora.",
  },
} as const;
