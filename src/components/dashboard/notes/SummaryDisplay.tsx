
import { formatSummary } from '@/utils/summaryFormatting';

interface SummaryDisplayProps {
  summary: string;
  isRTL: boolean;
}

const SummaryDisplay = ({ summary, isRTL }: SummaryDisplayProps) => {
  // Process the summary into HTML with proper formatting
  const formattedSummary = formatSummary(summary, isRTL);
  
  return (
    <div 
      className={`${isRTL ? 'rtl-summary' : ''} note-content`}
      dir={isRTL ? 'rtl' : 'ltr'}
      style={{
        direction: isRTL ? 'rtl' : 'ltr',
        textAlign: isRTL ? 'right' : 'left',
        unicodeBidi: isRTL ? 'plaintext' : 'normal'
      }}
      dangerouslySetInnerHTML={formattedSummary}
    />
  );
};

export default SummaryDisplay;
