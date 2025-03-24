
/**
 * Utilities for formatting summaries with consistent professional styling
 */

import { isRTL } from './rtlDetection';

/**
 * Creates sections from a summary text by parsing headings and content
 * @param processedSummary Summary text with processed markdown headers
 * @returns Array of sections with titles and bullet points
 */
const extractSections = (processedSummary: string) => {
  const sections = [];
  let currentSection = { title: '', items: [] as string[] };
  
  // Split by lines and process each line
  processedSummary.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    
    // Skip empty lines
    if (!trimmedLine) return;
    
    // Check if the line is a heading (from the already processed HTML)
    if (trimmedLine.startsWith('<h')) {
      // If we already have content in the current section, push it and start a new one
      if (currentSection.items.length > 0 || currentSection.title) {
        sections.push({...currentSection});
      }
      
      // Extract the title from the HTML heading
      const titleMatch = trimmedLine.match(/>([^<]+)</);
      // Set the new section title
      currentSection = {
        title: titleMatch ? titleMatch[1] : trimmedLine,
        items: []
      };
    }
    // Check if the line is a section header (not a bullet point or HTML heading)
    else if (!trimmedLine.match(/^[-•*]\s|^\d+\.\s|^<h\d/) && 
            !trimmedLine.match(/^[#]+\s/) && 
            trimmedLine.length > 3) {
      
      // If we already have content in the current section, push it and start a new one
      if (currentSection.items.length > 0 || currentSection.title) {
        sections.push({...currentSection});
      }
      
      // Set the new section title
      currentSection = {
        title: trimmedLine.replace(/[:：]$/, ''), // Remove trailing colon
        items: []
      };
    }
    // Process bullet points
    else if (trimmedLine.match(/^[-•*]\s|^\d+\.\s/)) {
      // Clean up the bullet point format
      const cleanedItem = trimmedLine
        .replace(/^[-•*]\s+/, '') // Remove bullet character and space
        .replace(/^\d+\.\s+/, ''); // Remove number and period and space
      
      if (cleanedItem) {
        currentSection.items.push(cleanedItem);
      }
    }
    // If no header yet, treat as item without a header
    else if (!currentSection.title && trimmedLine) {
      currentSection.items.push(trimmedLine);
    }
  });
  
  // Add the last section if it has content
  if (currentSection.items.length > 0 || currentSection.title) {
    sections.push(currentSection);
  }
  
  return sections;
};

/**
 * Generates HTML for a section, handling RTL styling if needed
 * @param section The section object with title and items
 * @param forcedRTL Whether to force RTL styling
 * @returns HTML string for the section
 */
