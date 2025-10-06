export const isNotNull = (value: string | number | null | undefined) => {
  return Number(value) || 0;
};

export const calculateDiscount = (amount: number, tax: number) => {
  return (amount * tax) / 100;
};

export const calculateDiscountV2 = (
  amount: string | number | null | undefined,
  tax: string | number | null | undefined,
) => {
  let discount = (isNotNull(amount) * isNotNull(tax)) / 100;
  let remainingAmount = isNotNull(amount) - discount;
  return { discount, remainingAmount };
};

export const calculatePercentage = (
  amount: string | number | null | undefined,
  totalAmount: string | number | null | undefined,
) => {
  const validAmount = amount != null ? Number(amount) : 0;
  const validTotalAmount = totalAmount != null ? Number(totalAmount) : 0;

  // If totalAmount is zero, avoid division by zero and return 0
  if (validTotalAmount === 0) {
    return 0;
  }
  return (
    100 -
    (isNotNull(validAmount) / isNotNull(totalAmount)) * 100
  ).toPrecision(10);
};

export const calculateTax = (amount: number, tax: number) => {
  return (amount * tax) / 100;
};

export const calculateTaxV2 = (
  amount: string | number | null | undefined,
  tax: string | number | null | undefined,
) => {
  return (isNotNull(amount) * isNotNull(tax)) / 100;
};

export interface ICalculateAllDiscountsInputs {
  tcs: string | number | null;
  tcsAmount: string | number | null;
  discount: string | number | null;
  discountAmount: string | number | null;
  totalAmount: number;
}
export interface ICalculateAllDiscountsOutput {
  allProductsAmountTotal: number | null;
}
export const CalculateAllDiscounts = ({
  tcs,
  tcsAmount,
  discount,
  discountAmount,
  totalAmount,
}: ICalculateAllDiscountsInputs): ICalculateAllDiscountsOutput => {
  let allProductsAmountTotal: number = totalAmount;

  let tcsAddedValue = 0;
  if (isNotNull(tcs) > 0) {
    tcsAddedValue = calculateDiscount(totalAmount, isNotNull(tcs));
    allProductsAmountTotal += tcsAddedValue;
  } else {
    tcsAddedValue = isNotNull(tcsAmount);
    allProductsAmountTotal += tcsAddedValue;
  }
  let discountedValue = 0;
  if (isNotNull(discount) > 0) {
    discountedValue = calculateDiscount(totalAmount, isNotNull(discount));
    allProductsAmountTotal -= discountedValue;
  } else {
    discountedValue = isNotNull(discountAmount);
    allProductsAmountTotal -= discountedValue;
  }

  return {
    allProductsAmountTotal,
  };
};

export function displayPriceFormat(value: string | number | null) {
  return isNotNull(value)
    .toString()
    .replace(/\B(?<!\.\d*)(?=(\d{3})+(?!\d))/g, ",");
}
