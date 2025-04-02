
import { Loader2 } from 'lucide-react';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { MetaSummaryCard } from './metaSummary/MetaSummaryCard';

const MetaSummaryList = () => {
  const { metaSummaries, isLoading } = useMetaSummaries();
  
  if (isLoading) {
    return (
      <div className="flex justify-center my-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!metaSummaries || metaSummaries.length === 0) {
    return null;
  }
  
  return (
    <div className="mb-8">
      <h2 className="text-xl font-semibold mb-4 flex items-center">
        <span>Meta-Summaries</span>
        <span className="ml-2 text-sm text-muted-foreground font-normal">
          ({metaSummaries.length})
        </span>
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {metaSummaries.map((metaSummary) => (
          <MetaSummaryCard 
            key={metaSummary.id} 
            metaSummary={metaSummary}
          />
        ))}
      </div>
    </div>
  );
};

export default MetaSummaryList;
