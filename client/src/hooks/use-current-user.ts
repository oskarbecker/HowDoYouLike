import { useQuery } from '@tanstack/react-query';

export function useCurrentUser() {
  const query = useQuery({
    queryKey: ['/api/user'],
  });

  return {
    user: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}