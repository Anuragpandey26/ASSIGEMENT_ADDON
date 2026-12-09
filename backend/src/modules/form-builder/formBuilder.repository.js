const { getPrisma } = require('../../config/prisma');

async function findFieldsByEventId(eventId) {
  return getPrisma().eventFormField.findMany({
    where: { event_id: eventId },
    select: {
      id: true,
      event_id: true,
      field_key: true,
      label: true,
      field_type: true,
      placeholder: true,
      is_required: true,
      options: true,
      validation_rules: true,
      sort_order: true,
    },
    orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
  });
}

async function replaceFieldsForEvent(tx, eventId, fields) {
  await tx.eventFormField.deleteMany({ where: { event_id: eventId } });

  const inserted = [];
  for (let i = 0; i < fields.length; i += 1) {
    const f = fields[i];
    const row = await tx.eventFormField.create({
      data: {
        event_id: eventId,
        field_key: f.field_key,
        label: f.label,
        field_type: f.field_type,
        placeholder: f.placeholder || null,
        is_required: Boolean(f.is_required),
        options: f.options || [],
        validation_rules: f.validation_rules || {},
        sort_order: i,
      },
      select: {
        id: true,
        event_id: true,
        field_key: true,
        label: true,
        field_type: true,
        placeholder: true,
        is_required: true,
        options: true,
        validation_rules: true,
        sort_order: true,
      },
    });
    inserted.push(row);
  }

  return inserted;
}

module.exports = {
  findFieldsByEventId,
  replaceFieldsForEvent,
};
