import { describe, expect, it } from "vitest";
import i18n, { changeLanguage, firstLanguage } from "@/i18n";
import { en } from "@/i18n/en";
import { vi } from "@/i18n/vi";
import { formatDateTime, formatDay, formatNumber } from "@/lib/format";

/** Every text by its key, without the singular that Vietnamese does not have. */
function flatten(tree: object, prefix = ""): Map<string, string> {
  return new Map(
    Object.entries(tree)
      .flatMap(([key, value]: [string, string | object]) =>
        typeof value === "string"
          ? [[prefix + key, value] as const]
          : [...flatten(value, `${prefix}${key}.`)],
      )
      .filter(([key]) => !key.endsWith("_one")),
  );
}
const holes = (text = "") => [...text.matchAll(/{{(\w+)}}/g)].map(([, name]) => name).sort();

describe("texts", () => {
  it("has the same texts with the same values in both languages", () => {
    const [english, vietnamese] = [flatten(en), flatten(vi)];
    expect([...vietnamese.keys()].sort()).toEqual([...english.keys()].sort());
    for (const [key, text] of english) expect(holes(vietnamese.get(key)), key).toEqual(holes(text));
  });

  it("starts in the first language of the browser that there is", () => {
    expect(firstLanguage(["fr-FR", "vi-VN", "en"])).toBe("vi");
    expect(firstLanguage(["fr"])).toBe("en");
    changeLanguage("vi");
    expect(firstLanguage(["en"])).toBe("vi");
    expect(document.documentElement.lang).toBe("vi");
  });
});

describe("format", () => {
  it("writes numbers and days as the language does", async () => {
    expect(formatNumber(1234)).toBe("1,234");
    expect(formatDay("2026-12-30")).toBe("Dec 30");
    await i18n.changeLanguage("vi");
    expect(formatNumber(1234)).toBe("1.234");
  });

  it("reads the time of the server as UTC, and leaves out what is missing", () => {
    const expected = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
    expect(formatDateTime("2026-12-30 08:15:00")).toBe(
      expected.format(new Date("2026-12-30T08:15:00Z")),
    );
    expect(formatDateTime("")).toBe("");
  });
});
