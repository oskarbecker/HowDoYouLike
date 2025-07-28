import { useState, useEffect } from 'react';
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ChevronRight, ChevronLeft, MapPin, User, Calendar, Filter, Check } from 'lucide-react';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

const ONBOARDING_STEPS = [
  { id: 'basic', title: 'Basic Information', icon: User },
  { id: 'preferences', title: 'Gender & Preferences', icon: Filter },
  { id: 'location', title: 'Location & Distance', icon: MapPin },
  { id: 'complete', title: 'All Done!', icon: Check }
];

export function OnboardingFlow() {
  const { user: currentUser } = useCurrentUser();
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [lookingFor, setLookingFor] = useState('everyone');
  const [location, setUserLocation] = useState('');
  const [distanceLimit, setDistanceLimit] = useState(50);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(100);

  // Location autocomplete state
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  // Initialize form with current user data
  useEffect(() => {
    if (currentUser) {
      setFirstName(currentUser.firstName || '');
      setLastName(currentUser.lastName || '');
      setDateOfBirth(currentUser.dateOfBirth || '');
      setGender(currentUser.gender || '');
      setLookingFor(currentUser.lookingFor || 'everyone');
      setUserLocation(currentUser.location || '');
      setDistanceLimit(currentUser.distanceLimit || 50);
      setMinAge(currentUser.minAge || 18);
      setMaxAge(currentUser.maxAge || 100);
    }
  }, [currentUser]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('PATCH', '/api/user/profile', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    },
    onError: (error) => {
      console.error('Profile update failed:', error);
      toast({
        title: "Update Failed",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Search for location suggestions
  const searchLocations = async (query: string) => {
    if (query.length < 2) {
      setLocationSuggestions([]);
      setShowLocationDropdown(false);
      return;
    }

    try {
      const response = await fetch(`/api/location/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const suggestions = await response.json();
        setLocationSuggestions(suggestions);
        setShowLocationDropdown(suggestions.length > 0);
      }
    } catch (error) {
      console.error('Location search failed:', error);
      setLocationSuggestions([]);
      setShowLocationDropdown(false);
    }
  };

  const handleLocationChange = (value: string) => {
    setUserLocation(value);
    searchLocations(value);
  };

  const handleLocationSelect = (suggestion: any) => {
    setUserLocation(suggestion.displayName);
    setLocationSuggestions([]);
    setShowLocationDropdown(false);
  };

  const isStepValid = (step: number) => {
    switch (step) {
      case 0: // Basic Information
        return firstName.trim() && lastName.trim() && dateOfBirth;
      case 1: // Gender & Preferences
        return gender;
      case 2: // Location & Distance
        return location.trim();
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (currentStep < ONBOARDING_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    const profileData = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dateOfBirth,
      gender,
      lookingFor,
      location: location.trim(),
      distanceLimit,
      minAge,
      maxAge,
    };

    try {
      await updateProfileMutation.mutateAsync(profileData);
      toast({
        title: "Welcome to the app!",
        description: "Your profile is now complete. You can start discovering and rating items!",
      });
      setLocation('/');
    } catch (error) {
      // Error already handled in mutation
    }
  };

  const progress = ((currentStep + 1) / ONBOARDING_STEPS.length) * 100;

  if (!currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Progress Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to the app!</h1>
          <p className="text-gray-600 mb-6">Let's set up your profile to get started</p>
          <Progress value={progress} className="w-full h-2" />
          <div className="flex justify-between mt-4">
            {ONBOARDING_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;
              
              return (
                <div key={step.id} className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    isActive ? 'bg-blue-500 text-white' :
                    isCompleted ? 'bg-green-500 text-white' : 'bg-gray-300'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-xs mt-2 ${isActive ? 'text-blue-500 font-semibold' : 'text-gray-500'}`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              {React.createElement(ONBOARDING_STEPS[currentStep].icon, { className: "w-5 h-5" })}
              <span>{ONBOARDING_STEPS[currentStep].title}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 0: Basic Information */}
            {currentStep === 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name <span className="text-red-500">*</span></Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Enter your first name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name <span className="text-red-500">*</span></Label>
                    <Input
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Enter your last name"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth <span className="text-red-500">*</span></Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                  />
                  <p className="text-sm text-gray-500">
                    Must be at least 18 years old to use this app.
                  </p>
                </div>
              </div>
            )}

            {/* Step 1: Gender & Preferences */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="gender">Your Gender <span className="text-red-500">*</span></Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="divers">Divers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lookingFor">Looking For</Label>
                    <Select value={lookingFor} onValueChange={setLookingFor}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="everyone">Everyone</SelectItem>
                        <SelectItem value="men">Men</SelectItem>
                        <SelectItem value="women">Women</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="minAge">Minimum Age</Label>
                    <Select value={minAge.toString()} onValueChange={(value) => setMinAge(parseInt(value))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 83 }, (_, i) => i + 18).map(age => (
                          <SelectItem key={age} value={age.toString()}>{age}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxAge">Maximum Age</Label>
                    <Select value={maxAge.toString()} onValueChange={(value) => setMaxAge(parseInt(value))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 83 }, (_, i) => i + 18).map(age => (
                          <SelectItem key={age} value={age.toString()}>{age === 100 ? '100+' : age.toString()}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Location & Distance */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 relative">
                    <Label htmlFor="location">Your Location <span className="text-red-500">*</span></Label>
                    <Input
                      id="location"
                      value={location}
                      onChange={(e) => handleLocationChange(e.target.value)}
                      placeholder="Enter your city or location (e.g. London, UK)"
                      autoComplete="off"
                    />
                    {/* Location Suggestions Dropdown */}
                    {showLocationDropdown && locationSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-48 overflow-y-auto">
                        {locationSuggestions.map((suggestion, index) => (
                          <div
                            key={index}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
                            onClick={() => handleLocationSelect(suggestion)}
                          >
                            <div className="font-medium text-gray-900">
                              {suggestion.displayName.split(',')[0]}
                            </div>
                            <div className="text-gray-500 text-xs">
                              {suggestion.displayName}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="distanceLimit">Maximum Distance</Label>
                    <Select value={distanceLimit.toString()} onValueChange={(value) => setDistanceLimit(parseInt(value))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10 km</SelectItem>
                        <SelectItem value="25">25 km</SelectItem>
                        <SelectItem value="50">50 km</SelectItem>
                        <SelectItem value="75">75 km</SelectItem>
                        <SelectItem value="100">100 km</SelectItem>
                        <SelectItem value="999999">Worldwide</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Complete */}
            {currentStep === 3 && (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900">Your profile is ready!</h3>
                <p className="text-gray-600">
                  You can now start discovering items, rating them, and finding matches based on your preferences.
                </p>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentStep === 0}
                className="flex items-center space-x-2"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </Button>

              {currentStep < ONBOARDING_STEPS.length - 1 ? (
                <Button
                  onClick={handleNext}
                  disabled={!isStepValid(currentStep)}
                  className="flex items-center space-x-2"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleComplete}
                  disabled={updateProfileMutation.isPending}
                  className="flex items-center space-x-2"
                >
                  <span>
                    {updateProfileMutation.isPending ? 'Completing...' : 'Complete Profile'}
                  </span>
                  <Check className="w-4 h-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}