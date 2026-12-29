/** "$20" for whole amounts, "$19.99" when there are cents, so a shown price is never rounded. */
export function formatMoney(cents: number, currency: string) {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
