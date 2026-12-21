import { durations, shortcode } from "../public/widget-code.js";
export const cases = [];
for (const kind of ["ten", "reaction", "cps"])
  for (const lang of ["en", "zh"])
    for (const width of [320, 520])
      for (const seconds of kind === "cps" ? durations : [5])
        cases.push({
          kind,
          lang,
          seconds,
          width,
          code: shortcode(kind, lang, seconds, width),
        });
cases.push({
  kind: "ten",
  lang: "en",
  seconds: 5,
  width: 520,
  code: '[hugh_game game="invalid" width="100" lang="pl" seconds="20"]',
});
