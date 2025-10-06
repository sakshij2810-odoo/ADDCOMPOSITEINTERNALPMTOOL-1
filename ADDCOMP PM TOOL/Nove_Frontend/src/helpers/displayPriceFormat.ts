import { isNotNull } from "./isNotNull";

export function displayPriceFormat(value: string | number | null) {
  return isNotNull(value)
    .toString()
    .replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ",");
}

export function formatAmount(amount: number) {
  return new Intl.NumberFormat("en-IN").format(amount);
}

export function formatIndianAmount(amount: number) {
  // Handle invalid inputs
  if (isNaN(amount) || amount === null || amount === undefined) {
    return "0.00";
  }

  const x = amount.toString().split(".");
  let integerPart = x[0];
  let lastThree = integerPart.slice(-3);
  let otherNumbers = integerPart.slice(0, -3);

  let formatted;
  if (otherNumbers !== "") {
    formatted =
      otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
  } else {
    formatted = lastThree;
  }

  // Always show two decimal places
  if (x.length > 1) {
    const decimalPart = x[1].padEnd(2, "0"); // Pad with zeros to ensure 2 decimal places
    return formatted + "." + decimalPart;
  } else {
    return formatted + ".00"; // Add .00 if no decimal part
  }
}

/**
 * Formats a number to Indian number system (thousands, lakhs, crores)
 * Examples: 1000 -> 1,000, 100000 -> 1,00,000, 10000000 -> 1,00,00,000
 */
export function displayIndianPriceFormat(
  value: string | number | null,
): string {
  if (!isNotNull(value)) {
    return "0";
  }

  const numValue =
    typeof value === "string" ? parseFloat(value) : Number(value);

  if (isNaN(numValue)) {
    return "0";
  }

  // Convert to string and split by decimal point
  const parts = numValue.toString().split(".");
  const integerPart = parts[0];
  const decimalPart = parts[1] || "";

  // Format integer part with Indian number system
  let formattedInteger = "";
  const length = integerPart.length;

  // Handle numbers less than 1000
  if (length <= 3) {
    formattedInteger = integerPart;
  } else {
    // For numbers >= 1000, start from right and add commas
    let count = 0;
    for (let i = length - 1; i >= 0; i--) {
      if (count === 3) {
        formattedInteger = "," + formattedInteger;
        count = 0;
      }
      formattedInteger = integerPart[i] + formattedInteger;
      count++;
    }
  }

  // Add decimal part if exists
  return decimalPart ? `${formattedInteger}.${decimalPart}` : formattedInteger;
}

/**
 * Formats a number to Indian number system with currency symbol
 */
export function displayIndianCurrencyFormat(
  value: string | number | null,
  currency: string = "₹",
): string {
  const formattedValue = displayIndianPriceFormat(value);
  return `${currency}${formattedValue}`;
}
