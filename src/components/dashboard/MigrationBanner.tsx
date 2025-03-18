
import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { migrateNotesToHtml } from '@/services/noteMigrationService';
import { RefreshCw, XCircle, Check } from 'lucide-react';

const MigrationBanner = () => {
  const { toast } = useToast();
  const [isMigrating, setIsMigrating] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [migrationResult, setMigrationResult] = useState<{
    success?: boolean;
    migratedCount?: number;
  } | null>(null);

  if (isDismissed) {
    return null;
  }

  const handleMigration = async () => {
    setIsMigrating(true);
    try {
      const result = await migrateNotesToHtml();
      
      setMigrationResult({
        success: result.success,
        migratedCount: result.migratedCount
      });
      
      if (result.success) {
        toast({
          title: "Migration successful",
          description: `${result.migratedCount} notes were converted to HTML format.`,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Migration partially failed",
          description: `${result.migratedCount} notes were migrated, but some errors occurred.`,
        });
      }
    } catch (error: any) {
      setMigrationResult({ success: false, migratedCount: 0 });
      toast({
        variant: "destructive",
        title: "Migration failed",
        description: error.message,
      });
    } finally {
      setIsMigrating(false);
    }
  };

  return (
    <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6 rounded shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-blue-800 font-medium">Note Format Update</h3>
          <p className="text-blue-700 text-sm mt-1">
            Some of your notes may need to be updated to display correctly with the new editor. 
            Run the migration to convert all your notes to the new format.
          </p>
          
          {migrationResult && (
            <div className={`mt-2 text-sm ${migrationResult.success ? 'text-green-600' : 'text-amber-600'}`}>
              {migrationResult.success ? (
                <div className="flex items-center">
                  <Check size={16} className="mr-1" /> 
                  {migrationResult.migratedCount} notes migrated successfully
                </div>
              ) : (
                <div className="flex items-center">
                  <XCircle size={16} className="mr-1" /> 
                  Migration completed with some issues
                </div>
              )}
            </div>
          )}
          
          <div className="mt-3">
            <button 
              onClick={handleMigration}
              disabled={isMigrating}
              className="bg-blue-500 hover:bg-blue-600 text-white text-sm py-1 px-3 rounded mr-2 flex items-center"
            >
              {isMigrating ? (
                <>
                  <RefreshCw size={14} className="mr-1 animate-spin" />
                  Migrating...
                </>
              ) : (
                'Run Migration'
              )}
            </button>
          </div>
        </div>
        <button 
          onClick={() => setIsDismissed(true)}
          className="text-blue-400 hover:text-blue-600"
          aria-label="Dismiss"
        >
          <XCircle size={20} />
        </button>
      </div>
    </div>
  );
};

export default MigrationBanner;
