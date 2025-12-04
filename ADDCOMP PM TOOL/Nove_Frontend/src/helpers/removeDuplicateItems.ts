import { ICountryState, ICustomer, IUserProfile } from 'src/redux';

type IRemoveDuplicateItems = ICustomer | IUserProfile | ICountryState;

export const removeDuplicateItems = (options: IRemoveDuplicateItems[], key: string) => {
  //@ts-ignore
  return [...new Map(options.map((item) => [item[key], item])).values()];
};

export const removeDuplicateUsers = (options: IUserProfile[]) => {
  return options.filter(
    (item, index) =>
      options.find((item2) => item2.user_uuid === item.user_uuid)?.user_uuid !== item.user_uuid
  );
};
