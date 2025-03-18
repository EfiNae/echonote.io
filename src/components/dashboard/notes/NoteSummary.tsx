
import React, { useState } from 'react';
import { Edit } from 'lucide-react';
import QuillEditor from './QuillEditor';

interface NoteSummaryProps {
  summary: string;
  isRTL: boolean;
  onSave: (content: string) => Promise<void>;
}

const NoteSummary: React.FC<NoteSummaryProps> = ({ summary, isRTL, onSave }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Process the content to ensure HTML format
  const processContent = (content: string) => {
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

  const processedSummary = processContent(summary);

  const handleSave = async (newContent: string) => {
    setIsSaving(true);
    try {
      await onSave(newContent);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving summary:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-gray-50 p-6 rounded-lg mb-6 relative">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-sm font-medium text-gray-700">AI Summary</h4>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="text-gray-500 hover:text-indigo-600 transition-colors"
            aria-label="Edit summary"
          >
            <Edit size={16} />
          </button>
        )}
      </div>
      
      <QuillEditor
        content={processedSummary}
        isEditing={isEditing}
        isRTL={isRTL}
        onSave={handleSave}
        onCancel={() => setIsEditing(false)}
      />
      
      {isSaving && (
        <div className="absolute inset-0 bg-white/70 flex items-center justify-center rounded-lg">
          <div className="text-sm text-gray-600">Saving changes...</div>
        </div>
      )}
    </div>
  );
};

export default NoteSummary;
