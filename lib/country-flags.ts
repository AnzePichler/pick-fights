// Available local 4:3 SVG assets. Keep unknown flags on their existing source.
const localFlags = new Set(["ad", "ae", "af", "ag", "ai", "am", "ao", "aq", "ar", "arab", "asean", "at", "au", "aw", "ax", "az", "ba", "bb", "bd", "be", "bf", "bh", "bi", "bj", "bl", "bm", "bo", "bq", "br", "bs", "bt", "bw", "by", "bz", "ca", "cc", "cefta", "cf", "cg", "ch", "ci", "cl", "cm", "cn", "co", "cp", "cu", "cv", "cw", "cx", "cy", "de", "dg", "dj", "dk", "dm", "dz", "eac", "ec", "ee", "eg", "er", "es", "es-ct", "es-ga", "es-pv", "eu", "fi", "fj", "fk", "fm", "fr", "ga", "gb", "gb-eng", "gb-nir", "gb-sct", "gd", "ge", "gf", "gg", "gi", "gl", "gm", "gn", "gp", "gr", "gs", "gt", "gu", "gw", "hk", "hm", "hn", "hr", "ht", "ic", "id", "ie", "il", "im", "io", "iq", "ir", "is", "it", "jm", "jo", "jp", "ke", "kg", "ki", "km", "kn", "kp", "kr", "ky", "kz", "la", "lb", "lc", "lk", "lr", "ls", "lt", "lu", "ly", "ma", "mc", "md", "me", "mg", "mh", "mk", "ml", "mm", "mo", "mp", "mq", "mr", "ms", "mu", "mv", "mw", "mx", "my", "na", "nc", "ne", "nf", "ng", "nl", "no", "np", "nr", "nu", "om", "pa", "pc", "pe", "pf", "ph", "pk", "pl", "pm", "pn", "ps", "pt", "pw", "py", "qa", "ro", "rs", "ru", "rw", "sa", "sc", "sd", "se", "sg", "sh", "sh-ac", "sh-ta", "si", "sj", "sk", "sm", "sn", "so", "sr", "ss", "sv", "sx", "sy", "sz", "tc", "tf", "tg", "th", "tj", "tk", "tm", "tn", "to", "tr", "tt", "tw", "tz", "ua", "ug", "um", "us", "uy", "uz", "va", "vc", "vg", "vi", "vn", "vu", "wf", "xk", "xx", "ye", "yt", "za", "zw"]);

const normalizeCountry = (value: string) => value.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9]/g, "");
const countryCodes = new Map<string, string>();
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
for (const code of localFlags) {
  countryCodes.set(normalizeCountry(code), code);
  if (/^[a-z]{2}$/.test(code)) {
    const name = regionNames.of(code.toUpperCase());
    if (name) countryCodes.set(normalizeCountry(name), code);
  }
}
for (const [name, code] of Object.entries({
  England: "gb-eng", Scotland: "gb-sct", "Northern Ireland": "gb-nir",
  UK: "gb", "United Kingdom": "gb", "Great Britain": "gb", USA: "us",
  "United States of America": "us", "South Korea": "kr", "Republic of Korea": "kr",
  "North Korea": "kp", Russia: "ru", "Czech Republic": "cz", Turkey: "tr",
  "Ivory Coast": "ci", "Democratic Republic of the Congo": "cd",
  "Republic of the Congo": "cg", "United Arab Emirates": "ae",
})) {
  if (localFlags.has(code)) countryCodes.set(normalizeCountry(name), code);
}

export function countryFlagSource(value: string | null | undefined, country?: string | null): string {
  if (!value?.trim()) {
    const code = country ? countryCodes.get(normalizeCountry(country)) : undefined;
    return code ? `/flags/${code}.svg` : "";
  }
  try {
    const url = new URL(value, "https://local.invalid");
    const supported = ["flagcdn.com", "ufc.com", "www.ufc.com", "local.invalid"].includes(url.hostname);
    const code = url.pathname.match(/\/([a-z]{2}(?:-[a-z0-9]+)?)\.(?:png|svg)$/i)?.[1]?.toLowerCase();
    return supported && code && localFlags.has(code) ? `/flags/${code}.svg` : value;
  } catch {
    return value;
  }
}
