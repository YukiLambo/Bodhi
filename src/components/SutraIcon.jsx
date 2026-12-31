/** 經藏圖示：展開的經書上，一朵蓮花升起。介面與 lucide 圖示相同 */
export default function SutraIcon({ size = 24, strokeWidth = 1.7, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 1.800C9.700 4.600 9.700 8.300 12 11C14.300 8.300 14.300 4.600 12 1.800Z" />
      <path d="M9.800 5C8.300 4.300 6.900 4.100 5.500 4.300C5.800 8 8.300 10.600 12 11C15.700 10.600 18.200 8 18.500 4.300C17.100 4.100 15.700 4.300 14.200 5" />
      <path d="M12 15.500C9.200 13.600 5.900 13 2.500 13.500V20.500C5.900 20 9.200 20.600 12 22.300C14.800 20.600 18.100 20 21.500 20.500V13.500C18.100 13 14.800 13.600 12 15.500ZM12 15.500V22.300" />
    </svg>
  );
}
