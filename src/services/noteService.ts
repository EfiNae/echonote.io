
import { supabase } from '@/integrations/supabase/client';
import { UserProfile } from '@/types/notes';

export const createNote = async (
  profile: UserProfile,
  transcription: string,
  summary: string,
  fileType: string
): Promise<void> => {
  console.log('Creating note', {
    userId: profile.id,
    fileType,
    transcriptionLength: transcription.length,
    summaryLength: summary.length
  });

  // Process the content to ensure it's in HTML format for consistent display
  const processContent = (content: string) => {
    // If the content doesn't look like HTML, convert it to HTML format
    if (!content.includes('<') || !content.includes('>')) {
      // For transcription, convert to paragraphs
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

  // Process the summary content
  const processSummary = (content: string) => {
    // If the content doesn't look like HTML, convert it to HTML format
    if (!content.includes('<') || !content.includes('>')) {
      // Basic conversion from text to HTML
      let processedContent = content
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
    
    return content;
  };

  const processedTranscription = processContent(transcription);
  const processedSummary = processSummary(summary);

  try {
    const { error } = await supabase
      .from('notes')
      .insert({
        title: `Meeting Note ${new Date().toLocaleString()}`,
        content: processedTranscription,
        summary: processedSummary,
        type: 'audio' as const,
        user_id: profile.id,
        file_type: fileType
      });

    if (error) {
      console.error('Error creating note:', error);
      throw error;
    }

    console.log('Note created successfully');
  } catch (error) {
    console.error('Error in createNote:', error);
    throw error;
  }
};
