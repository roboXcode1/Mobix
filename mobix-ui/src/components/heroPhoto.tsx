/** The banner photo. It's Apple's press image of the iPhone 17 Pro: replace it with a licensed copy before publishing. */
export function HeroPhoto({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="https://www.apple.com/newsroom/images/2025/09/apple-unveils-iphone-17-pro-and-iphone-17-pro-max/article/Apple-iPhone-17-Pro-color-lineup-250909_inline.jpg.large.jpg"
      alt="iPhone 17 Pro in three colours" referrerPolicy="no-referrer" className={`object-contain mix-blend-lighten ${className}`}
      onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
  );
}
