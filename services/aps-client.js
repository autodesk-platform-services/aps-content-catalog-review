const axios = require('axios');

class APSClient {
  constructor() {
    this.clientId = process.env.APS_CLIENT_ID;
    this.clientSecret = process.env.APS_CLIENT_SECRET;
    this.callbackUrl = process.env.APS_CALLBACK_URL;
    this.authUrl = process.env.APS_AUTH_URL;
    this.apiUrl = process.env.APS_API_URL;
    this.bucketKey = process.env.APS_BUCKET_KEY || 'aps-content-catalog-bucket';
    
    this.scopes = [
      'data:read',
      'data:write',
      'viewables:read',
      'bucket:read',
      'bucket:create',
      'user-profile:read'
    ];
  }

  getAuthorizationUrl() {
    const scope = this.scopes.join(' ');
    return `${this.authUrl}/authorize?response_type=code&client_id=${this.clientId}&redirect_uri=${encodeURIComponent(this.callbackUrl)}&scope=${encodeURIComponent(scope)}`;
  }

  async exchangeCodeForToken(code) {
    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'authorization_code');
      params.append('code', code);
      params.append('redirect_uri', this.callbackUrl);

      const response = await axios.post(
        `${this.authUrl}/token`,
        params,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error exchanging code for token:', error.response?.data || error.message);
      throw new Error('Failed to exchange authorization code for token');
    }
  }

  async refreshAccessToken(refreshToken) {
    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'refresh_token');
      params.append('refresh_token', refreshToken);

      const response = await axios.post(
        `${this.authUrl}/token`,
        params,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error refreshing token:', error.response?.data || error.message);
      throw new Error('Failed to refresh access token');
    }
  }

  async makeAuthenticatedRequest(accessToken, method, url, data = null, params = null) {
    try {
      const config = {
        method,
        url,
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      };

      if (data) {
        config.data = data;
      }

      if (params) {
        config.params = params;
      }

      const response = await axios(config);
      return response.data;
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('TOKEN_EXPIRED');
      }
      console.error('API request error:', error.response?.data || error.message);
      throw error;
    }
  }

  // Helper function to fetch all pages of paginated results
  async makeAuthenticatedRequestWithPagination(accessToken, method, url, data = null, params = null) {
    let allResults = [];
    let currentUrl = url;
    
    try {
      while (currentUrl) {
        const response = await this.makeAuthenticatedRequest(accessToken, method, currentUrl, data, params);
        
        // Accumulate results
        if (response.data && Array.isArray(response.data)) {
          allResults = allResults.concat(response.data);
        } else if (response.results && Array.isArray(response.results)) {
          allResults = allResults.concat(response.results);
        }
        
        // Check for next page
        if (response.pagination && response.pagination.nextUrl) {
          currentUrl = response.pagination.nextUrl;
          // Clear params for subsequent requests (nextUrl is complete)
          params = null;
          data = null;
        } else {
          currentUrl = null; // No more pages
        }
      }
      
      // Return in the same format as original response
      return {
        data: allResults,
        pagination: { limit: allResults.length }
      };
    } catch (error) {
      console.error('Paginated request error:', error.message);
      throw error;
    }
  }

  async getHubs(accessToken) {
    const url = `${this.apiUrl}/content-catalog/v2/hubs`;
    return this.makeAuthenticatedRequestWithPagination(accessToken, 'GET', url);
  }

  async getCollections(accessToken, hubId) {
    const url = `${this.apiUrl}/content-catalog/v2/hubs/${hubId}/collections`;
    return this.makeAuthenticatedRequestWithPagination(accessToken, 'GET', url);
  }

  async getContents(accessToken, hubId, collectionId) {
    let url = `${this.apiUrl}/content-catalog/v2/hubs/${hubId}/contents`;
    // Add filter for collectionId if provided
    if (collectionId) {
      url += `?filter[collectionId]=${encodeURIComponent(collectionId)}`;
    }
    return this.makeAuthenticatedRequestWithPagination(accessToken, 'GET', url);
  }

  async getRevisions(accessToken, hubId, contentId) {
    const url = `${this.apiUrl}/content-catalog/v2/hubs/${hubId}/contents/${contentId}/revisions`;
    return this.makeAuthenticatedRequestWithPagination(accessToken, 'GET', url);
  }

  async getRepresentations(accessToken, hubId, contentId, revisionId) {
    const url = `${this.apiUrl}/content-catalog/v2/hubs/${hubId}/contents/${contentId}/revisions/${revisionId}/representations`;
    return this.makeAuthenticatedRequestWithPagination(accessToken, 'GET', url);
  }

  async getRepresentationDownloadUrl(accessToken, hubId, contentId, revisionId, representationId, downloadType = 'CONTENT') {
    const url = `${this.apiUrl}/content-catalog/v2/hubs/${hubId}/contents/${contentId}/revisions/${revisionId}/representations/${representationId}:get-download-url`;
    // Add required query parameter type with the selected download type
    return this.makeAuthenticatedRequest(accessToken, 'POST', url, {}, { type: downloadType });
  }

  async getUserProfile(accessToken) {
    const url = 'https://api.userprofile.autodesk.com/userinfo';
    return this.makeAuthenticatedRequest(accessToken, 'GET', url);
  }

  async get2LeggedToken() {
    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'client_credentials');
      params.append('scope', 'data:read data:write data:create bucket:read bucket:create');

      const response = await axios.post(
        `${this.authUrl}/token`,
        params,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error getting 2-legged token:', error.response?.data || error.message);
      throw new Error('Failed to get 2-legged token for viewer');
    }
  }

  // OSS Bucket Operations
  async createBucket(accessToken) {
    try {
      const url = `${this.apiUrl}/oss/v2/buckets`;
      const data = {
        bucketKey: this.bucketKey,
        policyKey: 'persistent'
      };
      
      return await this.makeAuthenticatedRequest(accessToken, 'POST', url, data);
    } catch (error) {
      // Bucket already exists (409) is OK
      if (error.response?.status === 409) {
        console.log('Bucket already exists, continuing...');
        return { bucketKey: this.bucketKey };
      }
      throw error;
    }
  }

  async uploadObject(accessToken, objectKey, fileBuffer) {
    try {
      // Step 1: Get signed S3 upload URL (modern approach)
      const signedUrlResponse = await axios.get(
        `${this.apiUrl}/oss/v2/buckets/${this.bucketKey}/objects/${encodeURIComponent(objectKey)}/signeds3upload`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );
      
      const uploadUrl = signedUrlResponse.data.urls[0];
      const uploadKey = signedUrlResponse.data.uploadKey;
      
      // Step 2: Upload directly to S3
      await axios.put(uploadUrl, fileBuffer, {
        headers: {
          'Content-Type': 'application/octet-stream'
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      });
      
      // Step 3: Complete the upload to finalize the object
      const completeResponse = await axios.post(
        `${this.apiUrl}/oss/v2/buckets/${this.bucketKey}/objects/${encodeURIComponent(objectKey)}/signeds3upload`,
        {
          uploadKey: uploadKey
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return completeResponse.data;
    } catch (error) {
      console.error('Error uploading object:', error.response?.data || error.message);
      throw error;
    }
  }

  // Model Derivative Operations
  async translateToSVF2(accessToken, urn) {
    const url = `${this.apiUrl}/modelderivative/v2/designdata/job`;
    const data = {
      input: {
        urn: urn
      },
      output: {
        formats: [
          {
            type: 'svf2',
            views: ['2d', '3d']
          }
        ]
      }
    };
    
    return this.makeAuthenticatedRequest(accessToken, 'POST', url, data);
  }

  async getTranslationStatus(accessToken, urn) {
    const url = `${this.apiUrl}/modelderivative/v2/designdata/${urn}/manifest`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url);
  }

  // Download file from Content Catalog and return buffer
  async downloadRepresentationFile(accessToken, hubId, contentId, revisionId, representationId) {
    try {
      // Get download URL
      const urlData = await this.getRepresentationDownloadUrl(
        accessToken, 
        hubId, 
        contentId, 
        revisionId, 
        representationId, 
        'CONTENT'
      );
      
      const downloadUrl = urlData.url || urlData.signedUrl;
      
      if (!downloadUrl) {
        throw new Error('No download URL returned');
      }
      
      // Download the file
      const response = await axios.get(downloadUrl, {
        responseType: 'arraybuffer'
      });
      
      return Buffer.from(response.data);
    } catch (error) {
      console.error('Error downloading representation file:', error.message);
      throw error;
    }
  }
}

module.exports = new APSClient();
