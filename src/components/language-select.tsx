import { useTranslation } from "react-i18next";
import { changeLanguage, type Language, languages } from "@/i18n";
import { Select } from "./ui/input";

export function LanguageSelect() {
  const { t, i18n } = useTranslation();
  return (
    <Select
      aria-label={t("nav.language")}
      value={i18n.language}
      onChange={(event) => changeLanguage(event.target.value as Language)}
    >
      {Object.entries(languages).map(([code, name]) => (
        <option key={code} value={code} lang={code}>
          {name}
        </option>
      ))}
    </Select>
  );
}
