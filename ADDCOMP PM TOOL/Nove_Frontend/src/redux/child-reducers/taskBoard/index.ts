import { ActionType } from "typesafe-actions";

import * as Actions from "./taskBoardActions";

export type TaskBoardActions = ActionType<typeof Actions>;