const express = require('express');
const router = express.Router();
const apsClient = require('../services/aps-client');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/hubs', async (req, res) => {
  try {
    const data = await apsClient.getHubs(req.session.accessToken);
    res.json(data);
  } catch (error) {
    console.error('Error fetching hubs:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch hubs',
      message: error.message 
    });
  }
});

router.get('/collections/:hubId', async (req, res) => {
  try {
    const { hubId } = req.params;
    const data = await apsClient.getCollections(req.session.accessToken, hubId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching collections:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch collections',
      message: error.message 
    });
  }
});

router.get('/contents/:collectionId', async (req, res) => {
  try {
    const { collectionId } = req.params;
    const data = await apsClient.getContents(req.session.accessToken, collectionId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching contents:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch contents',
      message: error.message 
    });
  }
});

router.get('/revisions/:contentId', async (req, res) => {
  try {
    const { contentId } = req.params;
    const data = await apsClient.getRevisions(req.session.accessToken, contentId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching revisions:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch revisions',
      message: error.message 
    });
  }
});

router.get('/representations/:revisionId', async (req, res) => {
  try {
    const { revisionId } = req.params;
    const data = await apsClient.getRepresentations(req.session.accessToken, revisionId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching representations:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch representations',
      message: error.message 
    });
  }
});

router.get('/download/:representationId', async (req, res) => {
  try {
    const { representationId } = req.params;
    const data = await apsClient.getRepresentationSignedUrl(req.session.accessToken, representationId);
    res.json(data);
  } catch (error) {
    console.error('Error getting download URL:', error.message);
    res.status(500).json({ 
      error: 'Failed to get download URL',
      message: error.message 
    });
  }
});

router.get('/viewer/token', async (req, res) => {
  try {
    const tokenData = await apsClient.get2LeggedToken();
    res.json({ 
      access_token: tokenData.access_token,
      expires_in: tokenData.expires_in 
    });
  } catch (error) {
    console.error('Error getting viewer token:', error.message);
    res.status(500).json({ 
      error: 'Failed to get viewer token',
      message: error.message 
    });
  }
});

module.exports = router;
