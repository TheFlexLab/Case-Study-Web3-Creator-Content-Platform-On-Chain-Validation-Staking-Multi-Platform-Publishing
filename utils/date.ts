import { formatDistanceToNow } from "date-fns";

export const timeAgo = (dateString: string) => {
  return formatDistanceToNow(new Date(dateString), { addSuffix: true });
};
