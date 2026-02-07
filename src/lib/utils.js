import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Converts server-side photo path to accessible URL
 * @param {string} photoPath - Server path like "src/uploads/profiles/image.jpg"
 * @returns {string} Full URL or empty string if no photo
 */
export function getPhotoUrl(photoPath) {
  if (!photoPath) return '';

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://globe.ridealmobility.com/api';

  // Keep the full path including 'src/' prefix
  // Return full URL: https://globe.ridealmobility.com/src/uploads/...
  return `${API_BASE.replace('/api', '')}/${photoPath}`;
}
