export const filterEmptyFields = (obj: any) => {
  const filteredObj: any = {};

  Object.keys(obj).forEach((key) => {
    if (obj[key] && typeof obj[key] === "object") {
      const nestedFiltered = filterEmptyFields(obj[key]);
      if (Object.keys(nestedFiltered).length > 0) {
        filteredObj[key] = nestedFiltered;
      }
    } else if (obj[key] !== "" && obj[key] !== 0) {
      filteredObj[key] = obj[key];
    }
  });
  return filteredObj;
};
