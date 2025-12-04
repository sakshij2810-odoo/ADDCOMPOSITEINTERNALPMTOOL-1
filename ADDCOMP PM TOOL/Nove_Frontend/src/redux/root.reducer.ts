/* eslint-disable import/no-cycle */
import { combineReducers } from 'redux';

import {
  branchReducer,
  companyInformationReducer,
  commentsReducer,
  customerAutomationReducer,
  customersReducer,
  generalReducer,
  loadingAndSnackbarReducer,
  messagesReducer,
  projectsReducer,
  questionnaireReducer,
  securityReducer,
  servicesReducer,
  templatesReducer,
  userProfileReducer,
} from './child-reducers';
import { automationReducer } from './child-reducers/settings/automation/automation.reducer';
import { commonReducer } from './child-reducers/common';

export const root_reducer = combineReducers({
  general: generalReducer,

  comments: commentsReducer,
  message: messagesReducer,
  common: commonReducer,
  templates: templatesReducer,
  loadingAndSnackbar: loadingAndSnackbarReducer,
  configurations: combineReducers({
    company: companyInformationReducer,
  }),
  management: combineReducers({
    settings: combineReducers({
      customerAutomation: customerAutomationReducer,
      automation: automationReducer,
    }),
    services: servicesReducer,
    questionnaire: questionnaireReducer,
    userProfiles: userProfileReducer,
    security: securityReducer,
  }),
  dataManagement: combineReducers({
    branch: branchReducer,
  }),
  projects: combineReducers({
    projectsList: projectsReducer,
  }),
});
