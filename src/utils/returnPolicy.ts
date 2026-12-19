// Single source of truth for the exchange/return policy text printed on EVERY receipt
// (thermal sale, reprints, gift, exchange, layaway/pay-later, invoice, estimate).
// All generators call getExchangePolicyLines(transactionDate) so the wording stays identical.
//
// The holiday line is time-sensitive: it prints only when the TRANSACTION date (not "today")
// falls between Nov 15 and Dec 24 in America/Toronto, every year automatically. Reprints pass
// the original transaction's created_at, so an old receipt reprinted in January still shows the
// line exactly as it would have at the time of sale.

const EXCHANGE_POLICY_HEADER = 'EXCHANGE POLICY';

const EXCHANGE_POLICY_BODY = [
  'Refund to original payment, or exchange, within 14 days of purchase with this receipt.',
  'Items must be new, unworn and unused, with tags and original packaging.',
  'Final sale: gloves, sale items, custom or personalized items, gift cards, underwear, socks and mouthguards.',
  'Defective item? Contact us.',
];

const HOLIDAY_GIFT_LINE =
  'HOLIDAY GIFTS: purchases from Nov 15 to Dec 24 may be exchanged or credited (no cash or card refund) until Jan 15.';

// True when `date` (evaluated in America/Toronto) is Nov 15 through Dec 24 inclusive, any year.
export const isHolidayGiftPeriod = (date: Date): boolean => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Toronto',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  return (month === 11 && day >= 15) || (month === 12 && day <= 24);
};

// The full policy block as an array of lines, with the holiday line appended only in-window.
export const getExchangePolicyLines = (transactionDate: Date): string[] => {
  const lines = [EXCHANGE_POLICY_HEADER, ...EXCHANGE_POLICY_BODY];
  if (isHolidayGiftPeriod(transactionDate)) lines.push(HOLIDAY_GIFT_LINE);
  return lines;
};
