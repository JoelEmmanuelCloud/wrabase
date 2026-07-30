import Image from "next/image";

const ICON_RATIO = 525 / 350;
const WORDMARK_RATIO = 1224 / 212;

export function WrabaseMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="relative inline-block shrink-0"
      style={{ width: size * ICON_RATIO, height: size }}
    >
      <Image
        src="/icon-black.png"
        alt=""
        fill
        className="object-contain dark:hidden"
        priority
      />
      <Image
        src="/icon-white.png"
        alt=""
        fill
        className="hidden object-contain dark:block"
        priority
      />
    </span>
  );
}

export function WrabaseWordmark({ height = 24 }: { height?: number }) {
  return (
    <span className="relative inline-block" style={{ height, width: height * WORDMARK_RATIO }}>
      <Image
        src="/wordmark-black.png"
        alt="Wrabase"
        fill
        className="object-contain object-left dark:hidden"
        priority
      />
      <Image
        src="/wordmark-white.png"
        alt="Wrabase"
        fill
        className="hidden object-contain object-left dark:block"
        priority
      />
    </span>
  );
}
