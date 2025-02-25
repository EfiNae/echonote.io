import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Plus, MoreVertical, Edit, Trash2, Calendar, MessageCircle, X, User, Home, Bookmark, Archive, Settings, Upload } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Note {
  id: string;
  title: string;
  created_at: string;
  summary: string;
  pinned: boolean;
  content: string;
  type: string;
  file_path?: string;
  file_type?: string;
}

interface Group {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

interface Profile {
  user_type?: 'student' | 'professional';
  first_name?: string;
  last_name?: string;
}

const studentSuggestions = [
  'Lecture Notes',
  'Study Group Meeting',
  'Research Summary',
  'Assignment Notes'
];

const professionalSuggestions = [
  'Client Meeting',
  'Project Planning',
  'Team Sync',
  'Strategy Discussion'
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showNewNoteDialog, setShowNewNoteDialog] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [expandedNote, setExpandedNote] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
        return null;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('user_type, first_name, last_name')
        .eq('id', session.user.id)
        .maybeSingle();

      if (error) throw error;
      return profile as Profile;
    },
  });

  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('note_groups')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Group[];
    },
  });

  const { data: notes = [], refetch: refetchNotes } = useQuery({
    queryKey: ['notes', selectedGroup],
    queryFn: async () => {
      let query = supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return data as Note[];
    },
  });

  const suggestions = profile?.user_type === 'student' ? studentSuggestions : professionalSuggestions;

  const filteredNotes = notes.filter(note => {
    const matchesSearch = searchQuery.length === 0 ||
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.summary?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const pinnedNotes = filteredNotes.filter(note => note.pinned);
  const unpinnedNotes = filteredNotes.filter(note => !note.pinned);

  const formatDate = () => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };
    return now.toLocaleDateString('en-US', options);
  };

  const handleTogglePin = async (noteId: string, currentPinned: boolean) => {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ pinned: !currentPinned })
        .eq('id', noteId);

      if (error) throw error;
      refetchNotes();
      
      toast({
        title: currentPinned ? "Note unpinned" : "Note pinned",
        description: "Your note has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating note",
        description: error.message,
      });
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', noteId);

      if (error) throw error;
      refetchNotes();
      setExpandedNote(null);
      
      toast({
        title: "Note deleted",
        description: "Your note has been deleted successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting note",
        description: error.message,
      });
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-white flex flex-col shadow-sm">
        <div className="p-6">
          <div className="flex items-center">
            <svg viewBox="0 0 24 24" className="w-8 h-8 text-indigo-600" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19.5 12.5C19.5 11.12 20.62 10 22 10V9C22 5 21 4 17 4H7C3 4 2 5 2 9V9.5C3.38 9.5 4.5 10.62 4.5 12C4.5 13.38 3.38 14.5 2 14.5V15C2 19 3 20 7 20H17C21 20 22 19 22 15C20.62 15 19.5 13.88 19.5 12.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10 4V20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 5"/>
            </svg>
            <h1 className="text-xl font-bold ml-2 text-gray-800">EchoNote</h1>
          </div>
        </div>
        
        <nav className="flex-1 px-4 pb-4">
          <div className="mb-6">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-2">MAIN</h2>
            <ul className="space-y-1">
              <li>
                <button className="flex items-center w-full p-2 rounded-lg bg-indigo-50 text-indigo-600 font-medium">
                  <Home className="mr-3" size={18} />
                  <span>Dashboard</span>
                </button>
              </li>
              <li>
                <button className="flex items-center w-full p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all">
                  <Edit className="mr-3" size={18} />
                  <span>Brainstorming</span>
                </button>
              </li>
              <li>
                <button className="flex items-center w-full p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all">
                  <Bookmark className="mr-3" size={18} />
                  <span>Saved</span>
                </button>
              </li>
              <li>
                <Link 
                  to="/settings"
                  className="flex items-center w-full p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                >
                  <Settings className="mr-3" size={18} />
                  <span>Settings</span>
                </Link>
              </li>
            </ul>
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-3 px-2">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">GROUPS</h2>
              <button className="text-gray-500 hover:text-indigo-600 transition-colors">
                <Plus size={16} />
              </button>
            </div>
            <ul className="space-y-1">
              {groups.map(group => (
                <li key={group.id}>
                  <div className="flex items-center group relative">
                    <button 
                      onClick={() => setSelectedGroup(group.id)}
                      className={`flex items-center w-full p-2 rounded-lg ${
                        selectedGroup === group.id 
                          ? 'bg-gray-100 text-gray-900 font-medium' 
                          : 'text-gray-700 hover:bg-gray-100'
                      } transition-all`}
                    >
                      <div className={`w-3 h-3 rounded-full mr-3 ${group.color}`}></div>
                      <span>{group.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </nav>
        
        <div className="p-4 border-t border-gray-100 mt-auto">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold shadow-sm">
              {profile?.first_name?.[0]}{profile?.last_name?.[0]}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-800">{profile?.first_name} {profile?.last_name}</p>
              <div className="flex items-center">
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                  {profile?.user_type === 'student' ? 'Student' : 'Professional'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="px-8 pt-8 pb-4">
            <div className="flex justify-between items-center mb-2">
              <h1 className="text-3xl font-bold text-gray-800">
                {profile?.user_type === 'student' ? 'Study Notes' : 'Work Notes'}
              </h1>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder={profile?.user_type === 'student' ? 'Search study notes...' : 'Search work notes...'} 
                    className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm bg-gray-50"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                <button 
                  onClick={() => setShowNewNoteDialog(true)}
                  className="bg-indigo-600 text-white p-2 rounded-lg flex items-center hover:bg-indigo-700 transition-all shadow-sm"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>
            <p className="text-md text-gray-500">
              {formatDate()}
            </p>
          </div>
          
          <div className="px-8 pb-8">
            {pinnedNotes.length > 0 && (
              <>
                <div className="flex items-center mb-4">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-amber-400 mr-2">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <h2 className="text-sm font-medium text-gray-600">Pinned Notes</h2>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
                  {pinnedNotes.map(note => (
                    <div 
                      key={note.id} 
                      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden h-64 flex flex-col border border-gray-100"
                      onClick={() => setExpandedNote(note.id)}
                    >
                      <div className="p-5 flex-1 flex flex-col h-full">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-semibold text-gray-900 line-clamp-2 text-lg">{note.title}</h3>
                          <button 
                            className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTogglePin(note.id, note.pinned);
                            }}
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                        
                        <p className="text-xs text-gray-500 mb-3">
                          {new Date(note.created_at).toLocaleDateString()}
                        </p>
                        
                        <p className="text-sm text-gray-700 line-clamp-4 flex-1">{note.summary}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            
            <div className="flex items-center mb-4">
              <h2 className="text-sm font-medium text-gray-600">All Notes</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {unpinnedNotes.map(note => (
                <div 
                  key={note.id}
                  className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col border border-gray-100"
                  style={{ minHeight: '200px', maxHeight: '280px' }}
                  onClick={() => setExpandedNote(note.id)}
                >
                  <div className="p-5 flex-1 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-semibold text-gray-900 line-clamp-2">{note.title}</h3>
                      <button 
                        className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-1"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <MoreVertical size={16} />
                      </button>
                    </div>
                    
                    <p className="text-xs text-gray-500 mb-3">
                      {new Date(note.created_at).toLocaleDateString()}
                    </p>
                    
                    <p className="text-sm text-gray-700 line-clamp-4 flex-1">{note.summary}</p>
                    
                    <div className="flex justify-between items-center pt-3 mt-auto border-t border-gray-100">
                      <span className="text-xs px-2 py-1 bg-gray-50 text-gray-700 rounded-full">
                        {note.type}
                      </span>
                      <div className="flex items-center space-x-2">
                        <button 
                          className="text-gray-300 hover:text-amber-400" 
                          title="Pin note"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTogglePin(note.id, note.pinned);
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              <div 
                onClick={() => setShowNewNoteDialog(true)}
                className="bg-white rounded-lg border border-dashed border-gray-300 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50 transition-all flex items-center justify-center"
                style={{ minHeight: '200px' }}
              >
                <div className="flex flex-col items-center p-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-3">
                    <Plus size={24} className="text-indigo-600" />
                  </div>
                  <span className="text-gray-600 font-medium">Create new note</span>
                  <p className="text-xs text-gray-400 mt-1">Click to add a new note</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Create New Note Dialog */}
      {showNewNoteDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-gray-800">Create New Note</h3>
                <button 
                  onClick={() => setShowNewNoteDialog(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-4">
                <button className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
                    <MessageCircle size={20} className="text-indigo-600" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-medium text-gray-900">Record Audio</h4>
                    <p className="text-sm text-gray-500">Start recording your meeting or lecture</p>
                  </div>
                </button>
                
                <button className="w-full p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-all flex items-center">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-4">
                    <Upload size={20} className="text-indigo-600" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-medium text-gray-900">Upload File</h4>
                    <p className="text-sm text-gray-500">Upload MP3, video, PDF, or Word document</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {expandedNote && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b">
              <div className="flex items-center">
                <h3 className="font-semibold text-xl text-gray-800">
                  {notes.find(note => note.id === expandedNote)?.title}
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-500 hover:text-indigo-600 transition-colors rounded-lg hover:bg-gray-100">
                  <Edit size={18} />
                </button>
                <button 
                  className="p-2 text-gray-500 hover:text-amber-500 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={() => {
                    const note = notes.find(note => note.id === expandedNote);
                    if (note) {
                      handleTogglePin(note.id, note.pinned);
                    }
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <button 
                  className="p-2 text-gray-500 hover:text-red-600 transition-colors rounded-lg hover:bg-gray-100"
                  onClick={() => {
                    if (expandedNote) {
                      handleDeleteNote(expandedNote);
                    }
                  }}
                >
                  <Trash2 size={18} />
                </button>
                <button 
                  onClick={() => setExpandedNote(null)}
                  className="p-2 text-gray-500 hover:text-gray-700 transition-colors rounded-lg hover:bg-gray-100 ml-2"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex mb-4">
                <div className="text-xs text-gray-500">
                  {notes.find(note => note.id === expandedNote)?.created_at && 
                    new Date(notes.find(note => note.id === expandedNote)!.created_at).toLocaleDateString()}
                </div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-2">AI Summary</h4>
                <p className="text-gray-600">
                  {notes.find(note => note.id === expandedNote)?.summary}
                </p>
              </div>
              
              <div className="prose max-w-none">
                <p className="text-gray-700">
                  {notes.find(note => note.id === expandedNote)?.content}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
