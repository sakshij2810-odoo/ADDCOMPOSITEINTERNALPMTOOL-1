export const getInvoiceTypeOptions = (
  customerRegistrationType: string | null,
  customerAddressCountry: string | null,
  isPurchaseInvoice: boolean,
) => {
  let switchCondition;
  switch (true) {
    case customerAddressCountry !== null &&
      customerAddressCountry.toLocaleLowerCase() !== "india":
      switchCondition = "export";
      break;
    case customerRegistrationType !== null &&
      customerRegistrationType.toLocaleLowerCase() === "regular_sez":
      switchCondition = "regular_sez";
      break;
    default:
      switchCondition = "default";
  }

  switch (switchCondition) {
    case "regular_sez":
      return [
        { label: "SEZ Invoice (With IGST)", value: "SEZ_WITH_IGST" },
        { label: "SEZ Invoice (Without IGST)", value: "SEZ_WITHOUT_IGST" },
      ];

    case "export":
      return isPurchaseInvoice
        ? [
            {
              label: "Import Invoice (With IGST)",
              value: "IMPORT_WITH_IGST",
            },
            {
              label: "Import Invoice (Without IGST)",
              value: "IMPORT_WITHOUT_IGST",
            },
          ]
        : [
            {
              label: "Export Invoice (With IGST)",
              value: "EXPORT_WITH_IGST",
            },
            {
              label: "Export Invoice (Without IGST)",
              value: "EXPORT_WITHOUT_IGST",
            },
          ];

    default:
      return [
        { label: "Regular (Tax Invoice)", value: "TAX_INVOICE" },
        { label: "Bill of Supply", value: "BILL_OF_SUPPLY" },
      ];
  }
};
