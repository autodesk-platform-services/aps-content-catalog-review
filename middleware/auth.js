const apsClient = require('../services/aps-client');

async function requireAuth(req, res, next) {
  if (!req.session.accessToken) {
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'Please log in to continue' 
    });
  }

  if (Date.now() >= req.session.expiresAt) {
    if (req.session.refreshToken) {
      try {
        const tokenData = await apsClient.refreshAccessToken(req.session.refreshToken);
        
        req.session.accessToken = tokenData.access_token;
        req.session.refreshToken = tokenData.refresh_token;
        req.session.expiresAt = Date.now() + (tokenData.expires_in * 1000);
        
        return next();
      } catch (error) {
        console.error('Failed to refresh token:', error.message);
        req.session.destroy();
        return res.status(401).json({ 
          error: 'TokenExpired',
          message: 'Session expired. Please log in again.' 
        });
      }
    } else {
      req.session.destroy();
      return res.status(401).json({ 
        error: 'TokenExpired',
        message: 'Session expired. Please log in again.' 
      });
    }
  }

  next();
}

module.exports = { requireAuth };
