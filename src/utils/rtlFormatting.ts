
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
  
  // Enhanced bullet point styling with better spacing between bullet and text
  return `<li class="flex flex-row-reverse text-right items-baseline mb-3">
    <div class="flex-shrink-0 ml-3">
      <span class="inline-flex items-center justify-center w-1.5 h-1.5 rounded-full bg-gray-700"></span>
    </div>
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
    return `<h3 class="text-lg font-bold mb-4 mt-6 text-gray-900 border-b pb-2 border-gray-100 text-right" style="direction: rtl !important; text-align: right !important; unicode-bidi: plaintext !important;">${title}</h3>`;
  }
};

/**
 * Generates the container element with RTL attributes
 * @param content The HTML content to wrap
 * @returns HTML string with RTL container
 */
export const wrapWithRTLContainer = (content: string): string => {
  // Create the main container with proper RTL direction attributes and stronger RTL enforcement
  let html = `<div dir="rtl" class="space-y-4 rtl-summary" style="direction: rtl !important; text-align: right !important; unicode-bidi: plaintext !important;">`;
  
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
    // Enhanced RTL-specific styles for list containers - ChatGPT Canvas style
    html += `<ul class="space-y-3 mb-6 rtl-list">`;
    
    section.items.forEach(item => {
      html += formatRTLBulletPoint(item);
    });
    
    html += `</ul>`;
  }
  
  return html;
};
