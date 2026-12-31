/** A real picture of the flag. Windows has no flag emoji and shows the letters instead. */
export const Flag = ({ code, className = 'w-[21px]' }: { code: string; className?: string }) => (
  <img src={`/flags/${code}.svg`} alt="" width={21} height={14} className={`${className} aspect-[3/2] shrink-0 rounded-[3px] object-cover`} />
);
