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

router.get('/hubs/:hubId/collections', async (req, res) => {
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

router.get('/hubs/:hubId/contents', async (req, res) => {
  try {
    const { hubId } = req.params;
    const { collectionId } = req.query; // Get collectionId from query parameters
    const data = await apsClient.getContents(req.session.accessToken, hubId, collectionId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching contents:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch contents',
      message: error.message 
    });
  }
});

router.get('/hubs/:hubId/contents/:contentId/revisions', async (req, res) => {
  try {
    const { hubId, contentId } = req.params;
    const data = await apsClient.getRevisions(req.session.accessToken, hubId, contentId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching revisions:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch revisions',
      message: error.message 
    });
  }
});

router.get('/hubs/:hubId/contents/:contentId/revisions/:revisionId/representations', async (req, res) => {
  try {
    const { hubId, contentId, revisionId } = req.params;
    const data = await apsClient.getRepresentations(req.session.accessToken, hubId, contentId, revisionId);
    res.json(data);
  } catch (error) {
    console.error('Error fetching representations:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch representations',
      message: error.message 
    });
  }
});

router.post('/hubs/:hubId/contents/:contentId/revisions/:revisionId/representations/:representationId/download', async (req, res) => {
  try {
    const { hubId, contentId, revisionId, representationId } = req.params;
    const downloadType = req.query.type || 'CONTENT'; // Default to CONTENT if not provided
    console.log('Download request - IDs:', { hubId, contentId, revisionId, representationId, downloadType });
    const data = await apsClient.getRepresentationDownloadUrl(
      req.session.accessToken, 
      hubId, 
      contentId, 
      revisionId, 
      representationId, 
      downloadType
    );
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

router.get('/user/me', async (req, res) => {
  try {
    if (req.session.userProfile) {
      res.json(req.session.userProfile);
    } else {
      res.status(404).json({ error: 'User profile not found' });
    }
  } catch (error) {
    console.error('Error getting user profile:', error.message);
    res.status(500).json({ 
      error: 'Failed to get user profile',
      message: error.message 
    });
  }
});

// Translation workflow
router.post('/translate', async (req, res) => {
  try {
    const { hubId, contentId, revisionId, representationId, fileName } = req.body;
    
    console.log('Starting translation for:', { hubId, contentId, revisionId, representationId, fileName });
    
    // Get 2-legged token for OSS and Model Derivative
    const tokenData = await apsClient.get2LeggedToken();
    const accessToken = tokenData.access_token;
    
    // Step 1: Create bucket if not exists
    await apsClient.createBucket(accessToken);
    
    // Step 2: Download file from Content Catalog
    console.log('Downloading file from Content Catalog...');
    const fileBuffer = await apsClient.downloadRepresentationFile(
      req.session.accessToken,
      hubId,
      contentId,
      revisionId,
      representationId
    );
    
    console.log('File downloaded, size:', fileBuffer.length);
    
    // Step 3: Upload to OSS
    const objectKey = `${contentId}_${revisionId}_${Date.now()}_${fileName}`;
    console.log('Uploading to OSS as:', objectKey);
    const uploadResult = await apsClient.uploadObject(accessToken, objectKey, fileBuffer);
    
    // Step 4: Get URN from upload result
    const urn = Buffer.from(uploadResult.objectId).toString('base64').replace(/=/g, '');
    console.log('File uploaded, URN:', urn);
    
    // Step 5: Submit translation job
    console.log('Submitting translation job...');
    const translationResult = await apsClient.translateToSVF2(accessToken, urn);
    
    res.json({
      urn: urn,
      status: 'submitted',
      result: translationResult
    });
  } catch (error) {
    console.error('Translation error:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Translation failed',
      message: error.message,
      details: error.response?.data
    });
  }
});

// Check translation status
router.get('/translate/status/:urn', async (req, res) => {
  try {
    const { urn } = req.params;
    
    // Get 2-legged token
    const tokenData = await apsClient.get2LeggedToken();
    const accessToken = tokenData.access_token;
    
    const manifest = await apsClient.getTranslationStatus(accessToken, urn);
    
    res.json({
      status: manifest.status,
      progress: manifest.progress,
      manifest: manifest
    });
  } catch (error) {
    console.error('Error checking translation status:', error.message);
    res.status(500).json({
      error: 'Failed to check translation status',
      message: error.message
    });
  }
});

module.exports = router;
