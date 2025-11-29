
import { Note } from '@/types/notes';
import { MoreVertical } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { isRTL } from '@/utils/rtlDetection';

interface NoteCardProps {
  note: Note;
  onNoteClick: (noteId: string) => void;
  onPinNote: (noteId: string, pinned: boolean) => void;
  variant?: 'default' | 'pinned';
}

const NoteCard = ({ note, onNoteClick, onPinNote, variant = 'default' }: NoteCardProps) => {
  const isPinned = variant === 'pinned';

  // Strip HTML tags from summary for display in card
  const cleanSummary = note.summary?.replace(/<\/?[^>]+(>|$)/g, "") || "";

  // Strip markdown formatting from title
  const cleanTitle = note.title
    .replace(/\*\*([^*]+?):\*\*/g, '$1:') // Remove **Text:** formatting
    .replace(/\*\*([^*]+?)\*\*/g, '$1')   // Remove **Text** formatting
    .trim();

  // Determine the correct language to display
  const detectedRTL = isRTL(cleanSummary || cleanTitle || "");
  // If we detect RTL or the note is marked as RTL, display Hebrew, otherwise use the stored language
  const displayLanguage = detectedRTL || note.is_rtl ? "HE" : (note.language?.toUpperCase() || "EN");

  // Determine text alignment based on language
  const textAlignment = detectedRTL || note.is_rtl ? "text-right" : "text-left";
  const contentDirection = detectedRTL || note.is_rtl ? "rtl" : "ltr";
  
  return (
    <div
      className={`
        relative overflow-hidden rounded-card cursor-pointer flex flex-col
        bg-gradient-to-br from-card to-surface
        border-l-4 border-l-primary
        shadow-[0_1px_3px_rgba(0,0,0,0.05),0_20px_25px_-5px_rgba(0,0,0,0.05)]
        hover:shadow-[0_4px_6px_rgba(0,0,0,0.05),0_30px_40px_-10px_rgba(0,0,0,0.08)]
        hover:-translate-y-0.5 hover:rotate-[0.3deg]
        transition-all duration-normal
        group
        ${isPinned ? 'h-64' : ''}
      `}
      style={!isPinned ? { minHeight: '200px', maxHeight: '280px' } : undefined}
      onClick={() => onNoteClick(note.id)}
      dir={contentDirection}
    >
      <div className="p-5 flex-1 flex flex-col h-full">
        <div className="flex justify-between items-start mb-4 gap-3">
          <h3 className={`
            font-display font-semibold text-card-foreground note-card-title line-clamp-2
            ${isPinned ? 'text-xl' : 'text-lg'}
            ${textAlignment}
            relative
          `}>
            {cleanTitle}
            {/* Gradient fade effect for long titles */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-card pointer-events-none" />
          </h3>
          <button
            className="
              text-muted-foreground hover:text-primary flex-shrink-0 p-1.5 rounded-md
              transition-all duration-fast
              opacity-0 group-hover:opacity-100
              hover:bg-primary/10
            "
            onClick={(e) => {
              e.stopPropagation();
              onPinNote(note.id, note.pinned);
            }}
          >
            <MoreVertical size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs text-muted-foreground font-medium">
            {formatDate(note.created_at)}
          </span>
          <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-[10px] font-semibold uppercase tracking-wide">
            {displayLanguage}
          </span>
          {note.type && (
            <span className="px-2 py-0.5 bg-surface text-muted-foreground rounded-full text-[10px] font-medium">
              {note.type}
            </span>
          )}
        </div>

        <p className={`
          text-sm text-card-foreground/70 note-card-content line-clamp-4 flex-1 leading-relaxed
          ${textAlignment}
        `}>
          {cleanSummary}
        </p>

        {/* Footer with pin action */}
        {!isPinned && (
          <div className="flex justify-end items-center pt-3 mt-auto">
            <button
              className={`
                flex items-center gap-1.5 px-2.5 py-1.5 rounded-md
                text-xs font-medium transition-all duration-fast
                ${note.pinned
                  ? 'bg-accent/10 text-accent'
                  : 'text-muted-foreground hover:bg-primary/10 hover:text-primary'
                }
                opacity-0 group-hover:opacity-100
              `}
              title={note.pinned ? "Unpin note" : "Pin note"}
              onClick={(e) => {
                e.stopPropagation();
                onPinNote(note.id, note.pinned);
              }}
              aria-label={note.pinned ? "Unpin note" : "Pin note"}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill={note.pinned ? "currentColor" : "none"} xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {note.pinned ? 'Pinned' : 'Pin'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteCard;
