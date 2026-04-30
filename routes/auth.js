const express = require('express');
const router = express.Router();
const apsClient = require('../services/aps-client');

router.get('/login', (req, res) => {
  const authUrl = apsClient.getAuthorizationUrl();
  res.redirect(authUrl);
});

router.get('/callback', async (req, res) => {
  const { code, error, error_description } = req.query;

  if (error) {
    console.error('OAuth error:', error, error_description);
    return res.redirect('/login.html?error=' + encodeURIComponent(error_description || error));
  }

  if (!code) {
    return res.redirect('/login.html?error=No authorization code received');
  }

  try {
    const tokenData = await apsClient.exchangeCodeForToken(code);
    
    req.session.accessToken = tokenData.access_token;
    req.session.refreshToken = tokenData.refresh_token;
    req.session.expiresAt = Date.now() + (tokenData.expires_in * 1000);
    
    // Fetch user profile
    try {
      const userProfile = await apsClient.getUserProfile(tokenData.access_token);
      req.session.userProfile = userProfile;
    } catch (profileError) {
      console.error('Error fetching user profile:', profileError.message);
      // Continue even if profile fetch fails
    }
    
    res.redirect('/');
  } catch (error) {
    console.error('Error during OAuth callback:', error.message);
    res.redirect('/login.html?error=' + encodeURIComponent('Authentication failed. Please try again.'));
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/login.html');
  });
});

router.get('/status', (req, res) => {
  if (req.session.accessToken) {
    res.json({ 
      authenticated: true,
      expiresAt: req.session.expiresAt
    });
  } else {
    res.json({ authenticated: false });
  }
});

module.exports = router;
