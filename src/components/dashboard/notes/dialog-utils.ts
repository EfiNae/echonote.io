
// Utility functions for NoteDialog

// Function to detect if text is Hebrew (or RTL)
export const isRTL = (text: string) => {
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

// Function to format the transcript for preview
export const formatTranscriptPreview = (transcript: string) => {
  // If the transcript is already HTML formatted, extract plain text
  if (transcript.trim().startsWith('<') && transcript.includes('</')) {
    // Create a temporary DOM element to parse the HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = transcript;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Get first 150 characters of plain text
    const previewLength = Math.min(150, textContent.length);
    return textContent.substring(0, previewLength).trim() + (textContent.length > previewLength ? '...' : '');
  }
  
  // Get first 150 characters or first paragraph, whichever is shorter
  const firstParagraphEnd = transcript.indexOf('\n\n');
  const previewLength = firstParagraphEnd > 0 && firstParagraphEnd < 150 
    ? firstParagraphEnd 
    : Math.min(150, transcript.length);
  
  const preview = transcript.substring(0, previewLength).trim();
  return preview + (transcript.length > previewLength ? '...' : '');
};

// Function to format the full transcript with improved structure
export const formatFullTranscript = (transcript: string) => {
  // If the transcript is already HTML formatted, return it as is
  if (transcript.trim().startsWith('<') && transcript.includes('</')) {
    return transcript;
  }

  const isHebrewText = isRTL(transcript);
  const paragraphs = transcript.split(/\n\s*\n/); // Split by empty lines
  
  const formattedParagraphs = paragraphs.map(paragraph => {
    // Add structure by formatting sentences
    let formattedParagraph = paragraph
      .split(/\.(?=\s|$)/) // Split by period followed by whitespace or end of string
      .filter(sentence => sentence.trim().length > 0) // Remove empty sentences
      .map(sentence => {
        const trimmedSentence = sentence.trim();
        return `<p class="mb-2 text-gray-700 ${isHebrewText ? 'text-right' : 'text-left'}" dir="${isHebrewText ? 'rtl' : 'ltr'}">${trimmedSentence}${!trimmedSentence.endsWith('.') ? '.' : ''}</p>`;
      })
      .join('');
    
    // Bold important phrases (like dates, names, or key terms)
    formattedParagraph = formattedParagraph
      .replace(/(Meeting|Event|Discussion|Session|Conference|פגישה|אירוע|דיון|שיחה|שיעור|הרצאה)/gi, '<strong class="text-gray-800">$1</strong>')
      .replace(/\b(GTM|PMM|PR|CEO|CTO|PM)\b/g, '<strong class="text-gray-800">$1</strong>')
      .replace(/(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/g, '<strong class="text-gray-800">$1</strong>') // Date formats
      .replace(/(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)/gi, '<strong class="text-gray-800">$1</strong>'); // Time formats
    
    return formattedParagraph;
  }).join('');
  
  return formattedParagraphs;
};

// Function to format the summary with rich text formatting and RTL support
export const formatSummary = (summary: string) => {
  // If the summary is already HTML formatted, return it as is
  if (summary.trim().startsWith('<') && summary.includes('</')) {
    return summary;
  }
  
  // Convert markdown-like syntax to HTML without showing markdown characters
  const formattedSummary = summary
    .split('\n')
    .map((line) => {
      // Determine text direction
      const dir = isRTL(line) ? 'rtl' : 'ltr';
      const textAlignment = isRTL(line) ? 'text-right' : 'text-left';
      
      // Format headers - convert markdown headers to HTML headers
      if (line.match(/^#+\s/)) {
        const headerLevel = line.match(/^(#+)\s/)?.[1].length || 1;
        const headerContent = line.replace(/^#+\s/, '');
        
        if (headerLevel === 1) {
          return `<h1 class="text-2xl font-bold mt-4 mb-2 text-gray-900 ${textAlignment}" dir="${dir}">${headerContent}</h1>`;
        } else if (headerLevel === 2) {
          return `<h2 class="text-xl font-semibold mt-4 mb-2 text-gray-900 ${textAlignment}" dir="${dir}">${headerContent}</h2>`;
        } else {
          return `<h3 class="text-lg font-semibold mt-4 mb-2 text-gray-900 ${textAlignment}" dir="${dir}">${headerContent}</h3>`;
        }
      }
      
      // Format bullet points with enhanced styling and RTL support
      if (line.match(/^[-*•]\s/)) {
        const bulletContent = line.replace(/^[-*•]\s/, '');
        const formattedContent = bulletContent
          .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
          .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
        return `<li class="mb-2 ml-4 text-gray-700 ${isRTL(bulletContent) ? 'text-right' : 'text-left'}" dir="${dir}"><span class="inline-block w-2 h-2 mr-2 rounded-full bg-gray-500"></span>${formattedContent}</li>`;
      }
      
      // Format numbered lists with enhanced styling and RTL support
      if (line.match(/^\d+\.\s/)) {
        const listContent = line.replace(/^\d+\.\s/, '');
        const formattedContent = listContent
          .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
          .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
        return `<li class="mb-2 ml-4 pl-1 text-gray-700 list-decimal ${isRTL(listContent) ? 'text-right' : 'text-left'}" dir="${dir}">${formattedContent}</li>`;
      }
      
      // Regular paragraphs with RTL support and bold formatting
      if (line) {
        const formattedContent = line
          .replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>')
          .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
        return `<p class="mb-2 text-gray-700 ${textAlignment}" dir="${dir}">${formattedContent}</p>`;
      }
      
      return '';
    })
    .join('');

  return formattedSummary;
};
