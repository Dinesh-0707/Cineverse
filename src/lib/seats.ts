// Seat labels for a screen: rows of 10 named A1..A10, B1..B10, and so on.
// Pure (no database) so the booking action and the tests share one definition.
const SEATS_PER_ROW = 10;

export function seatLabels(totalSeats: number): string[] {
  const labels: string[] = [];
  const rows = Math.ceil(totalSeats / SEATS_PER_ROW);
  let remaining = totalSeats;
  for (let r = 0; r < rows; r++) {
    const rowLetter = String.fromCharCode(65 + r);
    const seatsInRow = Math.min(SEATS_PER_ROW, remaining);
    for (let n = 1; n <= seatsInRow; n++) labels.push(`${rowLetter}${n}`);
    remaining -= seatsInRow;
  }
  return labels;
}

// A seat label is only valid if it exists on this screen.
export function isValidSeatLabel(totalSeats: number, label: string): boolean {
  return seatLabels(totalSeats).includes(label);
}
