
// Function to detect if text is Hebrew (or RTL)
export const isRTL = (text: string) => {
  // Fixed regex with proper character ranges
  const rtlRegex = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

// Function to format transcript into paragraphs
export const formatTranscript = (text: string) => {
  // Split by sentences, add periods if missing
  const sentences = text.split(/(?<=[.!?])\s+/);
  
  // Group sentences into paragraphs (roughly 3-5 sentences per paragraph)
  const paragraphs = [];
  let currentParagraph = '';
  
  sentences.forEach((sentence, index) => {
    // Add period if sentence doesn't end with punctuation
    const cleanedSentence = sentence.trim();
    const formattedSentence = /[.!?]$/.test(cleanedSentence) ? cleanedSentence : `${cleanedSentence}.`;
    
    currentParagraph += formattedSentence + ' ';
    
    // Start a new paragraph after every ~3-5 sentences or on speaker change
    if ((index + 1) % 4 === 0 || /^[A-Z][A-Z\s]+:/.test(sentences[index + 1] || '')) {
      paragraphs.push(currentParagraph.trim());
      currentParagraph = '';
    }
  });
  
  // Add the last paragraph if not empty
  if (currentParagraph.trim()) {
    paragraphs.push(currentParagraph.trim());
  }
  
  return paragraphs;
};

// Function to format the summary with consistent professional styling like ChatGPT
export const formatSummary = (summary: string, noteIsRTL: boolean) => {
  // Log the raw summary for debugging purposes
  console.log("Raw summary before formatting:", {
    length: summary.length,
    firstChars: summary.substring(0, 50),
    lastChars: summary.substring(summary.length - 50)
  });

  // Check if summary appears truncated
  if (
    summary.endsWith('...') || 
    summary.includes('[תקציר לא הושלם בהצלחה') ||
    /\*\*[\w\s]+\*\*\s*$/.test(summary) ||
    (!summary.endsWith('.') && !summary.endsWith('!') && !summary.endsWith('?') && summary.length > 100)
  ) {
    console.log("Summary appears truncated, adding warning...");
    summary += "\n\n**הערה: ייתכן שהתקציר הזה אינו שלם. אנא צור תקציר חדש.**";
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
  
  // Generate HTML with ChatGPT-like formatting (based on the reference image)
  let htmlContent = '';
  
  // If RTL, set the direction for the entire content
  const mainDir = noteIsRTL ? 'rtl' : 'ltr';
  const mainAlign = noteIsRTL ? 'text-right' : 'text-left';
  
  htmlContent += `<div dir="${mainDir}" class="${mainAlign} space-y-4">`;
  
  sections.forEach(section => {
    // Add section title with proper styling and text direction
    if (section.title) {
      // Check if the title is already an HTML heading
      if (section.title.startsWith('<h')) {
        htmlContent += section.title;
      } else {
        htmlContent += `<h3 class="text-lg font-bold mb-3 mt-5 text-gray-900">${section.title}</h3>`;
      }
    }
    
    // Add bullet points
    if (section.items.length > 0) {
      htmlContent += `<ul class="space-y-3 mb-5">`;
      
      section.items.forEach(item => {
        // Process bold text within items (using markdown ** or __)
        const formattedItem = item.replace(/(\*\*|__)(.*?)\1/g, '<strong class="text-gray-900">$2</strong>');
        
        // Create consistent bullet points with proper alignment and spacing - ChatGPT style
        htmlContent += `<li class="flex ${noteIsRTL ? 'flex-row-reverse text-right' : 'text-left'} items-start">
          <span class="text-gray-800 flex-shrink-0 ${noteIsRTL ? 'ml-2' : 'mr-2'} mt-1.5">•</span>
          <span class="text-gray-700">${formattedItem}</span>
        </li>`;
      });
      
      htmlContent += `</ul>`;
    }
  });
  
  htmlContent += `</div>`;
  
  // Log the processed sections for debugging
  console.log("Processed summary sections:", {
    sectionCount: sections.length,
    sectionTitles: sections.map(s => s.title),
    totalItems: sections.reduce((count, section) => count + section.items.length, 0)
  });
  
  return { __html: htmlContent };
};
