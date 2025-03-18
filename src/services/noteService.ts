
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

// Function to ensure content is properly formatted as HTML
export const ensureHtmlFormat = (content: string): string => {
  // If the content doesn't look like HTML, convert it to HTML format
  if (!content.includes('<') || !content.includes('>')) {
    const paragraphs = content.split(/\n\s*\n/); // Split by empty lines
    
    const formattedParagraphs = paragraphs.map(paragraph => {
      if (paragraph.trim()) {
        return `<p>${paragraph.trim()}</p>`;
      }
      return '';
    }).join('');
    
    return formattedParagraphs;
  }
  
  return content;
};

// Function to format summary content with more structured HTML
export const formatSummaryAsHtml = (summary: string): string => {
  // If the content doesn't look like HTML, convert it to HTML format
  if (!summary.includes('<') || !summary.includes('>')) {
    // Basic conversion from text to HTML
    let processedContent = summary
      .split('\n')
      .map(line => {
        // Convert headers
        if (line.match(/^#+\s/)) {
          const level = (line.match(/^#+/) || [''])[0].length;
          const headerContent = line.replace(/^#+\s/, '');
          return `<h${Math.min(level, 3)}>${headerContent}</h${Math.min(level, 3)}>`;
        }
        
        // Convert bullet points
        if (line.match(/^[-*•]\s/)) {
          const bulletContent = line.replace(/^[-*•]\s/, '');
          return `<li>${bulletContent}</li>`;
        }
        
        // Convert numbered lists
        if (line.match(/^\d+\.\s/)) {
          const listContent = line.replace(/^\d+\.\s/, '');
          return `<li>${listContent}</li>`;
        }
        
        // Regular paragraphs
        if (line.trim()) {
          return `<p>${line}</p>`;
        }
        
        return '';
      })
      .join('');
    
    // Wrap bullet points in ul tags
    processedContent = processedContent.replace(/<li>(.+?)<\/li>/g, '<ul><li>$1</li></ul>');
    // Fix nested ul tags
    processedContent = processedContent.replace(/<\/ul><ul>/g, '');
    
    return processedContent;
  }
  
  return summary;
};

export const createNote = async (
  profile: UserProfile,
  content: string,
  summary: string,
  language?: string,
  isRTL: boolean = false
) => {
  console.log(`Creating note with content length ${content.length}, summary length ${summary.length}`);
  console.log(`Language: ${language || 'not specified'}, RTL: ${isRTL}`);

  // Format content and summary as HTML
  const formattedContent = ensureHtmlFormat(content);
  const formattedSummary = formatSummaryAsHtml(summary);

  const { data, error } = await supabase
    .from('notes')
    .insert([
      {
        title: `Meeting Note ${new Date().toLocaleString()}`,
        content: formattedContent,
        summary: formattedSummary,
        type: 'audio',
        user_id: profile.id,
        language: language || null,
        is_rtl: isRTL
      }
    ])
    .select('id');

  if (error) {
    console.error('Error creating note:', error);
    throw error;
  }

  console.log('Note created successfully with ID:', data?.[0]?.id);
  return data?.[0]?.id;
};
