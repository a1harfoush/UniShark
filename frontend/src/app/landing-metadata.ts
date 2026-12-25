const home = "https://unishark.harfoush.dev/";
const languages = { en: home, ar: home + "ar", "x-default": home };

export function landingAlternates(language: "en" | "ar") {
  return { canonical: languages[language], languages };
}
