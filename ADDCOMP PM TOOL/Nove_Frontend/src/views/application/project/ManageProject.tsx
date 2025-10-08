import { Button, Grid, Stack } from "@mui/material";
import { useFormik } from "formik";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { UsersAutoSearch } from "../../components/AutoCompleteSearches/UsersAutoSearch";
import { StandardCard } from "../../components/Cards";
import LoadingDialog from "../../components/Dialogs/LoadingDialog";
import { PageLoader } from "../../components/PageLoader/PageLoader";
import { TextFieldWithLabel } from "../../components/TextFieldWithLabel/TextFieldWithLabel";
import { PageContainer } from "../../components/container/PageContainer";
import {
  ControlledCustomSelect,
  CustomFormLabel,
  CustomTextField,
} from "../../components/formsComponents";
import { CustomDatePicker } from "../../components/formsComponents/CustomDatePicker";
import { LoadState, MODULE_IDS } from "../../constants/enums";
import { useDispatchWrapper } from "../../hooks";
import { Breadcrumb } from "../../layout/fullLayout/breadcrumb/Breadcrumb";
import { IBreadcrumbProps } from "../../layout/fullLayout/breadcrumb/IBreadcrumbProps";
import { IStoreState } from "../../redux/initialStoreState";
import {
  clearProject,
  fetchProjectAsync,
  upsertProjectAsync,
} from "../../redux/projects/projectActions";
import { TabsList } from "../../components/Tabs/TabsList";
import { TabPanel } from "../../components/Tabs/TabPanel";
import { Person } from "@mui/icons-material";
import { ITab } from "../../components/Tabs/TabsList.types";
import { ProjectTeamList } from "../../components/ProjectTeam/ProjectTeamList";
import { error_message } from "../../constants/constants";
import { useBillingCompanyContext } from "../../providers";
import { IProject } from "../../redux/projects/project.types";
import { AddTaskWithAiDialog } from "./Dialog/AddTaskWithAiDialog";
import { RoleBasedCustomButton } from "../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";

