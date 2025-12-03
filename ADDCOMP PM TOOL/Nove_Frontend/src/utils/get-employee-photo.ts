// Utility to get employee photo URL
// Images are stored in src/assets/Employee Images/

// Import all employee images using Vite's import.meta.glob
// Note: Must use relative or absolute paths, not aliases
const employeeImages = import.meta.glob('../assets/Employee Images/*.{jpg,jpeg,png,gif}', {
  eager: true,
  import: 'default'
});

/**
 * Get employee photo from assets
 * @param photoPath - Path from database (e.g., "/assets/Employee Images/Pravin Luthada.jpg")
 * @returns Image URL or fallback to default avatar
 */
export function getEmployeePhoto(photoPath: string | null | undefined): string {
  // Default fallback avatar
  const defaultAvatar = '/assets/images/avatars/avatar_default.jpg';
  
  if (!photoPath) {
    return defaultAvatar;
  }
  
  try {
    // Extract the filename from the path
    // Input: "/assets/Employee Images/Pravin Luthada.jpg"
    // Output: "Pravin Luthada.jpg"
    const filename = photoPath.split('/').pop();
    
    if (!filename) {
      return defaultAvatar;
    }
    
    // Try to find the image in our imported glob
    // The key format from import.meta.glob is like: "/src/assets/Employee Images/Pravin Luthada.jpg"
    const imageKey = Object.keys(employeeImages).find(key => 
      key.includes(filename)
    );
    
    if (imageKey && employeeImages[imageKey]) {
      return employeeImages[imageKey] as string;
    }
    
    // If not found in glob, return the path as-is (might be served from public folder)
    return photoPath;
  } catch (error) {
    console.error('Error loading employee photo:', error);
    return defaultAvatar;
  }
}

/**
 * Get employee photo for display with initials fallback
 * @param user - User object with photo, first_name, last_name
 * @returns Object with photoURL and displayName
 */
export function getEmployeePhotoData(user: any) {
  const displayName = user?.full_name || user?.displayName || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'User';
  const photoURL = getEmployeePhoto(user?.photo || user?.photoURL);
  
  return {
    photoURL,
    displayName,
    initials: displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  };
}
