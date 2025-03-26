
import React from 'react';

interface CloudConvertKeyErrorProps {
  errorDetails: string | null;
  keyInfo: any;
  errorStatusCode: number | null;
}

const CloudConvertKeyError: React.FC<CloudConvertKeyErrorProps> = ({ 
  errorDetails, 
  keyInfo, 
  errorStatusCode 
}) => {
  return (
    <div className="p-3 bg-red-50 border border-red-200 rounded-lg mb-4">
      <h4 className="text-red-700 font-medium">CloudConvert API Key Error</h4>
      <p className="text-sm text-red-600 mt-1">
        {errorDetails || "The CloudConvert API key is not valid or has insufficient permissions."}
      </p>
      
      {keyInfo && (
        <div className="text-xs text-red-500 mt-2 p-2 bg-red-100 rounded">
          <p><strong>Key Format:</strong> {keyInfo.format}</p>
          <p><strong>Key Length:</strong> {keyInfo.length} characters</p>
          <p><strong>Key Preview:</strong> {keyInfo.preview}</p>
          {errorStatusCode && <p><strong>Status Code:</strong> {errorStatusCode}</p>}
        </div>
      )}
      
      <p className="text-xs text-red-500 mt-2">
        Please check your Supabase Edge Function Secret for CLOUDCONVERT_API_KEY. The key should be a valid JWT token starting with "eyJ".
      </p>
    </div>
  );
};

export default CloudConvertKeyError;
