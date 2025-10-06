import { avatarColors } from "../constants/constants";

export const getRandomColors = (name: string): string => {
  const index =
    name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) %
    avatarColors.length;
  return avatarColors[index];
};
