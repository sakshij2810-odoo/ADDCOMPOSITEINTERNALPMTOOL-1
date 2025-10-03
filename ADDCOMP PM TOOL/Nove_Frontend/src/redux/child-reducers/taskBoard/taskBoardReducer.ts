import { produce } from "immer";
import { IStoreState } from "src/redux/store.state";
import { ILoadState as LoadState } from "src/redux/store.enums";
import { initialTaskBoardState } from "./taskBoard.types";
import { TaskBoardActions } from ".";
import {
  FETCH_TASKBOARD_FAILED,
  FETCH_TASKBOARD_PROGRESS,
  FETCH_TASKBOARD_SUCCESS,
  UPSERT_TASKBOARD_SUCCESS,
} from "./taskBoardActions";

export const tasksBoardReducer = (
  state: IStoreState["taskBoard"] = initialTaskBoardState,
  action: TaskBoardActions,
) => {
  switch (action.type) {
    case FETCH_TASKBOARD_PROGRESS: {
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.InProgress;
        draftState.data = initialTaskBoardState["data"];
      });
      return newState;
    }
    case FETCH_TASKBOARD_SUCCESS: {
      const { data } = action.payload;
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.Loaded;
        draftState.data = data;
      });
      return newState;
    }
    case FETCH_TASKBOARD_FAILED: {
      const newState = produce(state, (draftState) => {
        draftState.loading = LoadState.Failed;
      });
      return newState;
    }
    case UPSERT_TASKBOARD_SUCCESS: {
      const { data, mode, status } = action.payload;
      const newState = produce(state, (draftState) => {
        let taskBoardData = { ...state.data };
        const statusKey = status ? status : data.status;
        if (mode === "new") {
          const checkKeyExist = taskBoardData[statusKey as "TODO"];
          if (checkKeyExist) {
            taskBoardData[statusKey as "TODO"] = [
              data,
              ...taskBoardData[statusKey as "TODO"],
            ];
          } else {
            taskBoardData = {
              ...taskBoardData,
              [statusKey]: [data],
            };
          }
        }
        if (mode === "delete") {
          const filteredData = taskBoardData[statusKey as "TODO"].filter(
            (item) => item.task_uuid !== data.task_uuid,
          );

          taskBoardData = {
            ...taskBoardData,
            [statusKey as "TODO"]: filteredData,
          };
          // if (deleteIndex) {
          //   let dataTODelete = [...taskBoardData[statusKey as "TODO"]];
          //   dataTODelete.splice(deleteIndex, 1)

          // }
        }
        if (mode === "update") {
          const updateIndex = taskBoardData[statusKey as "TODO"].findIndex(
            (item) => item.task_uuid === data.task_uuid,
          );
          if (updateIndex) {
            taskBoardData[statusKey as "TODO"].splice(updateIndex, 1, data);
          }
        }
        draftState.loading = LoadState.Loaded;
        draftState.data = taskBoardData;
      });
      return newState;
    }
    default: {
      return state;
    }
  }
};
