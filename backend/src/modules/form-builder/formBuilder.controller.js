const asyncHandler = require('../../shared/utils/asyncHandler');
const formBuilderService = require('./formBuilder.service');

const listFields = asyncHandler(async (req, res) => {
  const fields = await formBuilderService.getFormFields(req.params.eventId, req.org.id);
  res.json({
    success: true,
    data: { fields },
  });
});

const replaceFields = asyncHandler(async (req, res) => {
  const fields = await formBuilderService.saveFormFields(
    req.params.eventId,
    req.org.id,
    req.body.fields
  );
  res.json({
    success: true,
    data: { fields },
  });
});

module.exports = {
  listFields,
  replaceFields,
};
