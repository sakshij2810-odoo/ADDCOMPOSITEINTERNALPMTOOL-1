import moment from "moment";
import { getUniqueId } from "../../helpers";
import { ITaskBoardItem } from "./taskBoard.types";

export const defaultTaskBoardItem: ITaskBoardItem = {
  id: getUniqueId(),
  task_uuid: "",
  type: "project",
  type_name: "",
  type_uuid: "",
  project_manager_uuid: null,
  project_manager: null,
  title: "",
  description: "",
  due_date: moment().add(5, "days").format("YYYY-MM-DD").toString(),
  // timeInHrs: moment().startOf("day").add(1, "minute").toString(),
  upload_file: null,
  // createdDate: moment().format("YYYY-MM-DD").toString(),
  category_name: null,
  category_uuid: null,
  assignee: [],
  time_taken: null,
  status: "TODO",
  priority: "LOW",
  parent_uuid: "",
  billing_company_uuid: "",
  billing_company_branch_name: null,
  billing_company_name: null,
  is_expanded: 0,
};
