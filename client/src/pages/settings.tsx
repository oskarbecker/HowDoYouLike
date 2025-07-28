import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User, Upload, Trash2, Camera, Filter, MapPin, Sliders, AlertTriangle, X } from 'lucide-react';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

export default function Settings() {
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  const [, setLocation] = useLocation();
  const isProfileIncomplete = new URLSearchParams(window.location.search).get('incomplete') === 'true';
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [gender, setGender] = useState('');
  const [lookingFor, setLookingFor] = useState('everyone');
  const [userLocation, setUserLocation] = useState('');
  const [distanceLimit, setDistanceLimit] = useState(50);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(100);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  // Location autocomplete state
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [locationSearchTimeout, setLocationSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);

  // Update form state when currentUser data is loaded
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
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Update user profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string; dateOfBirth?: string; gender?: string; lookingFor?: string; location?: string; distanceLimit?: number; minAge?: number; maxAge?: number; profileImageUrl?: string }) => {
      return await apiRequest('PATCH', '/api/user/profile', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      
      // Check if this was the first time completing the profile
      const wasIncomplete = isProfileIncomplete || !currentUser?.firstName || !currentUser?.lastName || !currentUser?.dateOfBirth || !currentUser?.gender || !currentUser?.location;
      
      if (wasIncomplete && isCurrentProfileComplete()) {
        toast({
          title: "Welcome to the app!",
          description: "Your profile is now complete. You can start discovering and rating items!",
        });
        // Redirect to home page after successful profile completion
        setTimeout(() => setLocation('/'), 1500);
      } else {
        toast({
          title: "Profile Updated",
          description: "Your profile has been successfully updated.",
        });
      }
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

  // Upload multiple profile images mutation
  const uploadImagesMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('profileImages', file);
      });
      
      const response = await fetch('/api/user/upload-profile-images', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      setSelectedFiles([]);
      setPreviewUrls([]);
      toast({
        title: "Images Uploaded",
        description: data.message,
      });
    },
    onError: (error) => {
      console.error('Images upload failed:', error);
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload images. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete specific profile image mutation
  const deleteImageMutation = useMutation({
    mutationFn: async (imageIndex: number) => {
      const response = await fetch(`/api/user/profile-image/${imageIndex}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Delete failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Image Deleted",
        description: data.message,
      });
    },
    onError: (error) => {
      console.error('Image deletion failed:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFilesSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    
    const currentImageCount = currentUser?.profileImages?.length || 0;
    const totalImages = currentImageCount + selectedFiles.length + files.length;
    
    if (totalImages > 7) {
      toast({
        title: "Too Many Images",
        description: `You can only have up to 7 images. You currently have ${currentImageCount} images and ${selectedFiles.length} selected.`,
        variant: "destructive",
      });
      return;
    }
    
    const validFiles: File[] = [];
    const newPreviewUrls: string[] = [];
    
    for (const file of files) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File Type",
          description: `${file.name} is not an image file.`,
          variant: "destructive",
        });
        continue;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: `${file.name} is larger than 5MB.`,
          variant: "destructive",
        });
        continue;
      }
      
      validFiles.push(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        newPreviewUrls.push(e.target?.result as string);
        if (newPreviewUrls.length === validFiles.length) {
          setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
        }
      };
      reader.readAsDataURL(file);
    }
    
    if (validFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...validFiles]);
    }
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || undefined,
      lookingFor: lookingFor || 'everyone',
      location: userLocation.trim(),
      distanceLimit,
      minAge,
      maxAge,
    });
  };

  // Check if profile is complete (real-time check)
  const isCurrentProfileComplete = () => {
    return firstName.trim() && 
           lastName.trim() && 
           dateOfBirth &&
           gender && 
           userLocation.trim();
  };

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

  // Handle location input change with debounced search
  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUserLocation(value);

    // Clear existing timeout
    if (locationSearchTimeout) {
      clearTimeout(locationSearchTimeout);
    }

    // Set new timeout for search
    const timeout = setTimeout(() => {
      searchLocations(value);
    }, 300); // 300ms debounce

    setLocationSearchTimeout(timeout);
  };

  // Handle location suggestion selection
  const handleLocationSelect = (suggestion: any) => {
    setUserLocation(suggestion.displayName);
    setLocationSuggestions([]);
    setShowLocationDropdown(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationInputRef.current && !locationInputRef.current.contains(event.target as Node)) {
        setShowLocationDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleUploadImages = () => {
    if (selectedFiles.length > 0) {
      uploadImagesMutation.mutate(selectedFiles);
    }
  };

  const handleDeleteImage = (imageIndex: number) => {
    deleteImageMutation.mutate(imageIndex);
  };

  const handleRemoveSelectedImage = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('DELETE', '/api/user/account', {});
    },
    onSuccess: () => {
      // Clear all caches and redirect to login
      queryClient.clear();
      window.location.href = '/';
    },
    onError: (error) => {
      console.error('Account deletion failed:', error);
      toast({
        title: "Deletion Failed",
        description: "Failed to delete account. Please try again or contact support.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteAccount = () => {
    setIsDeleteDialogOpen(false);
    deleteAccountMutation.mutate();
  };

  if (userLoading) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 pt-[16px] pb-[16px]">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <User className="w-6 h-6" />
            <span>Profile Settings</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Profile Completion Warning */}
          {(isProfileIncomplete || !isCurrentProfileComplete()) && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-yellow-800">Complete Your Profile</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    Please complete all required fields below to start using the app and finding matches.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Profile Pictures Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Profile Pictures (up to 7)</h3>
            
            {/* Current Profile Images */}
            {currentUser?.profileImages && currentUser.profileImages.length > 0 && (
              <div className="space-y-4">
                <h4 className="text-md font-medium text-gray-700">Current Images</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {currentUser.profileImages.map((imageUrl, index) => (
                    <div key={index} className="relative group">
                      <div className="w-full aspect-square bg-gray-200 rounded-lg overflow-hidden">
                        <img
                          src={imageUrl}
                          alt={`Profile ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="sm"
                          variant="destructive"
                          className="w-6 h-6 p-0"
                          onClick={() => handleDeleteImage(index)}
                          disabled={deleteImageMutation.isPending}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                      {index === 0 && (
                        <div className="absolute bottom-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                          Main
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Selected Images Preview */}
            {previewUrls.length > 0 && (
              <div className="space-y-4">
                <h4 className="text-md font-medium text-gray-700">Selected Images</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {previewUrls.map((previewUrl, index) => (
                    <div key={index} className="relative group">
                      <div className="w-full aspect-square bg-gray-200 rounded-lg overflow-hidden">
                        <img
                          src={previewUrl}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-6 h-6 p-0 bg-white"
                          onClick={() => handleRemoveSelectedImage(index)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                      <div className="absolute inset-0 bg-black bg-opacity-20 rounded-lg flex items-center justify-center">
                        <span className="text-white text-xs bg-black bg-opacity-50 px-2 py-1 rounded">Preview</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Upload Controls */}
            <div className="space-y-3">
              <div>
                <input
                  type="file"
                  id="profile-images"
                  accept="image/*"
                  multiple
                  onChange={handleFilesSelect}
                  className="hidden"
                />
                <Label htmlFor="profile-images">
                  <Button 
                    asChild 
                    variant="outline" 
                    className="cursor-pointer"
                    disabled={(currentUser?.profileImages?.length || 0) + selectedFiles.length >= 7}
                  >
                    <span className="flex items-center space-x-2">
                      <Upload className="w-4 h-4" />
                      <span>
                        Choose Images ({(currentUser?.profileImages?.length || 0) + selectedFiles.length}/7)
                      </span>
                    </span>
                  </Button>
                </Label>
              </div>
              
              {/* Upload Button (if files selected) */}
              {selectedFiles.length > 0 && (
                <Button
                  onClick={handleUploadImages}
                  disabled={uploadImagesMutation.isPending}
                  className="flex items-center space-x-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>
                    {uploadImagesMutation.isPending 
                      ? 'Uploading...' 
                      : `Upload ${selectedFiles.length} Image${selectedFiles.length > 1 ? 's' : ''}`
                    }
                  </span>
                </Button>
              )}
            </div>
            
            <p className="text-sm text-gray-500">
              Supported formats: JPG, PNG, GIF. Maximum size: 5MB per image. First image will be your main profile picture.
            </p>
          </div>

          {/* Name Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
            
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
                className="w-full"
              />
              <p className="text-sm text-gray-500">
                Must be at least 18 years old to use this app.
              </p>
            </div>
            
            <div className="space-y-2">
              <Label>Email Address</Label>
              <Input
                value={currentUser?.email || ''}
                disabled
                className="bg-gray-50"
              />
              <p className="text-sm text-gray-500">
                Email address cannot be changed as it's managed by Replit authentication.
              </p>
            </div>
          </div>

          {/* Gender Preferences Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Gender & Preferences
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Configure your gender and matching preferences for the social features.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gender">Your Gender <span className="text-red-500">*</span></Label>
                <Select 
                  key={`gender-${gender}`}
                  value={gender || undefined} 
                  onValueChange={setGender}
                >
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
                <Select 
                  key={`looking-for-${lookingFor}`}
                  value={lookingFor} 
                  onValueChange={setLookingFor}
                >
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
          </div>

          {/* Location & Distance Preferences */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <MapPin className="w-5 h-5" />
              Location & Distance
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Set your location and preferred maximum distance for matches. Location will be validated to ensure accurate distance calculations.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 relative" ref={locationInputRef}>
                <Label htmlFor="location">Your Location <span className="text-red-500">*</span></Label>
                <Input
                  id="location"
                  value={userLocation}
                  onChange={handleLocationChange}
                  placeholder="Enter your city or location (e.g. London, UK)"
                  className="w-full"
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
                <div className="space-y-2">
                  <Select 
                    value={distanceLimit.toString()}
                    onValueChange={(value) => setDistanceLimit(parseInt(value))}
                  >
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
          </div>

          {/* Age Preferences */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <Sliders className="w-5 h-5" />
              Age Preferences
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Set your preferred age range for potential matches.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minAge">Minimum Age</Label>
                <Select 
                  value={minAge.toString()}
                  onValueChange={(value) => setMinAge(parseInt(value))}
                >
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
                <Select 
                  value={maxAge.toString()}
                  onValueChange={(value) => setMaxAge(parseInt(value))}
                >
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

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending || !isCurrentProfileComplete()}
              className="flex items-center space-x-2"
            >
              <span>
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
              </span>
            </Button>
          </div>
          {!isCurrentProfileComplete() && (
            <div className="mt-2">
              <p className="text-sm text-red-500">
                Please fill out all required fields marked with * (First Name, Last Name, Date of Birth, Gender, Location)
              </p>
            </div>
          )}

          {/* Delete Account Section */}
          <div className="border-t pt-8 mt-8">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-red-600 flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5" />
                <span>Danger Zone</span>
              </h3>
              <p className="text-sm text-gray-500">
                Once you delete your account, there is no going back. This action cannot be undone.
              </p>
              
              <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="destructive" 
                    className="flex items-center space-x-2"
                    disabled={deleteAccountMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Account</span>
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center space-x-2 text-red-600">
                      <AlertTriangle className="w-5 h-5" />
                      <span>Delete Account</span>
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      <div className="space-y-3">
                        <p>Are you absolutely sure you want to delete your account?</p>
                        <div>
                          <p className="font-semibold mb-2">This action will permanently delete:</p>
                          <ul className="list-disc list-inside space-y-1 text-sm">
                            <li>Your profile information and settings</li>
                            <li>All your ratings and reviews</li>
                            <li>Your chat messages and conversations</li>
                            <li>Your matches and connections</li>
                            <li>All uploaded images</li>
                          </ul>
                        </div>
                        <p className="text-red-600 font-semibold">
                          This action cannot be undone.
                        </p>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAccount}
                      className="bg-red-600 hover:bg-red-700"
                      disabled={deleteAccountMutation.isPending}
                    >
                      {deleteAccountMutation.isPending ? 'Deleting...' : 'Yes, Delete My Account'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}