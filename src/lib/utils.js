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
  if (!photoPath || typeof photoPath !== 'string') return '';
  const clean = photoPath.trim().replace(/\\/g, '/');
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://marvellousbackend.blueheavenspa.com/api';
  const baseUrl = API_BASE.replace(/\/api\/?$/, '');
  let relativePath = clean.replace(/^\/+/, '');
  if (relativePath.startsWith('src/uploads/')) {
    relativePath = relativePath.replace(/^src\//, '');
  }
  return `${baseUrl}/${relativePath}`;
}

/**
 * Safely parses country code and phone number without truncating or swallowing digits
 * Handles Indian numbers starting with 94, 98, etc., double +91 prefixes, and international formats.
 * @param {string} rawPhone
 * @returns {{ countryCode: string, phoneNumber: string }}
 */
export function parsePhoneAndCountryCode(rawPhone) {
  if (!rawPhone) return { countryCode: '+91', phoneNumber: '' };
  let clean = String(rawPhone).trim();

  // Handle double +91 prefixes (e.g. +91919416513003 -> +919416513003)
  if (clean.startsWith('+9191') && clean.length > 13) {
    clean = '+91' + clean.slice(5);
  } else if (clean.startsWith('9191') && clean.length > 12) {
    clean = '91' + clean.slice(4);
  }

  // If rawPhone starts with +91
  if (clean.startsWith('+91')) {
    return { countryCode: '+91', phoneNumber: clean.slice(3) };
  }

  // If 12 digits starting with 91 (e.g. 919416513003)
  if (!clean.startsWith('+') && clean.length === 12 && clean.startsWith('91')) {
    return { countryCode: '+91', phoneNumber: clean.slice(2) };
  }

  // If 10 digits standard mobile number (e.g. 9416513003)
  if (!clean.startsWith('+') && clean.length === 10) {
    return { countryCode: '+91', phoneNumber: clean };
  }

  // If does not start with +, default to +91
  if (!clean.startsWith('+')) {
    return { countryCode: '+91', phoneNumber: clean };
  }

  // Specific known country codes checked first (longest prefix match)
  const knownCodes = ['+971', '+880', '+977', '+966', '+49', '+44', '+61', '+65', '+60', '+92', '+94', '+1'];
  for (const code of knownCodes) {
    if (clean.startsWith(code)) {
      return { countryCode: code, phoneNumber: clean.slice(code.length) };
    }
  }

  const match = clean.match(/^(\+\d{1,3})/);
  if (match) {
    return { countryCode: match[1], phoneNumber: clean.slice(match[1].length) };
  }

  return { countryCode: '+91', phoneNumber: clean.replace(/^\+/, '') };
}
