
/**
 * LTR-specific formatting utilities for summaries
 */

import { Section } from './summaryProcessing';

/**
 * Formats an individual item (bullet point) with proper styling for LTR
 * @param item The text content of the item
 * @returns Formatted HTML for the LTR item
 */
export const formatLTRBulletPoint = (item: string): string => {
  // Process bold text within items (using markdown ** or __)
  const formattedItem = item.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
  
  // Enhanced bullet point styling with better spacing between bullet and text
  return `<li class="flex text-left items-baseline mb-3">
    <div class="flex-shrink-0 mr-3">
      <span class="inline-flex items-center justify-center w-1.5 h-1.5 rounded-full bg-gray-700"></span>
    </div>
    <span class="text-gray-700 leading-relaxed">${formattedItem}</span>
  </li>`;
};

/**
 * Formats a section title with LTR styling
 * @param title The section title
 * @returns Formatted HTML for the LTR section title
 */
export const formatLTRSectionTitle = (title: string): string => {
  // If title is already an HTML heading, return as is
  if (title.startsWith('<h')) {
    return title;
  } else {
    return `<h3 class="text-lg font-bold mb-4 mt-6 text-gray-900 border-b pb-2 border-gray-100 text-left">${title}</h3>`;
  }
};

/**
 * Generates HTML for an LTR section
 * @param section The section object with title and items
 * @returns HTML string for the LTR section
 */
export const generateLTRSectionHtml = (section: Section): string => {
  let html = '';
  
  // Add section title with proper styling
  if (section.title) {
    html += formatLTRSectionTitle(section.title);
  }
  
  // Add bullet points
  if (section.items.length > 0) {
    html += `<ul class="space-y-3 mb-6">`;
    
    section.items.forEach(item => {
      html += formatLTRBulletPoint(item);
    });
    
    html += `</ul>`;
  }
  
  return html;
};

/**
 * Generates the container element with LTR attributes
 * @param content The HTML content to wrap
 * @returns HTML string with LTR container
 */
export const wrapWithLTRContainer = (content: string): string => {
  // Create the main container with proper LTR direction attributes
  let html = `<div dir="ltr" class="space-y-4">`;
  
  html += content;
  html += `</div>`;
  
  return html;
};
