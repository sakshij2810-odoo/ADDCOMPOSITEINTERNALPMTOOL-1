import React from "react";
import { useDispatchWrapper } from "./useDispatch";
import axios_base_api from "src/utils/axios-base-api";
import { showMessage } from "src/redux/child-reducers/messages/messages.actions";

interface IModules {
  module_uuid: string;
  module_name: string;
  submodule_name: string;
  table_name: string;
  map_column_user_uuid: any;
  column_relation_options: any;
}

interface IRoles {
  role_id: number;
  role_uuid: string;
  role_name: string;
  role_value: string;
  role_group: string;
  status: string;
  created_by_uuid: string;
  insert_ts: string;
}

export const useApprovalRefData = () => {
  const [modulesList, setModulesList] = React.useState<IModules[]>([]);
  const [rolesList, setRolesList] = React.useState<IRoles[]>([]);
  const dispatch = useDispatchWrapper();

  const fetchModules = async () => {
    try {
      const response = await axios_base_api.get("/api/v1/security/get-modules");
      setModulesList(response.data.data);
    } catch (error: any) {
      dispatch(
        showMessage({
          displayAs: "snackbar",
          message: error?.response?.data?.message || "Failed to fetch modules",
          type: "error",
        }),
      );
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await axios_base_api.get(
        "/api/v1/security/get-roles?pageNo=1&itemPerPage=1000",
      );
      setRolesList(response.data.data);
    } catch (error: any) {
      dispatch(
        showMessage({
          displayAs: "snackbar",
          message: error?.response?.data?.message || "Failed to fetch roles",
          type: "error",
        }),
      );
    }
  };

  React.useEffect(() => {
    fetchModules();
    fetchRoles();
  }, []);

  return {
    modulesList,
    rolesList,
  };
};
