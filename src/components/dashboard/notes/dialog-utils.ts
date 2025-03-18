
// Utility functions for NoteDialog

// Function to detect if text is Hebrew (or RTL)
export const isRTL = (text: string) => {
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

// Function to format the transcript for preview
export const formatTranscriptPreview = (transcript: string) => {
  // If the transcript is HTML, extract plain text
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

// Function to ensure content is in HTML format for QuillJS
export const formatFullTranscript = (transcript: string) => {
  // If the transcript is already HTML formatted, return it as is
  if (transcript.trim().startsWith('<') && transcript.includes('</')) {
    return transcript;
  }

  // Convert plain text to HTML with proper paragraphs
  const isHebrewText = isRTL(transcript);
  const paragraphs = transcript.split(/\n\s*\n/); // Split by empty lines
  
  const formattedParagraphs = paragraphs.map(paragraph => {
    // Simple conversion to paragraphs
    return `<p dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${paragraph.trim()}</p>`;
  }).join('');
  
  return formattedParagraphs;
};

// Function to format summary for QuillJS
export const formatSummary = (summary: string) => {
  // If the summary is already HTML formatted, return it as is
  if (summary.trim().startsWith('<') && summary.includes('</')) {
    return summary;
  }
  
  // Convert plain text or markdown-like content to HTML
  const isHebrewText = isRTL(summary);
  const lines = summary.split('\n');
  
  const formattedLines = lines.map((line) => {
    const trimmedLine = line.trim();
    
    // Skip empty lines
    if (!trimmedLine) return '';
    
    // Convert headings
    if (trimmedLine.startsWith('# ')) {
      return `<h1 dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${trimmedLine.substring(2)}</h1>`;
    }
    
    if (trimmedLine.startsWith('## ')) {
      return `<h2 dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${trimmedLine.substring(3)}</h2>`;
    }
    
    if (trimmedLine.startsWith('### ')) {
      return `<h3 dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${trimmedLine.substring(4)}</h3>`;
    }
    
    // Convert bullet points
    if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
      const content = trimmedLine.substring(2);
      return `<ul><li dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${content}</li></ul>`;
    }
    
    // Convert numbered lists
    if (/^\d+\.\s/.test(trimmedLine)) {
      const content = trimmedLine.replace(/^\d+\.\s/, '');
      return `<ol><li dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${content}</li></ol>`;
    }
    
    // Regular paragraph
    return `<p dir="${isHebrewText ? 'rtl' : 'ltr'}" style="text-align: ${isHebrewText ? 'right' : 'left'};">${trimmedLine}</p>`;
  }).join('');
  
  return formattedLines;
};
