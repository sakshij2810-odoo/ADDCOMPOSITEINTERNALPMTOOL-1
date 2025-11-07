import axios, { AxiosError, AxiosRequestConfig } from 'axios';

import { paths } from 'src/routes/paths';

import { CONFIG } from 'src/config-global';

// eslint-disable-next-line import/no-cycle
import { clearUserSession } from 'src/auth/context/jwt';

// Private Api ----------------------------------------------------------------------

export const axios_public_api = axios.create({ baseURL: CONFIG.serverBaseUrl });

// Private Api ----------------------------------------------------------------------

const axios_base_api = axios.create({ baseURL: CONFIG.serverBaseUrl });

axios_base_api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      clearUserSession();
      window.location.href = paths.auth.jwt.signIn;
    }
    return Promise.reject((error.response && error.response.data) || 'Something went wrong!');
  }
);

export const fetcherV2 = async (args: string | [string, AxiosRequestConfig]) => {
  try {
    const [url, config] = Array.isArray(args) ? args : [args];

    const res = await axios_base_api.get(url, { ...config });

    return res.data;
  } catch (error) {
    console.error('Failed to fetch:', error);
    throw error;
  }
};

export default axios_base_api;

// ----------------------------------------------------------------------

export const server_base_endpoints = {
  analytics: {
    get_analytics: '/api/v1/analytics/get-analytics',
  },
  general: {
    upload_files: '/api/v1/general/upload-files',

    file_explorer: '/api/v1/general/file-explorer',
    file_move: '/api/v1/general/file-move',
    file_rename_folder: '/api/v1/general/file-rename-folder',
    file_rename: '/api/v1/general/file-rename',
    get_record_counts: '/api/v1/general/get-record-counts',
    download_files: '/api/v1/general/download-files',
    get_country_state: '/api/v1/general/get-country-state',
    get_table_or_column_name: '/api/v1/general/get-table-or-column-name',
    get_process: '/api/v1/general/get-process',
  },
  auth: {
    sign_in: '/api/v1/authentication/login',
    sign_up: '/api/v1/authentication/signup',
    validate_otp: '/api/v1/authentication/validate-otp-get-token',
    forget_password: '/api/v1/authentication/forgot-password',
    reset_password: '/api/v1/authentication/reset-password',
  },
  users: {
    get_users: '/api/v1/user/get-user',
    upsert_profile: '/api/v1/user/update-profile',
    create_new_user: '/api/v1/user/upsert-user',
  },
  approvals: {
    get_approvals_count: '/api/v1/approval/get-approval-count',
    upsert_approvals_count: '/api/v1/approval/insert-approval-count',
  },
  leads: {
    leads: {
      upsert_public_leads: '/api/v1/lead/upsert-lead',
      upsert_private_leads: '/api/v1/lead/auth-upsert-lead',
      get_private_leads: '/api/v1/lead/get-leads',
      get_private_lead_suggestions: '/api/v1/lead/lead-suggestion',
      get_private_lead_reports: '/api/v1/lead/lead-reports',
      sign_document: '/api/v1/lead/sign-document',
      signature_history: '/api/v1/lead/signature-history',
      generate_signed_document: '/api/v1/lead/generate-signed-document',
      get_retainer_agreement: '/api/v1/lead/get-retainer',
      upsert_retainer_agreement: '/api/v1/lead/retainer',
      regenerate_ai_report_summary: '/api/v1/lead/fetch-graphs-from-lead-data',
      get_ai_report_summary: '/api/v1/lead/get-lead-graph-data',
      extract_lead_with_genai: '/api/v1/lead/extract-lead-with-genai',
    },
    crs_draws: {
      upsert_crs_draws: '/api/v1/lead/edit-crs_draws',
      get_crs_draws: '/api/v1/lead/get-crs_draws',
    },
    noc_codes: {
      upsert_noc_codes: '/api/v1/lead/edit-noc_codes',
      get_noc_codes: '/api/v1/lead/get-noc_codes',
    },
    study_program: {
      upsert_study_programs: '/api/v1/lead/edit-study',
      get_study_programs: '/api/v1/lead/get-study',
    },
  },
  history: {
    get_history: '/api/v1/history/get-history',
  },
  comments: {
    upsert_commnet: '/api/v1/comment/upsert-comment',
    get_commnet: '/api/v1/comment/get-comment',
  },
  configurations: {
    company: {
      upsert_company_private_info: '/api/v1/companyInformation/upsert-company-information',
      get_company_private_info: '/api/v1/companyInformation/get-company-information',
      get_public_company_information: '/api/v1/companyInformation/get-public-company-information',
    },
  },
  security: {
    get_roles: '/api/v1/security/get-user-roles',
    upsert_roles: '/api/v1/security/upsert-roles',
    get_role_groups: '/api/v1/security/get-role-group',
    upsert_role_group: '/api/v1/security/upsert-role-group',
    upsert_rmcap: '/api/v1/security/upsert-role-module-content-access-permission',
  },
  questionnaire: {
    upsert_questionnaire: '/api/v1/questionnaire/upsert-questionnaire',
    duplicate_questionnaire: '/api/v1/questionnaire/duplicate-questionnaire',

    get_questionnaire: '/api/v1/questionnaire/get-questionnaire',
    upsert_question: '/api/v1/questionnaire/upsert-question',
    get_question: '/api/v1/questionnaire/get-question',
    upsert_answer: '/api/v1/questionnaire/upsert-answer',
    get_answer: '/api/v1/questionnaire/get-answer',
    upsert_questions_options: '/api/v1/questionnaire/upsert-questions-options',
    get_questions_options: '/api/v1/questionnaire/get-questions-options',
    get_question_with_answer: '/api/v1/questionnaire/get-question-answer',
  },
  services: {
    get_public_service: '/api/v1/services/get-services-public',
    get_service: '/api/v1/services/get-services',
    upsert_service: '/api/v1/services/create-services',
  },
  customers: {
    upsert_customer: '/api/v1/customer/upsert-customer',
    get_customers: '/api/v1/customer/get-customer',
    upsert_customer_service: '/api/v1/customer/upsert-customer-service',
    get_customer_services: '/api/v1/customer/get-customer-service',
    upsert_customer_automation: '/api/v1/customer/upsert-customer-automation',
    get_customer_automation: '/api/v1/customer/get-customer-automation',
    upsert_customer_invoice: '/api/v1/customer/upsert-customer-invoice',
    get_customer_invoice: '/api/v1/customer/get-customer-invoice',
  },
  data_management: {
    upsert_branch: '/api/v1/branch/upsert-branch',
    get_branch: '/api/v1/branch/get-branches',
  },
  conversations: {
    get_conversation: '/api/v1/conversation/get-conversation',
    upsert_messages: '/api/v1/conversation/upsert-messages',
    get_messages: '/api/v1/conversation/get-messages',
  },
  google_chat: {
    get_my_spaces: '/api/v1/user-google-chat/my-spaces',
    get_space_members: '/api/v1/user-google-chat/space/{spaceName}/members',
    get_space_messages: '/api/v1/user-google-chat/space/{spaceName}/messages',
    send_message: '/api/v1/user-google-chat/space/{spaceName}/send-message',
    sync_to_conversation: '/api/v1/user-google-chat/sync-to-conversation',
  },
  workflow: {
    get_apis_endpoints: '/api/v1/workflow/get-apis-endpoints',
    get_workflow_basic: '/api/v1/workflow/get-workflow-basic',
    upsert_workflow_action_email: '/api/v1/workflow/upsert-workflow-action-email',
    upsert_workflow_action: '/api/v1/workflow/upsert-workflow-action',
    upsert_workflow_condition: '/api/v1/workflow/upsert-workflow-condition',
    upsert_workflow_basic: '/api/v1/workflow/upsert-workflow-basic',
    upsert_workflow_all_definition: '/api/v1/workflow/get-workflow-all-definition',
  },
  tasks: {
    upsert_task_module_wise: '/api/v1/tasks/create-task-module-wise',
    get_task_module_wise: '/api/v1/tasks/get-task-module-wise',
    get_task_status: '/api/v1/tasks/get-task-status',
  },
  projects: {
    upsert_project: '/api/v1/project',
    get_projects: '/api/v1/project',
    get_project_status: '/api/v1/project/statuses/list',
  },
  template: {
    get_templates: '/api/v1/template/get-templates',
    edit_template: '/api/v1/template/edit-template',
    render_template: '/api/v1/template/render-template',
    get_sql_view_or_columns: '/api/v1/template/get-sql-view-or-columns',
    upsert_sql_view_or_columns: '/api/v1/template/upsert-sql-view-or-columns',
    create_document_template: '/api/v1/template/create-document-template',
    get_document_template: '/api/v1/template/get-document-template',
  },
};

export const consoleAxiosErrors = (error: Error) => {
  if (axios.isAxiosError(error)) {
    console.error('Axios error occurred:', error.message);
    if (error.response) {
      console.error('Axios error Response status:', error.response.status);
      console.error('Axios error Response data:', error.response.data);
    } else if (error.request) {
      console.error('Axios error No response received:', error.request);
    } else {
      console.error('Axios error Request configuration error:', error.message);
    }
  } else {
    console.error('Non-Axios error occurred:', error);
  }
};

export const axios_Loading_messages = {
  save: 'Saving your changes...!',
  save_success: 'Data Saved Successfully...!',
  save_error: 'Error occurred while saving changes...!',
  upload: 'Uploading files...!',
};
