import { ISelectOption } from "../../constants/types";

export type ICommentModuleName =
  | "ENQUIRY"
  | "QUOTE"
  | "COSTING_SHEET"
  | "PROFORMA_INVOICE"
  | "ORDER_PROCESSING"
  | "PROJECT"
  | "TASK"

export interface ICommentField {
  moduleUUID: string;
  moduleName: ICommentModuleName;
}

export interface ICommentFieldRightPanel {
  open: boolean;
  onClose: () => void;
  moduleUUID: string;
  contentName?: string;
  moduleName: ICommentModuleName;
}

export const filter_comment_options: ISelectOption[] = [
  { label: "Enquiry", value: "ENQUIRY" },
  { label: "Quote", value: "QUOTE" },
  { label: "Costing Sheet", value: "COSTING_SHEET" },
  { label: "Proforma Invoice", value: "PROFORMA_INVOICE" },
  { label: "Order Processing", value: "ORDER_PROCESSING" },
];

export const renderTitleFromModuleName = (moduleName: string) => {
  let newString = "";
  moduleName
    .toLowerCase()
    .split("_")
    .forEach((value, idx) => {
      newString += `${idx > 0 ? " " : ""}${value.charAt(0).toUpperCase() + value.slice(1)
        }`;
    });
  return newString;
};
