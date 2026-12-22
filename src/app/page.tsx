import { Experience } from "@/components/Experience";
import { Footer } from "@/components/Footer";
import { Story } from "@/components/Story";

export default function Home() {
  return (
    <>
      <main>
        <Experience>
          <Story />
        </Experience>
      </main>
      <Footer />
    </>
  );
}
