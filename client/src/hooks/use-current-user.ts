import { useQuery } from "@tanstack/react-query";
import type { UserWithRating } from "@shared/schema";

export function useCurrentUser() {
  const { data: user, isLoading, error } = useQuery<UserWithRating>({
    queryKey: ["/api/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    error,
  };
}