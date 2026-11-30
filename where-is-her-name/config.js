/*
 * Where Is Her Name? — content config
 *
 * Everything a translator or reviewer may want to change lives here.
 * All records are fictional and generic. No real people, places or institutions.
 *
 * TO VERIFY with a Dari speaker:
 *   - the six names, their Dari spellings and meanings
 *   - "Bibi" in Dari script (بی‌بی — note the zero-width non-joiner U+200C between the two parts)
 *   - the small Dari field labels below
 */
window.WIHN_CONFIG = {
  intro: "In one Afghan province, every woman’s name on these records became the same word.",

  // The word every name was replaced with.
  bibi: { en: "Bibi", fa: "بی‌بی" }, // بی‌بی

  // Shown softly under the opening line until the first name is restored.
  hint: "Touch a record to restore her name.",

  // The six names, in the order the records use them.
  // `form` picks what the name becomes in the garden:
  //   tulip | star | butterfly | narcissus | dew | moon
  names: [
    { en: "Laleh",   fa: "لاله",             meaning: "tulip",            form: "tulip" },     // لاله
    { en: "Setara",  fa: "ستاره",       meaning: "star",             form: "star" },      // ستاره
    { en: "Parwana", fa: "پروانه", meaning: "butterfly",        form: "butterfly" }, // پروانه
    { en: "Nargis",  fa: "نرگس",             meaning: "narcissus flower", form: "narcissus" }, // نرگس
    { en: "Shabnam", fa: "شبنم",             meaning: "dew",              form: "dew" },       // شبنم
    { en: "Mahtab",  fa: "مهتاب",       meaning: "moonlight",        form: "moon" }       // مهتاب
  ],

  // Typefaces (bundled in fonts/, Open Font License).
  // calligraphy: the large hand-written name. "WIHN Nastaliq" (flowing Persian
  // Nastaʿlīq style) or "WIHN Naskh" (plainer, upright Naskh style).
  fonts: {
    calligraphy: "WIHN Nastaliq",
    dari: "WIHN Naskh"
  },

  // Form labels: English with a small Dari label beneath.
  labels: {
    title:        { en: "Patient Record", fa: "پرونده مریض" }, // پرونده مریض
    name:         { en: "Name",           fa: "نام" },               // نام
    age:          { en: "Age",            fa: "سن" },                     // سن
    date:         { en: "Date",           fa: "تاریخ" },   // تاریخ
    prescription: { en: "Prescription",   fa: "نسخه" }          // نسخه
  },

  // After all six names are restored: the viewer may plant their own.
  // Nothing typed here is stored or sent anywhere; it lives only in the open page.
  invite: {
    line: "Every name holds a world. What does yours hold?",
    open: "Write your name",
    title: "A new record",
    nameLabel: "Your name",
    meaningLabel: "What it means",
    meaningOptional: "optional",
    meaningFa: "معنی",   // معنی — TO VERIFY
    formLabel: "It becomes",
    forms: [
      { id: "light",     label: "A soft light" },
      { id: "tulip",     label: "Tulip" },
      { id: "narcissus", label: "Narcissus" },
      { id: "star",      label: "Star" },
      { id: "butterfly", label: "Butterfly" },
      { id: "dew",       label: "Dew" },
      { id: "moon",      label: "Moonlight" }
    ],
    submit: "Plant it in the garden",
    again: "Planted. You can plant another name.",
    empty: "Please write a name first.",
    privacy: "Nothing you type leaves this page, and nothing is kept once you close it."
  },

  // The About panel. Wording is fixed; please don't strengthen it.
  about: {
    button: "About",
    paragraphs: [
      "In 2026, a joint investigation by Zan Times and The Guardian reported that Taliban officials in Balkh province, Afghanistan, ordered women's given names on medical and government records to be replaced with 'Bibi', a term traditionally used for grandmothers and elderly women.",
      "Leaving women's names unspoken in public is an older custom in Afghanistan. In 2017, Laleh Osmany began the #WhereIsMyName campaign; in 2020, Afghanistan changed its law so mothers' names could appear on their children's ID cards.",
      "The names in this piece are common Dari names chosen for their meanings. The records are fictional.",
      "Made by Winnie He for T564A: Vibe Coding, Harvard Graduate School of Education, 2026."
    ],
    // PLACEHOLDERS — fill in each url. Entries with an empty url show as "link to come".
    sources: [
      { label: "Zan Times and The Guardian, joint investigation (2026)", url: "" },
      { label: "#WhereIsMyName campaign", url: "" },
      { label: "Afghanistan's 2020 change to ID card law", url: "" }
    ]
  },

  // Six fictional, generic records. nameIndex points into `names`.
  records: [
    { nameIndex: 0, no: "0417", age: 34, date: "03 · 11 · 2026", rx: "Iron supplement, once daily" },
    { nameIndex: 1, no: "0418", age: 19, date: "03 · 11 · 2026", rx: "Paracetamol 500 mg, as needed" },
    { nameIndex: 2, no: "0421", age: 52, date: "04 · 11 · 2026", rx: "Vitamin D, once weekly" },
    { nameIndex: 3, no: "0426", age: 27, date: "05 · 11 · 2026", rx: "Folic acid, once daily" },
    { nameIndex: 4, no: "0430", age: 67, date: "05 · 11 · 2026", rx: "Rest and fluids; review in 7 days" },
    { nameIndex: 5, no: "0433", age: 41, date: "06 · 11 · 2026", rx: "Amoxicillin 250 mg, 3× daily for 5 days" }
  ]
};
