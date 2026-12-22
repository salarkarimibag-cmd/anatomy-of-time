import { Experience } from "@/components/Experience";
import { Footer } from "@/components/Footer";
import { Story } from "@/components/Story";
import { LOCALES } from "@/config/locales";
import { getDictionary, getLocale } from "@/dictionaries";

export default async function Home() {
  const locale = await getLocale();
  const dictionary = await getDictionary();

  return (
    <>
      <main>
        <Experience direction={LOCALES[locale].direction}>
          <Story dictionary={dictionary} />
        </Experience>
      </main>
      <Footer words={dictionary.footer} />
    </>
  );
}
