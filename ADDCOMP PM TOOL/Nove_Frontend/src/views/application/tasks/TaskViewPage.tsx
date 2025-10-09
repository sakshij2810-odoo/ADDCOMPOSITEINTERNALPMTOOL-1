import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Assignment } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { IStoreState } from 'src/redux';
import { ITaskListItem } from 'src/redux/child-reducers/taskList/taskList.types';
import { useDispatchWrapper } from 'src/hooks';
import {
  clearSingleTaskListItem,
  fetchSingleTaskListAsync,
  upsertTaskListItemAsync,
} from 'src/redux/child-reducers/taskList/taskList.actions';
import { useFormik } from 'formik';
import { useBillingCompanyContext } from '../../providers/BillingCompanyProvider';
import { PageContainer } from '../../components/container/PageContainer';
import { PageLoader } from '../../components/PageLoader/PageLoader';
import { LoadState } from '../../constants/enums';
// Using CustomBreadcrumbs instead
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
// Old Breadcrumb replaced with CustomBreadcrumbs
// import { Breadcrumb } from '../../layout/fullLayout/breadcrumb/Breadcrumb';
// Using CustomBreadcrumbsProps instead
import type { BreadcrumbsLinkProps } from 'src/components/custom-breadcrumbs/types';
// Old IBreadcrumbProps replaced with BreadcrumbsLinkProps
// import { IBreadcrumbProps } from '../../layout/fullLayout/breadcrumb/IBreadcrumbProps';
import { StandardCard } from '../../components/Cards/StandardCard';
import { Box } from '@mui/material';
import { TaskDetailContent } from '../../components/TaskDetailContent';

// import { getTaskByIdAsync } from "../../redux/taskList/taskListActions";

export const TaskViewPage: React.FC = () => {
  const { taskId, type } = useParams() as {
    taskId: string;
    type: 'task' | 'subtask';
  };
  const isUpdate = taskId ? true : false;
  const { TaskListItem, TaskListLoading, error } = useSelector(
    (storeState: IStoreState) => storeState.tasks.taskList
  );

  const BCrumb: IBreadcrumbProps['items'] = [
    {
      to: '/dashboard',
      title: 'Dashboard',
    },
    {
      to: '/task-list',
      title: 'Task list',
    },
    {
      title: isUpdate ? 'View Task' : 'View Task',
    },
  ];
  const navigate = useNavigate();
  const dispatch = useDispatchWrapper();
  const { company } = useBillingCompanyContext();
  const [loading, setLoading] = useState(false);
  const [hover, setHover] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [tab, setTab] = useState(0);

  // Share Dialog state
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

  const { values, handleChange, handleSubmit, setValues, setFieldValue, errors } = useFormik({
    initialValues: TaskListItem,
    validate: (values) => {},
    onSubmit: async (values) => {
      if (company.customer_uuid && company.customer_name) {
        const finalValues = {
          ...values,
          title: editedTitle || values.title,
          // Ensure upload_file is always an array with proper format
          upload_file: (values.upload_file || []).map((file: any) => {
            if (file instanceof File) {
              // Convert File objects to a format that can be serialized
              return {
                name: file.name,
                size: file.size,
                type: file.type,
                lastModified: file.lastModified,
                // Add any other properties your server expects
              };
            }
            return file;
          }),
        };

        setLoading(true);
        dispatch(
          upsertTaskListItemAsync(
            {
              ...finalValues,
              type: values.type,
              billing_company_uuid: company.customer_uuid,
              billing_company_name: company.customer_name,
              // }),
            },
            (isSuccess) => {
              if (isSuccess) {
                navigate(`/task-list`);
              }
              setLoading(false);
            }
          )
        );
      }
    },
  });
  const [editedTitle, setEditedTitle] = useState('');

  useEffect(() => {
    setValues(TaskListItem);
  }, [TaskListItem, setValues]);

  // Sync editedTitle with values.title when values change
  useEffect(() => {
    if (values?.title) {
      setEditedTitle(values.title);
    }
  }, [values?.title]);

  useEffect(() => {
    if (taskId && type) {
      dispatch(fetchSingleTaskListAsync(taskId, type));
    }
    return () => {
      dispatch(clearSingleTaskListItem());
    };
  }, [taskId, type]);

  const handleBlur = () => {
    if (editedTitle.trim() === '') {
      setEditMode(true);
    } else {
      setEditMode(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && editedTitle.trim() !== '') {
      setEditMode(false);
    }
  };

  const handleDescriptionSave = () => {
    setEditingDescription(false);
  };

  const handleShareClick = () => {
    if (values?.task_uuid) {
      const baseUrl = window.location.origin;
      const taskUrl = `${baseUrl}/task/${values.task_uuid}`;
      setShareLink(taskUrl);
      setShareDialogOpen(true);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link: ', err);
    }
  };

  return (
    <PageLoader
      loading={TaskListLoading === LoadState.InProgress}
      error={error ? { message: error } : null}
    >
      <PageContainer title={isUpdate ? 'View Task' : 'View Task'} description="this is inner page">
        <Breadcrumb title="View Task" items={BCrumb} />
        <StandardCard sx={{ ml: 2, mr: 2 }}>
          <form onSubmit={handleSubmit}>
            <TaskDetailContent
              values={values}
              setValues={setValues}
              setFieldValue={setFieldValue}
              errors={errors}
              isUpdate={isUpdate}
              type="Task"
              hasSubtasks={values?.is_expanded === 1}
              onShareClick={handleShareClick}
              onDescriptionSave={handleDescriptionSave}
              editingDescription={editingDescription}
              setEditingDescription={setEditingDescription}
              tab={tab}
              setTab={setTab}
              handleShareClick={handleShareClick}
              handleDescriptionSave={handleDescriptionSave}
              editMode={editMode}
              setEditMode={setEditMode}
              editedTitle={editedTitle}
              setEditedTitle={setEditedTitle}
              hover={hover}
              setHover={setHover}
              handleBlur={handleBlur}
              handleKeyDown={handleKeyDown}
              shareDialogOpen={shareDialogOpen}
              setShareDialogOpen={setShareDialogOpen}
              shareLink={shareLink}
              setShareLink={setShareLink}
              linkCopied={linkCopied}
              setLinkCopied={setLinkCopied}
              handleCopyLink={handleCopyLink}
            />
          </form>
        </StandardCard>
      </PageContainer>
    </PageLoader>
  );
};