const generateSectionHtml = (section: { title: string; items: string[] }, forcedRTL: boolean): string => {
  let html = '';
  
  // Add section title with proper styling and text direction
  if (section.title) {
    // Check if the title is already an HTML heading
    if (section.title.startsWith('<h')) {
      html += section.title;
    } else {
      const titleAlignment = forcedRTL ? 'text-right' : 'text-left';
      const rtlStyle = forcedRTL ? 'style="direction: rtl !important; text-align: right !important; unicode-bidi: plaintext !important;"' : '';
      html += `<h3 class="text-lg font-bold mb-4 mt-6 text-gray-900 border-b pb-2 border-gray-100 ${titleAlignment}" ${rtlStyle}>${section.title}</h3>`;
    }
  }
  
  // Add bullet points with proper RTL/LTR alignment
  if (section.items.length > 0) {
    // Enhanced RTL-specific styles for list containers
    const rtlListStyle = forcedRTL ? 'style="padding-right: 1.5rem !important; padding-left: 0 !important; direction: rtl !important; text-align: right !important;"' : '';
    html += `<ul class="space-y-3 mb-6 ${forcedRTL ? 'pr-6 pl-0' : 'pl-6 pr-0'}" ${rtlListStyle}>`;
    
    section.items.forEach(item => {
      // Process bold text within items (using markdown ** or __)
      const formattedItem = item.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
      
      // Create bullet points with proper RTL/LTR alignment
      if (forcedRTL) {
        // Further improved RTL bullet points with better vertical alignment
        html += `<li class="flex rtl-bullet-point" style="direction: rtl !important; text-align: right !important; display: flex !important; flex-direction: row-reverse !important; justify-content: flex-start !important; align-items: center !important; margin-bottom: 0.5rem !important;">
          <div class="bullet-point-rtl" style="margin-left: 0 !important; margin-right: 0 !important; padding-left: 0 !important; flex: 1 !important; text-align: right !important;">
            <span class="text-gray-700 leading-relaxed" style="direction: rtl !important; text-align: right !important; unicode-bidi: plaintext !important;">${formattedItem}</span>
          </div>
          <div class="flex-shrink-0 bullet-dot-rtl" style="order: 1 !important; margin-left: 0 !important; margin-right: 8px !important; margin-top: 0 !important; line-height: 1.5 !important;">
            <span class="inline-flex items-center justify-center w-1.5 h-1.5 rounded-full bg-gray-700"></span>
          </div>
        </li>`;
      } else {
        // LTR bullet points (standard left alignment)
        html += `<li class="flex text-left items-center">
          <div class="flex-shrink-0 mr-2">
            <span class="inline-flex items-center justify-center w-1.5 h-1.5 rounded-full bg-gray-700"></span>
          </div>
          <span class="text-gray-700 leading-relaxed">${formattedItem}</span>
        </li>`;
      }
    });
    
    html += `</ul>`;
  }
  
  return html;
};

/**
 * Format summary with consistent professional styling
 * @param summary The summary text to format
 * @param noteIsRTL Flag to indicate if the text is RTL
 * @returns An object with __html property containing formatted HTML
 */
export const formatSummary = (summary: string, noteIsRTL: boolean) => {
  console.log('Formatting summary with RTL mode:', noteIsRTL, 'for summary starting with:', summary.substring(0, 50));
  
  // Force RTL mode if we detect Hebrew characters, regardless of the passed parameter
  const forcedRTL = noteIsRTL || isRTL(summary);
  if (forcedRTL && !noteIsRTL) {
    console.log('FORCING RTL MODE based on content detection');
  }
  
  // Check if summary appears truncated
  if (
    summary.endsWith('...') || 
    summary.includes('[תקציר לא הושלם בהצלחה') ||
    /\*\*[\w\s]+\*\*\s*$/.test(summary) ||
    (!summary.endsWith('.') && !summary.endsWith('!') && !summary.endsWith('?') && summary.length > 100)
  ) {
    summary += "\n\n**Note: This summary may be incomplete. Please generate a new summary if needed.**";
  }

  // Process markdown headers (# Heading1, ## Heading2, etc.)
  let processedSummary = summary.replace(/^(#+)\s+(.*?)$/gm, (match, hashes, content) => {
    const level = hashes.length;
    const className = level === 1 ? 'text-xl font-bold mb-3 mt-5' : 
                     level === 2 ? 'text-lg font-semibold mb-2 mt-4' : 
                     'text-base font-medium mb-2 mt-3';
    
    return `<h${level} class="${className}">${content}</h${level}>`;
  });

  // Extract sections (headers and their content)
  const sections = extractSections(processedSummary);
  
  // Generate HTML with proper RTL/LTR formatting
  let htmlContent = '';
  
  // Force RTL for Hebrew content - IMPORTANT: always set this class for RTL content
  // Use the enhanced detection instead of relying on the passed parameter
  const rtlClass = forcedRTL ? 'rtl-summary' : '';
  
  // Create the main container with proper direction attributes and stronger RTL enforcement
  htmlContent += `<div dir="${forcedRTL ? 'rtl' : 'ltr'}" class="space-y-4 ${rtlClass}" style="${forcedRTL ? 'direction: rtl !important; text-align: right !important; unicode-bidi: plaintext !important;' : ''}">`;
  
  // Generate HTML for each section
  sections.forEach(section => {
    htmlContent += generateSectionHtml(section, forcedRTL);
  });
  
  htmlContent += `</div>`;
  
  return { __html: htmlContent };
};
