
/**
 * RTL-specific formatting utilities for summaries
 */

import { Section } from './summaryProcessing';

/**
 * Formats a bullet point with RTL styling
 * @param item The text content of the item
 * @returns Formatted HTML for the RTL bullet point
 */
export const formatRTLBulletPoint = (item: string): string => {
  // Process bold text within items (using markdown ** or __)
  const formattedItem = item.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
  
  // Use proper RTL list item formatting with correct bullet display
  return `<li class="text-right mr-4 rtl-bullet-point">
    <span class="text-gray-700 leading-relaxed">${formattedItem}</span>
  </li>`;
};

/**
 * Formats a section title with RTL styling
 * @param title The section title
 * @returns Formatted HTML for the RTL section title
 */
export const formatRTLSectionTitle = (title: string): string => {
  // If title is already an HTML heading, return as is
  if (title.startsWith('<h')) {
    return title;
  } else {
    return `<h3 class="text-lg font-bold mb-4 mt-6 text-gray-900 border-b pb-2 border-gray-100" dir="rtl">${title}</h3>`;
  }
};

/**
 * Generates the container element with RTL attributes
 * @param content The HTML content to wrap
 * @returns HTML string with RTL container
 */
export const wrapWithRTLContainer = (content: string): string => {
  // Create the main container with proper RTL direction attributes
  // Using native browser RTL handling with minimal forced styling
  let html = `<div dir="rtl" class="space-y-4 rtl-summary">`;
  
  html += content;
  html += `</div>`;
  
  return html;
};

/**
 * Generates HTML for an RTL section
 * @param section The section object with title and items
 * @returns HTML string for the RTL section
 */
export const generateRTLSectionHtml = (section: Section): string => {
  let html = '';
  
  // Add section title with proper styling and RTL text direction
  if (section.title) {
    html += formatRTLSectionTitle(section.title);
  }
  
  // Add bullet points with RTL alignment
  if (section.items.length > 0) {
    // Enhanced RTL-specific styles for list containers with proper bullet styling
    html += `<ul class="space-y-3 mb-6 list-disc pr-4" dir="rtl">`;
    
    section.items.forEach(item => {
      html += formatRTLBulletPoint(item);
    });
    
    html += `</ul>`;
  }
  
  return html;
};
