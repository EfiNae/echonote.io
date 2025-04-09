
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
    
    const response = await fetch('https://api.search.brave.com/res/v1/web/search', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': braveApiKey
      },
      // Add query parameters
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      params: new URLSearchParams({
        q: query,
        count: limit.toString()
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Brave Search API error:', response.status, response.statusText);
      console.error('Error details:', errorText);
      throw new Error(`Failed to call Brave Search API: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`Received ${data.web?.results?.length || 0} search results`);
    
    return data;
  } catch (error) {
    console.error('Error in fetchBraveSearchResults:', error);
    throw error;
  }
}

// Format search results for use in chat prompt
export const formatSearchResultsForPrompt = (searchData: any): string => {
  if (!searchData?.web?.results || searchData.web.results.length === 0) {
    return "No search results found.";
  }
  
  const results = searchData.web.results;
  
  // Format the results into a readable prompt
  let formattedResults = "Here are the search results from the web:\n\n";
  
  results.forEach((result: any, index: number) => {
    formattedResults += `[${index + 1}] "${result.title}"\n`;
    formattedResults += `URL: ${result.url}\n`;
    formattedResults += `Description: ${result.description}\n\n`;
  });
  
  formattedResults += "Please use these search results to answer the user's question. Include relevant information from these sources and cite them when appropriate using the source numbers [1], [2], etc.\n";
  
  return formattedResults;
}
