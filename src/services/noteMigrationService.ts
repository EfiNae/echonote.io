
import { supabase } from '@/integrations/supabase/client';
import { Note } from '@/types/notes';
import { formatSummaryAsHtml, ensureHtmlFormat } from '@/services/noteService';

/**
 * Migrates all notes for the current user from markdown/plain text to HTML format
 */
export const migrateNotesToHtml = async (): Promise<{
  success: boolean;
  migratedCount: number;
  errors: string[];
}> => {
  const errors: string[] = [];
  let migratedCount = 0;

  try {
    // Fetch all notes for the current user
    const { data: notes, error } = await supabase
      .from('notes')
      .select('*');

    if (error) {
      throw error;
    }

    if (!notes || notes.length === 0) {
      return { success: true, migratedCount: 0, errors };
    }

    console.log(`Found ${notes.length} notes to process`);

    // Process each note
    for (const note of notes) {
      try {
        // Check if content and summary need to be converted to HTML
        const needsContentMigration = note.content && (!note.content.includes('<') || !note.content.includes('>'));
        const needsSummaryMigration = note.summary && (!note.summary.includes('<') || !note.summary.includes('>'));

        if (!needsContentMigration && !needsSummaryMigration) {
          console.log(`Note ${note.id} already in HTML format, skipping`);
          continue;
        }

        // Format content and summary as HTML
        const formattedContent = needsContentMigration 
          ? ensureHtmlFormat(note.content || '') 
          : note.content;
        
        const formattedSummary = needsSummaryMigration 
          ? formatSummaryAsHtml(note.summary || '') 
          : note.summary;

        // Update the note in the database
        const { error: updateError } = await supabase
          .from('notes')
          .update({
            content: formattedContent,
            summary: formattedSummary
          })
          .eq('id', note.id);

        if (updateError) {
          throw updateError;
        }

        migratedCount++;
        console.log(`Successfully migrated note ${note.id}`);
      } catch (noteError: any) {
        const errorMessage = `Error migrating note ${note.id}: ${noteError.message}`;
        console.error(errorMessage);
        errors.push(errorMessage);
      }
    }

    return {
      success: errors.length === 0,
      migratedCount,
      errors
    };
  } catch (error: any) {
    const errorMessage = `Migration failed: ${error.message}`;
    console.error(errorMessage);
    errors.push(errorMessage);
    return {
      success: false,
      migratedCount,
      errors
    };
  }
};
