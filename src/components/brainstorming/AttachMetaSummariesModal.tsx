
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { MetaSummary } from '@/types/meta-summary';
import { Search, Layers } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

interface AttachMetaSummariesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAttach: (metaSummaryIds: string[]) => void;
  existingMetaSummaryIds?: string[];
  maxMetaSummaries?: number;
}

export const AttachMetaSummariesModal: React.FC<AttachMetaSummariesModalProps> = ({
  isOpen,
  onClose,
  onAttach,
  existingMetaSummaryIds = [],
  maxMetaSummaries = 3
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMetaSummaryIds, setSelectedMetaSummaryIds] = useState<string[]>([]);
  const { metaSummaries = [], isLoading } = useMetaSummaries();
  const [filteredMetaSummaries, setFilteredMetaSummaries] = useState<MetaSummary[]>([]);
  
  // Reset selections when the modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedMetaSummaryIds([]);
      setSearchTerm('');
    }
  }, [isOpen]);
  
  // Filter meta-summaries based on search term and already attached meta-summaries
  useEffect(() => {
    if (metaSummaries) {
      const filtered = metaSummaries
        .filter(metaSummary => !existingMetaSummaryIds.includes(metaSummary.id)) // Exclude already attached meta-summaries
        .filter(metaSummary => 
          metaSummary.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          metaSummary.content?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      
      setFilteredMetaSummaries(filtered);
    }
  }, [metaSummaries, searchTerm, existingMetaSummaryIds]);
  
  const toggleMetaSummarySelection = (metaSummaryId: string) => {
    setSelectedMetaSummaryIds(prev => {
      if (prev.includes(metaSummaryId)) {
        return prev.filter(id => id !== metaSummaryId);
      }
      
      // Check if we've reached the maximum number of meta-summaries
      if (prev.length + existingMetaSummaryIds.length >= maxMetaSummaries) {
        return prev;
      }
      
      return [...prev, metaSummaryId];
    });
  };
  
  const handleAttach = () => {
    onAttach(selectedMetaSummaryIds);
    onClose();
  };
  
  const remainingSlots = maxMetaSummaries - existingMetaSummaryIds.length;
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col ${isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'}`}>
        <DialogHeader>
          <DialogTitle className={isDarkMode ? 'text-gray-100' : ''}>Attach Meta-Summaries</DialogTitle>
          <DialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-500'}>
            {remainingSlots > 0
              ? `Select up to ${remainingSlots} meta-summar${remainingSlots !== 1 ? 'ies' : 'y'} to attach to this chat.`
              : 'Maximum number of meta-summaries already attached.'}
          </DialogDescription>
        </DialogHeader>
        
        {remainingSlots > 0 ? (
          <>
            {/* Search input */}
            <div className={`relative mb-4 ${isDarkMode ? 'text-gray-100' : ''}`}>
              <Search className={`absolute left-2 top-2.5 h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} />
              <Input
                placeholder="Search meta-summaries..."
                className={`pl-8 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : ''}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Meta-summaries list */}
            <div className="flex-1 overflow-y-auto pr-1 mb-4">
              {isLoading ? (
                <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Loading meta-summaries...
                </div>
              ) : filteredMetaSummaries.length === 0 ? (
                <div className={`flex justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {searchTerm ? 'No matching meta-summaries found' : 'No meta-summaries available to attach'}
                </div>
              ) : (
                <ul className="space-y-2">
                  {filteredMetaSummaries.map((metaSummary) => (
                    <li 
                      key={metaSummary.id} 
                      className={`
                        p-3 rounded-md cursor-pointer flex items-start
                        ${selectedMetaSummaryIds.includes(metaSummary.id)
                          ? isDarkMode
                            ? 'bg-indigo-900 border border-indigo-700'
                            : 'bg-indigo-50 border border-indigo-200'
                          : isDarkMode
                            ? 'hover:bg-gray-700 bg-gray-800 border border-gray-700'
                            : 'hover:bg-gray-100 bg-white border border-gray-200'
                        }
                      `}
                      onClick={() => toggleMetaSummarySelection(metaSummary.id)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedMetaSummaryIds.includes(metaSummary.id)}
                        onChange={() => toggleMetaSummarySelection(metaSummary.id)}
                        className="mr-3 mt-1"
                      />
                      <div className="flex-grow">
                        <h3 className={`font-medium flex items-center gap-1 ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                          <Layers className="h-4 w-4 text-primary" />
                          {metaSummary.title}
                        </h3>
                        <p className={`text-sm line-clamp-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          {metaSummary.content.slice(0, 120)}...
                        </p>
                        <div className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          {metaSummary.summaries_included.length} source{metaSummary.summaries_included.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className={`py-6 text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            You've reached the maximum limit of {maxMetaSummaries} meta-summaries for this chat.
            Remove some meta-summaries to add new ones.
          </div>
        )}
        
        <DialogFooter className="flex justify-between">
          <Button 
            variant={isDarkMode ? "outline" : "secondary"} 
            onClick={onClose}
            className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleAttach} 
            disabled={selectedMetaSummaryIds.length === 0 || remainingSlots <= 0}
            className={isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700' : ''}
          >
            Attach {selectedMetaSummaryIds.length > 0 ? `(${selectedMetaSummaryIds.length})` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