export const ManageProject = () => {
  const { projectUUID } = useParams() as { projectUUID?: string };
  const isUpdate = projectUUID ? true : false;
  const BCrumb: IBreadcrumbProps["items"] = [
    {
      to: "/dashboard",
      title: "Dashboard",
    },
    {
      to: "/projects",
      title: "projects",
    },
    {
      title: isUpdate ? "Edit Project" : "Create Project",
    },
  ];
  const dispatch = useDispatchWrapper();
  const navigate = useNavigate();
  const userBillingInfo = useBillingCompanyContext();
  const { project, error, projectLoading } = useSelector(
    (storeState: IStoreState) => storeState.projects,
  );

  const [open, setOpen] = React.useState<IProject | null>(null);
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);

  const { comapny } = useBillingCompanyContext();

  const [loading, setLoading] = useState(false);

  const {
    values,
    errors,
    setValues,
    handleChange,
    handleSubmit,
    setFieldValue,
  } = useFormik({
    initialValues: project,
    validate: (values) => {
      const errors: any = {};
      if (!values.project_name) {
        errors.project_name = error_message.required;
      }

      return errors;
    },
    onSubmit: async (values) => {
      setLoading(true);
      try {
        dispatch(
          upsertProjectAsync(values, (isSuccess) => {
            if (isSuccess) {
              navigate(`/project-list`);
            }
          }),
        );
      } finally {
        setLoading(false);
      }
    },
  });

  useEffect(() => {
    setValues(project);
  }, [project]);
  useEffect(() => {
    if (projectUUID && comapny.customer_uuid) {
      dispatch(fetchProjectAsync(projectUUID, comapny.customer_uuid));
    }
  }, [projectUUID]);

  useEffect(() => {
    return () => {
      dispatch(clearProject());
    };
  }, []);

  //************Tabs start*************/
  const [selectedTab, setSelectedTab] = React.useState(0);

  const [tabList, setTabList] = React.useState<ITab[]>([]);
  const changeEnquiryTabsList = () => {
    let tabData: ITab[] = [
      {
        label: "Project Team",
        icon: <Person />,
      },
    ];
    setTabList(tabData);
  };

  React.useEffect(() => {
    changeEnquiryTabsList();
  }, []);

  React.useEffect(() => {
    let newValues = { ...project };
    if (!values.billing_company_uuid) {
      newValues = {
        ...newValues,
        billing_company_name: comapny.customer_name,
        billing_company_uuid: comapny.customer_uuid as string,
      };
    }
    setValues(newValues);
  }, [project, comapny]);

  const handleTabChange = (
    event: React.SyntheticEvent<Element, Event>,
    value: number,
  ) => {
    setSelectedTab(value);
  };
  //   tabs logic ends

  return (
    <PageLoader
      loading={projectLoading === LoadState.InProgress}
      error={error ? { message: error } : null}
    >
      <PageContainer
        title={isUpdate ? "Update Project" : "Create Project"}
        description="this is inner page"
      >
        <Breadcrumb title="Manage User Project" items={BCrumb} />
        <StandardCard
          sx={{ ml: 2, mr: 2 }}
          heading={`${isUpdate ? "Update" : "Create"} Project`}
        >
          <form onSubmit={handleSubmit}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <TextFieldWithLabel
                  heading={"Project Name"}
                  type="text"
                  id="project_name"
                  fullWidth
                  value={values.project_name}
                  error={errors.project_name ? true : false}
                  helperText={errors.project_name}
                  onChange={handleChange}
                />
              </Grid>
              {false && (
                <Grid item xs={12} md={3}>
                  <CustomFormLabel>Billing Name</CustomFormLabel>
                  <CustomTextField
                    name="billing_company_name"
                    variant="outlined"
                    size="small"
                    type="text"
                    fullWidth
                    value={values.billing_company_name}
                    onChange={handleChange}
                    error={errors.billing_company_name ? true : false}
                    helperText={errors.billing_company_name}
                  />
                </Grid>
              )}
              <Grid item xs={12} md={3}>
                <TextFieldWithLabel
                  heading={"Legal Entity"}
                  type="text"
                  id="legal_entity"
                  fullWidth
                  value={values.legal_entity}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <CustomFormLabel>Project Manager</CustomFormLabel>
                <UsersAutoSearch
                  value={{
                    name: values.project_manager_name as string,
                    uuid: values.project_manager_uuid as string,
                  }}
                  onSelect={(newValue) => {
                    setValues({
                      ...values,
                      project_manager_name:
                        `${newValue.first_name} ${newValue.last_name || ""}`.trim(),
                      project_manager_uuid: newValue.user_uuid as string,
                    });
                  }}
                  roleValue={["PROJECT_MANAGER", "ADMIN"]}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <CustomFormLabel>Finance Manager</CustomFormLabel>
                <UsersAutoSearch
                  value={{
                    name: values.finance_manager_name as string,
                    uuid: values.finance_manager_uuid as string,
                  }}
                  onSelect={(newValue) => {
                    setValues({
                      ...values,
                      finance_manager_name:
                        `${newValue.first_name} ${newValue.last_name || ""}`.trim(),
                      finance_manager_uuid: newValue.user_uuid as string,
                    });
                  }}
                  billing_company_uuid={comapny.customer_uuid || ""}
                  roleValue={["FINANCE_MANAGER", "ADMIN"]}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <CustomFormLabel>Start Date</CustomFormLabel>
                <CustomDatePicker
                  value={values.start_date as string}
                  onChange={(value, formattedValue) => {
                    setFieldValue("start_date", formattedValue);
                  }}
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <CustomFormLabel>End Date</CustomFormLabel>
                <CustomDatePicker
                  value={values.end_date as string}
                  onChange={(value, formattedValue) => {
                    setFieldValue("end_date", formattedValue);
                  }}
                  fullWidth
                />
              </Grid>
              {/* <Grid item xs={12} md={3}>
                <CustomFormLabel>Status</CustomFormLabel>
                <ControlledCustomSelect
                  variant="outlined"
                  size="small"
                  fullWidth
                  displayEmpty
                  value={values.status}
                  onChange={(e) => {
                    setFieldValue("status", e.target.value);
                  }}
                  placeholder="Select One"
                  options={["ACTIVE", "INACTIVE"].map((item) => {
                    return {
                      label: item,
                      value: item,
                    };
                  })}
                />
              </Grid> */}

              <Grid item xs={12}>
                <TextFieldWithLabel
                  heading={"Remarks"}
                  type="text"
                  id="remarks"
                  multiline
                  rows={4}
                  fullWidth
                  value={values.remarks}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>
            <Stack direction={"row"} spacing={2} marginTop={4}>
              {/* <Button
								type="submit"
								disabled={loading}
								variant="contained"
							>
								Save
							</Button> */}
              <RoleBasedCustomButton
                moduleId={MODULE_IDS.PROJECT}
                variant="contained"
                disabled={loading}
                onClick={() => handleSubmit()}
              >
                Save
              </RoleBasedCustomButton>
              <LoadingDialog open={loading} />
            </Stack>
          </form>
        </StandardCard>

        {/********** Tabs start from here *********/}
        {projectUUID && (
          <>
            <TabsList
              selectedTab={selectedTab}
              tabs={tabList}
              onChange={handleTabChange}
              sx={{ ml: 2, mr: 2, mt: 2 }}
            />
            <StandardCard sx={{ ml: 2, mr: 2, mt: 1 }}>
              <TabPanel value={selectedTab} index={0}>
                <ProjectTeamList
                  projectDetails={{
                    name: values.project_name,
                    uuid: values.project_uuid,
                  }}
                />
              </TabPanel>
              <LoadingDialog open={loading} />
            </StandardCard>
          </>
        )}

        {open && (
          <AddTaskWithAiDialog
            open={true}
            data={open}
            onClose={() => setOpen(null)}
          />
        )}
      </PageContainer>
    </PageLoader>
  );
};
