
import React, { useState } from 'react';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { Card } from '@/components/ui/card';
import { Loader2, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@/components/ui/carousel";

interface MetaSummaryListProps {
  onMetaSummaryClick: (id: string) => void;
}

const MetaSummaryList: React.FC<MetaSummaryListProps> = ({ onMetaSummaryClick }) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const { metaSummaries, isLoading } = useMetaSummaries();
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className={`animate-spin h-6 w-6 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`} />
      </div>
    );
  }
  
  if (metaSummaries.length === 0) {
    return null;
  }
  
  // Only display the most recent 3 meta summaries by default
  const displayedMetaSummaries = metaSummaries;
  
  return (
    <div className="mb-8">
      <h2 className={`text-lg font-semibold mb-4 flex items-center ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
        <FileText className="mr-2 h-5 w-5" />
        Meta-Summaries
      </h2>
      
      <div className="relative">
        <Carousel className="w-full">
          <CarouselContent>
            {displayedMetaSummaries.map((metaSummary) => (
              <CarouselItem key={metaSummary.id} className="md:basis-1/3">
                <Card 
                  className={`cursor-pointer hover:shadow-md transition-all mx-2 h-full ${
                    isDarkMode 
                      ? 'bg-gray-800 border-gray-700 hover:bg-gray-750 text-white' 
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => onMetaSummaryClick(metaSummary.id)}
                >
                  <div className="p-4">
                    <h3 className={`font-medium mb-2 ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                      {metaSummary.title}
                    </h3>
                    <p className={`text-sm line-clamp-3 mb-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {metaSummary.content.slice(0, 150)}...
                    </p>
                    <div className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'} flex justify-between items-center`}>
                      <span>
                        {format(new Date(metaSummary.created_at), 'MMM d, yyyy')}
                      </span>
                      <span>{metaSummary.summaries_included.length} source{metaSummary.summaries_included.length !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="hidden md:block">
            <CarouselPrevious className="left-0" />
            <CarouselNext className="right-0" />
          </div>
        </Carousel>
      </div>
    </div>
  );
};

export default MetaSummaryList;
