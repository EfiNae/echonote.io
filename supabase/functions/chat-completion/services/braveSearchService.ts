
// Service for handling Brave Search API requests

// Fetch search results from Brave Search API
export const fetchBraveSearchResults = async (query: string, limit: number = 5): Promise<any> => {
  const braveApiKey = Deno.env.get('BRAVE_SEARCH_API_KEY');
  
  if (!braveApiKey) {
    console.error('BRAVE_SEARCH_API_KEY is missing in environment variables');
    throw new Error('Missing Brave Search API key in environment');
  }
  
  try {
    console.log(`Fetching search results for query: "${query}" (limit: ${limit})`);
    
    // Check if this is likely a non-English query
    const nonLatinChars = /[^\x00-\x7F]/g;
    const hasNonLatinChars = nonLatinChars.test(query);
    
    if (hasNonLatinChars) {
      console.log(`Query contains non-Latin characters, likely a non-English search request`);
    }
    
    // Build the URL with query parameters
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.append('q', query);
    url.searchParams.append('count', limit.toString());
    
    // For non-English queries, don't limit results to a specific country
    if (hasNonLatinChars) {
      console.log(`Using universal search settings for non-Latin query`);
    } else {
      // Default parameters for English queries
      // could add country or language parameters here if needed
    }
    
    console.log(`Making request to: ${url.toString()} (redacted API key)`);
    
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': braveApiKey
      }
    });
    
    // Log complete response information for debugging
    console.log(`Brave Search API response status: ${response.status} ${response.statusText}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Brave Search API error: ${response.status} ${response.statusText}`);
      console.error(`Error details: ${errorText}`);
      throw new Error(`Failed to call Brave Search API: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`Received ${data.web?.results?.length || 0} search results from Brave Search API`);
    
    // Log the first two results for debugging (truncated to avoid excessive logs)
    if (data.web?.results?.length > 0) {
      console.log('Search results sample:');
      data.web.results.slice(0, 2).forEach((result: any, index: number) => {
        console.log(`Result ${index + 1}:`, {
          title: result.title,
          url: result.url,
          descriptionPreview: result.description?.substring(0, 100) + '...'
        });
      });
    } else {
      console.log('No results returned from Brave Search API');
    }
    
    return data;
  } catch (error) {
    console.error('Error in fetchBraveSearchResults:', error);
    console.error('Error stack:', error.stack);
    throw error;
  }
}

// Format search results for prompt with inline citation format
export const formatSearchResultsForPrompt = (searchData: any): string => {
  if (!searchData?.web?.results || searchData.web.results.length === 0) {
    return "No search results found.";
  }

  const results = searchData.web.results;

  // Detect if results might be in a RTL language like Hebrew or Arabic
  const firstResultTitle = results[0]?.title || '';
  const firstResultDescription = results[0]?.description || '';
  const rtlRegex = /[\u0590-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  const isRTLContent = rtlRegex.test(firstResultTitle) || rtlRegex.test(firstResultDescription);

  // Format the results with markdown-ready sources
  let formattedResults = "Here are the search results from the web:\n\n";

  results.forEach((result: any, index: number) => {
    formattedResults += `**Source ${index + 1}:** [${result.title}](${result.url})\n`;
    formattedResults += `${result.description || 'No description available'}\n\n`;
  });

  // Add inline citation instructions
  formattedResults += "---\n";
  formattedResults += "CITATION INSTRUCTIONS:\n";
  formattedResults += "Cite sources using INLINE markdown links embedded naturally in your response text.\n\n";

  formattedResults += "CORRECT examples:\n";
  formattedResults += '- "According to [this research on performance optimization](https://example.com), the key factors are..."\n';
  formattedResults += '- "The [official documentation](https://docs.example.com) explains that..."\n';
  formattedResults += '- "As noted in [a recent study](https://research.example.com), results show..."\n\n';

  formattedResults += "INCORRECT (do NOT use):\n";
  formattedResults += '- "According to the results [1]..." (numbered citations)\n';
  formattedResults += '- Listing sources at the end of your response\n\n';

  if (isRTLContent) {
    formattedResults += "NOTE: These results are in a right-to-left language. Respond in the same language.\n";
  }

  formattedResults += "Use descriptive link text (2-5 words) that indicates the source topic.";

  return formattedResults;
}
