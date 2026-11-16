"use client";

import dictionaries from "./dictionaries.json";
import { useInterfaceStore } from "@/stores/interfaceStore";
export type Lang = "id" | "en" | "pt";
export const LANGS: { id: Lang; label: string; native: string }[] = [
  { id: "id", label: "ID", native: "Bahasa Indonesia" },
  { id: "en", label: "EN", native: "English" },
  { id: "pt", label: "PT", native: "Português" },
];
type Dict = Record<string, string>;
const DICTS = dictionaries as Record<Lang, Dict>;
export function translate(lang: Lang, key: string, vars?: Record<string, string | number>) {
  let s = DICTS[lang]?.[key] ?? DICTS.id[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
export function useI18n() {
  const lang = useInterfaceStore((s) => s.lang);
  const setLang = useInterfaceStore((s) => s.setLang);
  const t = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const L = (text: Record<Lang, string>) => text[lang] ?? text.id;
  return { lang, setLang, t, L };
}