export default function HomeExplainerArt({ step }: { step: "find" | "message" | "pay" }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 160 128" fill="none" stroke="#092c20" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
      {step === "find" && <>
        <rect x="13" y="53" width="94" height="57" rx="10" fill="#fdfdf5" />
        <path d="M28 72h30" stroke="#ebcd4a" strokeWidth="9" />
        <path d="M28 92h51" stroke="#80be94" strokeWidth="9" />
        <path d="m108 75 31 27" strokeWidth="9" />
        <circle cx="96" cy="57" r="29" fill="#abe9bd" />
        <path d="M76 56a20 20 0 0 1 20-20" stroke="#f6fff0" />
        <path d="m118 26 4-14m5 19 10-10m-4 18 13-3" stroke="#eccd4d" />
      </>}
      {step === "message" && <>
        <path d="M40 28h38a28 28 0 0 1 0 56H42L17 97l5-21a28 28 0 0 1 18-48Z" fill="#fdfdf5" />
        <path d="M92 57h24a28 28 0 0 1 19 48l4 17-23-9H92a28 28 0 0 1 0-56Z" fill="#abe9bd" />
        <path d="m90 85 9 9 18-20" />
        <path d="M44 55h.1M61 55h.1M78 55h.1" strokeWidth="8" />
        <path d="m118 34 4-13m5 19 10-10m-4 18 13-3" stroke="#eccd4d" />
      </>}
      {step === "pay" && <>
        <path d="M80 21c13 10 28 14 44 16v19c0 28-15 46-44 61-28-15-44-33-44-61V37c16-2 31-6 44-16Z" fill="#abe9bd" />
        <path d="m61 65 14 14 24-27" strokeWidth="5.5" />
        <path d="M124 12c2 11 6 16 16 19-10 3-14 8-16 19-3-11-7-16-17-19 10-3 14-8 17-19Z" fill="#f5dc60" />
      </>}
    </svg>
  );
}
