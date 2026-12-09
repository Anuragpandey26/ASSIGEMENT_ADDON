const asyncHandler = require('../../shared/utils/asyncHandler');
const landingPageService = require('./landingPage.service');

const getConfig = asyncHandler(async (req, res) => {
  const data = await landingPageService.getLandingPageConfig(req.params.eventId, req.org.id);
  res.json({
    success: true,
    data,
  });
});

const updateConfig = asyncHandler(async (req, res) => {
  const landingPage = await landingPageService.saveLandingPageConfig(
    req.params.eventId,
    req.org.id,
    req.body
  );
  res.json({
    success: true,
    data: { landingPage },
  });
});

const uploadAsset = asyncHandler(async (req, res) => {
  const uploaded = await landingPageService.uploadBuilderAsset(
    req.params.eventId,
    req.org.id,
    req.file
  );
  res.status(201).json({
    success: true,
    data: uploaded,
  });
});

module.exports = {
  getConfig,
  updateConfig,
  uploadAsset,
};
