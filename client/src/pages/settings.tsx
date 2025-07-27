import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User, Upload, Trash2, Camera, Filter } from 'lucide-react';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export default function Settings() {
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [gender, setGender] = useState('');
  const [lookingFor, setLookingFor] = useState('everyone');

  // Update form state when currentUser data is loaded
  useEffect(() => {
    if (currentUser) {
      console.log('Current user data:', currentUser);
      console.log('lookingFor from server:', currentUser.lookingFor, typeof currentUser.lookingFor);
      setFirstName(currentUser.firstName || '');
      setLastName(currentUser.lastName || '');
      setGender(currentUser.gender || '');
      const lookingForValue = currentUser.lookingFor || 'everyone';
      setLookingFor(lookingForValue);
      console.log('Set lookingFor to:', lookingForValue, typeof lookingForValue);
    }
  }, [currentUser]);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Update user profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string; gender?: string; lookingFor?: string; profileImageUrl?: string }) => {
      return await apiRequest('PATCH', '/api/user/profile', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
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

  // Upload profile image mutation
  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('profileImage', file);
      
      const response = await fetch('/api/user/upload-profile-image', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      setSelectedFile(null);
      setPreviewUrl(null);
      toast({
        title: "Image Uploaded",
        description: "Your profile image has been updated.",
      });
    },
    onError: (error) => {
      console.error('Image upload failed:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete profile image mutation
  const deleteImageMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('DELETE', '/api/user/profile-image', {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Image Deleted",
        description: "Your profile image has been removed.",
      });
    },
    onError: (error) => {
      console.error('Image deletion failed:', error);
      toast({
        title: "Deletion Failed",
        description: "Failed to delete image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File Type",
          description: "Please select an image file.",
          variant: "destructive",
        });
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select an image smaller than 5MB.",
          variant: "destructive",
        });
        return;
      }
      
      setSelectedFile(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender: gender || undefined,
      lookingFor: lookingFor || 'everyone',
    });
  };

  const handleUploadImage = () => {
    if (selectedFile) {
      uploadImageMutation.mutate(selectedFile);
    }
  };

  const handleDeleteImage = () => {
    deleteImageMutation.mutate();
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
          {/* Profile Picture Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Profile Picture</h3>
            
            {/* Current/Preview Image */}
            <div className="flex items-center space-x-6">
              <div className="relative">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : currentUser?.profileImageUrl ? (
                    <img
                      src={currentUser.profileImageUrl}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-12 h-12 text-gray-400" />
                  )}
                </div>
                {previewUrl && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">Preview</span>
                  </div>
                )}
              </div>
              
              <div className="space-y-3">
                {/* Upload New Image */}
                <div>
                  <input
                    type="file"
                    id="profile-image"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Label htmlFor="profile-image">
                    <Button asChild variant="outline" className="cursor-pointer">
                      <span className="flex items-center space-x-2">
                        <Upload className="w-4 h-4" />
                        <span>Choose Image</span>
                      </span>
                    </Button>
                  </Label>
                </div>
                
                {/* Upload Button (if file selected) */}
                {selectedFile && (
                  <Button
                    onClick={handleUploadImage}
                    disabled={uploadImageMutation.isPending}
                    className="flex items-center space-x-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>
                      {uploadImageMutation.isPending ? 'Uploading...' : 'Upload Image'}
                    </span>
                  </Button>
                )}
                
                {/* Delete Current Image */}
                {currentUser?.profileImageUrl && !previewUrl && (
                  <Button
                    onClick={handleDeleteImage}
                    disabled={deleteImageMutation.isPending}
                    variant="destructive"
                    className="flex items-center space-x-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>
                      {deleteImageMutation.isPending ? 'Deleting...' : 'Delete Image'}
                    </span>
                  </Button>
                )}
              </div>
            </div>
            
            <p className="text-sm text-gray-500">
              Supported formats: JPG, PNG, GIF. Maximum size: 5MB.
            </p>
          </div>

          {/* Name Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter your first name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter your last name"
                />
              </div>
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
                <Label htmlFor="gender">Your Gender</Label>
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
                  onValueChange={(value) => {
                    console.log('LookingFor changed to:', value);
                    setLookingFor(value);
                  }}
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

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSaveProfile}
              disabled={updateProfileMutation.isPending}
              className="flex items-center space-x-2"
            >
              <span>
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}