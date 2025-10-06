import { ICountryState, ICustomer, ITaskCategory, IUserProfile } from 'src/redux';
import { IProject } from 'src/types/project';

type IRemoveDuplicateItems = ICustomer | IUserProfile | IProject | ITaskCategory | ICountryState;

export const removeDuplicateItems = (options: IRemoveDuplicateItems[], key: string) => {
  // return options.filter((item, index) => options.indexOf(item) === index);
  //@ts-ignore
  return [...new Map(options.map((item) => [item[key], item])).values()];
};

export const removeDuplicateUsers = (options: IUserProfile[]) => {
  return options.filter(
    (item, index) =>
      options.find((item2) => item2.user_uuid === item.user_uuid)?.user_uuid !== item.user_uuid
  );
};
