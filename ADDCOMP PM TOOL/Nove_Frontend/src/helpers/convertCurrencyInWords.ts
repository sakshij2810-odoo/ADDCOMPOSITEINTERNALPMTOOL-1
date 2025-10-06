import { ToWords } from "to-words";

export const convertCurrencyInWords = (
  amount: string | number,
  currencyType: string,
) => {
  const toWords = new ToWords();
  const numberAmount = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(numberAmount)) {
    throw new Error("Invalid amount");
  }

  let currencyOptions;
  if (currencyType.toLowerCase() === "dollar") {
    currencyOptions = {
      name: "Dollar",
      plural: "Dollars",
      symbol: "$",
      fractionalUnit: {
        name: "Cent",
        plural: "Cents",
        symbol: "¢",
      },
    };
  } else if (currencyType.toLowerCase() === "rupees") {
    currencyOptions = {
      name: "Rupee",
      plural: "Rupees",
      symbol: "₹",
      fractionalUnit: {
        name: "Paisa",
        plural: "Paise",
        symbol: "",
      },
    };
  } else {
    currencyOptions = {
      name: "Rupee",
      plural: "Rupees",
      symbol: "₹",
      fractionalUnit: {
        name: "Paisa",
        plural: "Paise",
        symbol: "",
      },
    };
  }

  const convertedAmount = toWords.convert(numberAmount, {
    currency: true,
    currencyOptions: currencyOptions,
  });

  return convertedAmount;
};
