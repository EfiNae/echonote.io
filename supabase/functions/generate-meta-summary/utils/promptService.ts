
import { supabaseClient } from './supabaseClient.ts';

export async function getSystemPrompt(promptId: string): Promise<string> {
  try {
    console.log(`Fetching system prompt with ID: "${promptId}"`);
    
    const { data, error } = await supabaseClient
      .from('system_prompts')
      .select('content')
      .eq('id', promptId)
      .single();

    if (error) {
      console.error('Error fetching system prompt:', error);
      console.warn('Using fallback prompt because of error.');
      return 'You are a Meta-Summary generator. Your task is to produce a comprehensive, well-organized synthesis of multiple summaries. Analyze connections between the content, identify main themes, and create a cohesive narrative that captures all key insights. The output should be structured with clear sections, bullet points where appropriate, and maintain the same level of detail and formality as the input summaries. Make sure to preserve important technical details, statistics, and key quotes.';
    }

    if (!data || !data.content) {
      console.warn(`No prompt found with ID "${promptId}" or content is empty.`);
      console.warn('Using fallback prompt.');
      return 'You are a Meta-Summary generator. Your task is to produce a comprehensive, well-organized synthesis of multiple summaries. Analyze connections between the content, identify main themes, and create a cohesive narrative that captures all key insights. The output should be structured with clear sections, bullet points where appropriate, and maintain the same level of detail and formality as the input summaries. Make sure to preserve important technical details, statistics, and key quotes.';
    }

    console.log(`Successfully retrieved system prompt "${promptId}" (${data.content.length} chars)`);
    return data.content;
  } catch (error) {
    console.error('Error in getSystemPrompt:', error);
    console.warn('Using fallback prompt due to exception.');
    return 'You are a Meta-Summary generator. Your task is to produce a comprehensive, well-organized synthesis of multiple summaries. Analyze connections between the content, identify main themes, and create a cohesive narrative that captures all key insights. The output should be structured with clear sections, bullet points where appropriate, and maintain the same level of detail and formality as the input summaries. Make sure to preserve important technical details, statistics, and key quotes.';
  }
}
