import type { Dictionary } from "./types";

export const fa: Dictionary = {
  metadata: {
    title: "کالبدشکافی زمان",
    description:
      "یک پروژه‌ی مفهومی و غیررسمی: ساعتی مکانیکی که لایه به لایه باز می‌شود.",
    imageAlt:
      "ساعتی با بند چرم زرشکی و صفحه‌ای باز که چرخ‌دنده‌هایش پیداست.",
  },
  story: {
    hero: { title: "کالبدشکافی زمان", text: "اسکرول کن تا باز شود." },
    face: { title: "چهره", text: "تنها بخشی که قرار بود ببینی." },
    exploded: {
      title: "لایه به لایه",
      text: "هر قطعه منتظر قطعه‌ی دیگری است.",
    },
    back: { title: "دوباره کامل", text: "حالا می‌دانی داخلش چیست." },
    final: {
      title: "به سلیقه‌ی خودت",
      text: "یک بند انتخاب کن. ساعت را بکش تا بچرخد.",
    },
  },
  progress: "صحنه‌ها",
  strap: {
    label: "رنگ بند",
    colors: {
      burgundy: "زرشکی",
      black: "مشکی",
      navy: "سرمه‌ای",
      forest: "سبز جنگلی",
      cognac: "عسلی",
    },
  },
  turn: { label: "چرخاندن ساعت", unit: "درجه" },
  languages: "زبان",
  sound: "صدا",
  notFound: {
    title: "گم‌شده در زمان",
    text: "صفحه‌ای با این نشانی وجود ندارد.",
    home: "بازگشت به ساعت",
  },
  loading: {
    label: "در حال بارگذاری ساعت",
    failed: "ساعت بارگذاری نشد.",
    retry: "دوباره امتحان کن",
  },
  footer: {
    disclaimer:
      "این یک پروژه‌ی مفهومی و غیررسمی است و هیچ ارتباطی با Fossil یا Miyota ندارد.",
    model: "مدل سه‌بعدی:",
    author: "ساخته‌ی",
    license: "مجوز:",
    modified: "برای این سایت تغییر کرده است.",
    portfolio: "پورتفولیوی من را ببین",
  },
};
