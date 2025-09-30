import { supabase } from './supabase';
import { API_BASE_URL } from './supabase';

/**
 * API client with authentication handling
 */
class ApiClient {
  /**
   * Make an authenticated API request
   * @param url API endpoint URL
   * @param options Fetch options
   * @returns Response from the API
   */
  async fetch(url: string, options: RequestInit = {}): Promise<Response> {
    // Determine if the URL is absolute or relative
    const isAbsoluteUrl = url.startsWith('http://') || url.startsWith('https://');
    const fullUrl = isAbsoluteUrl ? url : url.startsWith('/api') ? url : `${API_BASE_URL}/${url.startsWith('/') ? url.substring(1) : url}`;
    
    console.log(`Making API request to: ${fullUrl}`);
    
    // Get current session
    const { data } = await supabase.auth.getSession();
    const session = data?.session;
    
    console.log('Current session status:', session ? 'Active' : 'No session');

    // Add authorization header if we have a session
    if (session?.access_token) {
      console.log('Adding auth token to request');
      const headers = {
        ...options.headers,
        Authorization: `Bearer ${session.access_token}`
      };
      options = { ...options, headers };
    } else {
      console.warn('No auth token available for request');
    }

    // Make the request
    const response = await fetch(fullUrl, options);

    // If we get a 401 Unauthorized, the token might be expired
    if (response.status === 401) {
      console.log('Received 401, attempting to refresh session...');
      // Try to refresh the session
      const { data: refreshData } = await supabase.auth.refreshSession();
      
      // If we got a new session, retry the request with the new token
      if (refreshData?.session?.access_token) {
        console.log('Session refreshed, retrying request...');
        const refreshedHeaders = {
          ...options.headers,
          Authorization: `Bearer ${refreshData.session.access_token}`
        };
        
        return fetch(fullUrl, { ...options, headers: refreshedHeaders });
      }
    }

    return response;
  }

  /**
   * Make a GET request
   */
  async get(url: string, options: RequestInit = {}): Promise<Response> {
    return this.fetch(url, { ...options, method: 'GET' });
  }

  /**
   * Make a POST request
   */
  async post(url: string, data: any, options: RequestInit = {}): Promise<Response> {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    return this.fetch(url, {
      ...options,
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
  }

  /**
   * Make a PUT request
   */
  async put(url: string, data: any, options: RequestInit = {}): Promise<Response> {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    return this.fetch(url, {
      ...options,
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
  }

  /**
   * Make a DELETE request
   */
  async delete(url: string, options: RequestInit = {}): Promise<Response> {
    return this.fetch(url, { ...options, method: 'DELETE' });
  }

  // 🔒 Account Management Methods
  
  /**
   * Lock an account using SOAP integration
   */
  async lockAccount(msisdn: string, reason: string, otpCode: string): Promise<Response> {
    return this.post('/api/transactions/lock-account', {
      msisdn,
      reason,
      otpCode
    });
  }

  /**
   * Unlock an account using SOAP integration  
   */
  async unlockAccount(msisdn: string, otpCode: string): Promise<Response> {
    return this.post('/api/transactions/unlock-account', {
      msisdn,
      otpCode
    });
  }

  /**
   * Request OTP for a specific action
   */
  async requestOTP(action: string): Promise<Response> {
    return this.post('/api/auth/request-otp', {
      action
    });
  }

  /**
   * Credit an account using SOAP integration
   */
  async creditAccount(toAccountId: string, amount: number, reference: string, description: string, otpCode: string): Promise<Response> {
    return this.post('/api/transactions/credit', {
      toAccountId,
      amount,
      reference,
      description,
      otpCode
    });
  }

  /**
   * Debit an account using SOAP integration
   */
  async debitAccount(fromAccountId: string, amount: number, reference: string, description: string, otpCode: string): Promise<Response> {
    return this.post('/api/transactions/debit', {
      fromAccountId,
      amount,
      reference,
      description,
      otpCode
    });
  }
}

// Export a singleton instance
export const api = new ApiClient();
