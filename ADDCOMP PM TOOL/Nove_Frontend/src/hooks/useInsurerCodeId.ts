import { useSelector } from "react-redux";
import { IStoreState } from "../redux/store.types";

export const useInsurerCodeId = () => {
  return useSelector((storeState: IStoreState) => 1);
};
