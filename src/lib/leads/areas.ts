/**
 * Alexandria districts for the sign-up forms. The English name is what the API
 * stores, so leads are comparable whatever language the form was in.
 */
export const ALEXANDRIA_AREAS = [
  { value: "Abu Qir", ar: "أبو قير" },
  { value: "Montaza", ar: "المنتزه" },
  { value: "Mandara", ar: "المندرة" },
  { value: "Asafra", ar: "العصافرة" },
  { value: "Miami", ar: "ميامي" },
  { value: "Sidi Bishr", ar: "سيدي بشر" },
  { value: "Victoria", ar: "فيكتوريا" },
  { value: "Laurent", ar: "لوران" },
  { value: "Gleem", ar: "جليم" },
  { value: "Stanley", ar: "ستانلي" },
  { value: "Roushdy", ar: "رشدي" },
  { value: "Smouha", ar: "سموحة" },
  { value: "Sidi Gaber", ar: "سيدي جابر" },
  { value: "Cleopatra", ar: "كليوباترا" },
  { value: "Sporting", ar: "سبورتنج" },
  { value: "Ibrahimia", ar: "الإبراهيمية" },
  { value: "Camp Caesar", ar: "كامب شيزار" },
  { value: "Shatby", ar: "الشاطبي" },
  { value: "Raml Station", ar: "محطة الرمل" },
  { value: "Manshia", ar: "المنشية" },
  { value: "Attarin", ar: "العطارين" },
  { value: "Moharam Bek", ar: "محرم بك" },
  { value: "Karmouz", ar: "كرموز" },
  { value: "Gomrok", ar: "الجمرك" },
  { value: "Mex", ar: "المكس" },
  { value: "Agami", ar: "العجمي" },
  { value: "Amreya", ar: "العامرية" },
  { value: "Borg El Arab", ar: "برج العرب" },
  { value: "Other", ar: "منطقة أخرى" },
] as const;

export type AreaValue = (typeof ALEXANDRIA_AREAS)[number]["value"];
