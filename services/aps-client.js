const axios = require('axios');

class APSClient {
  constructor() {
    this.clientId = process.env.APS_CLIENT_ID;
    this.clientSecret = process.env.APS_CLIENT_SECRET;
    this.callbackUrl = process.env.APS_CALLBACK_URL;
    this.authUrl = process.env.APS_AUTH_URL;
    this.apiUrl = process.env.APS_API_URL;
    
    this.scopes = [
      'data:read',
      'viewables:read',
      'bucket:read'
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

  async getHubs(accessToken) {
    const url = `${this.apiUrl}/project/v1/hubs`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url);
  }

  async getCollections(accessToken, hubId) {
    const url = `${this.apiUrl}/content-catalog/v2/collections`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url, null, {
      'filter[hubId]': hubId
    });
  }

  async getContents(accessToken, collectionId) {
    const url = `${this.apiUrl}/content-catalog/v2/contents`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url, null, {
      'filter[collectionId]': collectionId
    });
  }

  async getRevisions(accessToken, contentId) {
    const url = `${this.apiUrl}/content-catalog/v2/revisions`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url, null, {
      'filter[contentId]': contentId
    });
  }

  async getRepresentations(accessToken, revisionId) {
    const url = `${this.apiUrl}/content-catalog/v2/representations`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url, null, {
      'filter[revisionId]': revisionId
    });
  }

  async getRepresentationSignedUrl(accessToken, representationId) {
    const url = `${this.apiUrl}/content-catalog/v2/representations/${representationId}/signedUrl`;
    return this.makeAuthenticatedRequest(accessToken, 'GET', url);
  }

  async get2LeggedToken() {
    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'client_credentials');
      params.append('scope', 'viewables:read');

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
}

module.exports = new APSClient();
