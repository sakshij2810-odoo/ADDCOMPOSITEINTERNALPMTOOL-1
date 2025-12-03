import { ILoadState as LoadState } from "src/redux/store.enums";
import { ITaskCategory, ITaskCategoryState } from "./taskCategory.types";

export const initialTaskCategory: ITaskCategory = {
  category_uuid: "",
  category_name: "",
  description: "",
  status: "ACTIVE",
};

export const initialTaskCategoryState: ITaskCategoryState = {
  list: [],
  totalRecords: 0,
  loading: LoadState.idle,
  TaskCategory: initialTaskCategory,
  TaskCategoryLoading: LoadState.idle,
  error: null,
};
