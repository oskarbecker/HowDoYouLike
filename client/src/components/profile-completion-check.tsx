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

    // If profile is incomplete, redirect to onboarding for new users or settings for existing users
    if (isProfileIncomplete) {
      // Check if this is a completely new user (all fields empty)
      const isNewUser = !user.firstName && !user.lastName && !user.dateOfBirth && !user.gender && !user.location;
      
      if (isNewUser && location !== '/onboarding') {
        navigate('/onboarding');
      } else if (!isNewUser && location !== '/settings' && location !== '/onboarding') {
        navigate('/settings?incomplete=true');
      }
    }
  }, [user, location, navigate]);

  return null;
}