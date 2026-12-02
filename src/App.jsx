import AsciiHero from "./components/AsciiHero";
import Dissolve from "./components/Dissolve";
import Explain from "./components/Explain";
import Features from "./components/Features";
import Chat from "./components/Chat";

export default function App() {
  return (
    <>
      <AsciiHero />
      <Dissolve />
      <div className="relative">
        <Explain />
        <Features />
        <Chat />
      </div>
    </>
  );
}