import { useEffect } from 'react';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useLocation } from 'wouter';

export function ProfileCompletionCheck() {
  const { user } = useCurrentUser();
  const [location, navigate] = useLocation();

  useEffect(() => {
    if (!user) return;

    // Check if user profile is incomplete
    const isProfileIncomplete = (
      !user.firstName?.trim() ||
      !user.lastName?.trim() ||
      !user.dateOfBirth ||
      !user.gender ||
      !user.location?.trim()
    );

    // If profile is incomplete and user is not already on settings page, redirect
    if (isProfileIncomplete && location !== '/settings') {
      navigate('/settings?incomplete=true');
    }
  }, [user, location, navigate]);

  return null;
}