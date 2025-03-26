
import React from 'react';

interface JobErrorDetailsProps {
  errorDetails: string | null;
  jobErrorDetails: Array<{operation: string, errors: string}> | null;
}

const JobErrorDetails: React.FC<JobErrorDetailsProps> = ({ 
  errorDetails, 
  jobErrorDetails 
}) => {
  if (!errorDetails && !jobErrorDetails) return null;
  
  return (
    <>
      {errorDetails && (
        <div className="mt-3 text-sm text-red-600 bg-red-50 p-2 rounded">
          <strong>Error Details:</strong> {errorDetails}
        </div>
      )}
      
      {jobErrorDetails && (
        <div className="mt-3 text-sm text-red-600 bg-red-50 p-2 rounded">
          <strong>Conversion Errors:</strong>
          <ul className="list-disc pl-5 mt-1">
            {jobErrorDetails.map((detail, index) => (
              <li key={index}>
                <strong>{detail.operation}:</strong> {detail.errors}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};

export default JobErrorDetails;
