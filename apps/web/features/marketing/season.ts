// December 15 through January 1, every year, in the visitor's own time zone.
export function isChristmasSeason(date: Date) {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day === 1);
}
