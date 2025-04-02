
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export async function generateMetaSummary(
  summaries: { id: string; title: string; content: string }[],
  title: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-meta-summary', {
      body: { 
        summaries,
        title
      }
    });
    
    if (error) {
      throw new Error(`Failed to generate meta-summary: ${error.message}`);
    }
    
    if (!data || !data.metaSummary) {
      throw new Error('Invalid response format from OpenAI service');
    }
    
    return data.metaSummary;
  } catch (error) {
    console.error('Error generating meta-summary:', error);
    toast({
      title: 'Failed to generate summary',
      description: error instanceof Error ? error.message : 'Unknown error occurred',
      variant: 'destructive',
    });
    return null;
  }
}
