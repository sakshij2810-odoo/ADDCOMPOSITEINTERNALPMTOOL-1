export const convertToTwoDecimals = (value: string | number) => {
  value = Number(value);
  return parseFloat(value.toFixed(2));
};
