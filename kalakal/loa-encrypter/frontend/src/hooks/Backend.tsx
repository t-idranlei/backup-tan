import  { useState, useEffect } from 'react';
import axios, { AxiosError} from 'axios';

interface HealthResponse {
  status: string;
  service: string;
  version: string;
  timestamp: string;
}

interface ExtractorReponse {
  success: string;
  account_number: string;
  last4_account: string; // Convert to number datatype in function.
  new_filename: string;
  text_preview: string;
  error: string | null;
}

interface TrackUserResponse {
  success: string;
  total_users: string;
  message: string;
}

export async function ExtractorAPI(inputFile: File) {
  const formData = new FormData();
  formData.append('pdf', inputFile);

  try {
    const response = await axios.post<ExtractorReponse>(
      '/api/extract-account',
      formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );
    
    return {
      accountNumber: Number(response.data.account_number),
      lastFourDigits: Number(response.data.last4_account)
    };
  } 
  catch (error) {
    const axiosError = error as AxiosError<{ error: string }>;
    const errorMessage: string = axiosError.response?.data?.error || 'Error! Unknown error!';
    console.error(errorMessage);

    return null;
  }
}

export function ApiHealth() {
  const [healthStatus, setHealthStatus] = useState<string>('Checking...');
  const [isHealthy, setIsHealthy] = useState<boolean>(true); // Set to true to avoid tripping alerts meant for actual failures.

  useEffect( () => {
    axios.get<HealthResponse>('/api/health')
      .then((response) => {
        console.log("Are you picking this up? Good.");

        setHealthStatus(response.data.status);
        setIsHealthy(true);
      })
      .catch((error: AxiosError) => {
        setHealthStatus('Down');
        setIsHealthy(false);
        console.error('Flask API Error: ', error.message);
      });
  }, []);

  return [healthStatus, isHealthy];
}

export async function TrackUser() {
  try {
    const response = await axios.post<TrackUserResponse>(
      '/api/track-user',
      {}
    );

    console.log(response.data.message);
  }
  catch (error) {
    console.error(error);
  }
}