/** 菩提葉小圖示：標示齋日 */
export default function BodhiLeaf({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="currentColor" d="M12 .8C13.300 4.600 21.500 5.200 21.500 11.700C21.500 16 17 18 12.800 17.800C12.700 19.800 13.200 21.500 14 23.200H12.200C11.400 21.600 11.100 19.800 11.200 17.800C7 18 2.500 16 2.500 11.700C2.500 5.200 10.700 4.600 12 .8Z" />
      <path className="stroke-card" fill="none" strokeWidth="1.300" strokeLinecap="round" d="M12 6V17M12 13.500L7.200 10.500M12 13.500L16.800 10.500" />
    </svg>
  );
}
