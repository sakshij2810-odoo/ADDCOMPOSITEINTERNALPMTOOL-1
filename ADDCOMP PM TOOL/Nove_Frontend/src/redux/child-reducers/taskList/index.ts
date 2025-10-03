import { ActionType } from "typesafe-actions";

import * as Actions from "./taskListActions";

export type TaskListActions = ActionType<typeof Actions>;
