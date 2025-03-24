
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Clock, Link2, Database, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface ErrorMessageProps {
  title?: string;
  message: string;
  debugInfo?: {
    tokenReceived: string | null;
    noteFound: boolean;
    expiration: string | null;
    supabaseError?: string;
    noteId?: string;
  };
  showDebug?: boolean;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ 
  title = "Error", 
  message,
  debugInfo,
  showDebug = false
}) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="text-center max-w-md">
        <div className="mb-4 flex justify-center">
          <AlertTriangle className="h-12 w-12 text-amber-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">{title}</h2>
        <p className="text-gray-600 mb-6">{message}</p>
        
        {showDebug && debugInfo && (
          <Accordion type="single" collapsible className="w-full mb-6">
            <AccordionItem value="debug">
              <AccordionTrigger className="text-sm font-medium">Debug Information</AccordionTrigger>
              <AccordionContent>
                <Card className="p-4 bg-gray-100 text-left">
                  <ul className="text-xs space-y-2">
                    <li className="flex items-center">
                      <Link2 className="mr-2 h-3 w-3 flex-shrink-0" />
                      <span className="mr-2">Token:</span> 
                      {debugInfo.tokenReceived ? 
                        <Badge variant="outline" className="ml-auto truncate max-w-[120px]">{debugInfo.tokenReceived}</Badge> : 
                        <Badge variant="destructive" className="ml-auto">Missing</Badge>}
                    </li>
                    <li className="flex items-center">
                      <AlertTriangle className="mr-2 h-3 w-3 flex-shrink-0" />
                      <span className="mr-2">Note Found:</span>
                      <Badge variant={debugInfo.noteFound ? "secondary" : "destructive"} className="ml-auto">
                        {debugInfo.noteFound ? 'Yes' : 'No'}
                      </Badge>
                    </li>
                    {debugInfo.noteId && (
                      <li className="flex items-center">
                        <Database className="mr-2 h-3 w-3 flex-shrink-0" />
                        <span className="mr-2">Note ID:</span>
                        <Badge variant="outline" className="ml-auto truncate max-w-[120px]">
                          {debugInfo.noteId}
                        </Badge>
                      </li>
                    )}
                    {debugInfo.expiration && (
                      <li className="flex items-center">
                        <Clock className="mr-2 h-3 w-3 flex-shrink-0" />
                        <span className="mr-2">Expires:</span>
                        <Badge variant="outline" className="ml-auto">
                          {new Date(debugInfo.expiration).toLocaleString()}
                        </Badge>
                      </li>
                    )}
                    {debugInfo.supabaseError && (
                      <li className="pt-2">
                        <div className="bg-red-50 p-2 rounded border border-red-100 text-red-800 text-[10px] break-words">
                          <strong>Error:</strong> {debugInfo.supabaseError}
                        </div>
                      </li>
                    )}
                  </ul>
                </Card>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
        
        <Link to="/">
          <Button>
            <ArrowLeft className="mr-2" size={16} />
            Return Home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default ErrorMessage;
