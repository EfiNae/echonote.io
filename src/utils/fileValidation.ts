
import { UserProfile } from '@/types/notes';
import { useToast } from "@/hooks/use-toast";

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB limit

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
}

export const validateFileSize = (file: File): ValidationResult => {
  if (file.size > MAX_FILE_SIZE) {
    return {
      isValid: false,
      errorMessage: `Maximum file size is 25MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB`
    };
  }
  
  return { isValid: true };
};

export const validateUserProfile = (profile: UserProfile | null): ValidationResult => {
  if (!profile?.user_type || !profile?.field) {
    return {
      isValid: false,
      errorMessage: "Please complete your profile before uploading files"
    };
  }
  
  return { isValid: true };
};

// For convenience, combine all validations
export const validateFileUpload = (
  file: File, 
  profile: UserProfile | null
): ValidationResult => {
  const sizeValidation = validateFileSize(file);
  if (!sizeValidation.isValid) {
    return sizeValidation;
  }
  
  const profileValidation = validateUserProfile(profile);
  if (!profileValidation.isValid) {
    return profileValidation;
  }
  
  return { isValid: true };
};
