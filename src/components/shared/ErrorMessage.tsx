
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Clock, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ErrorMessageProps {
  title?: string;
  message: string;
  debugInfo?: {
    tokenReceived: string | null;
    noteFound: boolean;
    expiration: string | null;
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
          <Card className="p-4 mb-6 bg-gray-100 text-left">
            <p className="text-xs font-medium mb-2">Debug Information:</p>
            <ul className="text-xs space-y-1">
              <li className="flex items-center">
                <Link2 className="mr-2 h-3 w-3" />
                Token: {debugInfo.tokenReceived ? 
                  <Badge variant="outline" className="ml-2">{debugInfo.tokenReceived.substring(0, 8)}...</Badge> : 
                  <Badge variant="destructive" className="ml-2">Missing</Badge>}
              </li>
              <li className="flex items-center">
                <AlertTriangle className="mr-2 h-3 w-3" />
                Note Found: <Badge variant={debugInfo.noteFound ? "secondary" : "destructive"} className="ml-2">
                  {debugInfo.noteFound ? 'Yes' : 'No'}
                </Badge>
              </li>
              {debugInfo.expiration && (
                <li className="flex items-center">
                  <Clock className="mr-2 h-3 w-3" />
                  Expires: <Badge variant="outline" className="ml-2">
                    {new Date(debugInfo.expiration).toLocaleString()}
                  </Badge>
                </li>
              )}
            </ul>
          </Card>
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
