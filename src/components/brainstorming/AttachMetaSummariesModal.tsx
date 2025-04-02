
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMetaSummaries } from '@/hooks/useMetaSummaries';
import { MetaSummary } from '@/types/meta-summary';
import { Search, FileStack } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { format } from 'date-fns';

interface AttachMetaSummariesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAttach: (metaSummaryId: string) => void;
}

export const AttachMetaSummariesModal: React.FC<AttachMetaSummariesModalProps> = ({
  isOpen,
  onClose,
  onAttach
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');
  const { metaSummaries, isLoading } = useMetaSummaries();
  const [filteredMetaSummaries, setFilteredMetaSummaries] = useState<MetaSummary[]>([]);
  
  // Reset search when the modal opens
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
    }
  }, [isOpen]);
  
  // Filter meta summaries based on search term
  useEffect(() => {
    if (metaSummaries) {
      const filtered = metaSummaries.filter(metaSummary => 
        metaSummary.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        metaSummary.content?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      setFilteredMetaSummaries(filtered);
    }
  }, [metaSummaries, searchTerm]);
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col ${isDarkMode ? 'bg-[#242C3D] text-gray-100 border-gray-700' : 'bg-white'}`}>
        <DialogHeader>
          <DialogTitle className={isDarkMode ? 'text-gray-100' : ''}>Attach Meta-Summary</DialogTitle>
          <DialogDescription className={isDarkMode ? 'text-gray-300' : 'text-gray-500'}>
            Select a meta-summary to attach to this chat.
          </DialogDescription>
        </DialogHeader>
        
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
            <div className={`flex flex-col items-center justify-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <FileStack className="h-10 w-10 mb-2 opacity-50" />
              {searchTerm ? 'No matching meta-summaries found' : 'No meta-summaries available'}
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredMetaSummaries.map((metaSummary) => (
                <li 
                  key={metaSummary.id} 
                  className={`
                    p-3 rounded-md cursor-pointer transition-colors
                    ${isDarkMode
                      ? 'hover:bg-gray-700 bg-gray-800 border border-gray-700'
                      : 'hover:bg-gray-100 bg-white border border-gray-200'
                    }
                  `}
                  onClick={() => onAttach(metaSummary.id)}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className={`font-medium ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>
                        {metaSummary.title}
                      </h3>
                      <span className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {format(new Date(metaSummary.created_at), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center my-1">
                      <span className={`text-xs ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>
                        <FileStack className="h-3 w-3 inline mr-1" />
                        {metaSummary.summaries_included.length} notes combined
                      </span>
                    </div>
                    <p className={`text-sm line-clamp-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {metaSummary.content}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        
        <DialogFooter>
          <Button 
            variant={isDarkMode ? "outline" : "secondary"} 
            onClick={onClose}
            className={isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-700' : ''}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AttachMetaSummariesModal;
