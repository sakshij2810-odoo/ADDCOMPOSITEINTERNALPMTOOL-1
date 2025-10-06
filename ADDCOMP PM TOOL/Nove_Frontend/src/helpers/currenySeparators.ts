export const commaSeparatedDigits = (
  value: string | number | null | undefined | unknown,
) => {
  if (!value) return value;
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

export const removeNonNumeric = (value: string): string =>
  value.toString().replace(/[^0-9]/g, "");

export function formatWithCommas(
  amount: string | number | null | undefined | unknown,
): string {
  if (!amount) return "";
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
