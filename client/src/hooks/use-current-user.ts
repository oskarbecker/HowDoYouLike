import { useQuery } from '@tanstack/react-query';
import type { UserWithRating } from '@shared/schema';

export function useCurrentUser() {
  const query = useQuery<UserWithRating>({
    queryKey: ['/api/user'],
  });

  return {
    user: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}