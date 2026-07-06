import express from 'express';
import { pool } from './db.js';
import { removeUploadedFile, toPublicImagePath, upload } from './uploads.js';

export const assetsRouter = express.Router();

function cleanNullable(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return value;
}

function holdingDuration(purchaseDate, disposalDate) {
  if (!purchaseDate) {
    return '-';
  }

  const start = new Date(`${purchaseDate}T00:00:00`);
  const end = disposalDate ? new Date(`${disposalDate}T00:00:00`) : new Date();

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return '-';
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const previousMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += previousMonth.getDate();
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const parts = [];
  if (years) parts.push(`${years}y`);
  if (months) parts.push(`${months}m`);
  if (days || parts.length === 0) parts.push(`${days}d`);
  return parts.join(' ');
}

function withComputedFields(asset) {
  return {
    ...asset,
    holding_duration: holdingDuration(asset.purchase_date, asset.disposal_date),
    status: asset.disposal_date ? 'disposed' : asset.maintenance_date ? 'maintenance' : 'active'
  };
}

function assetPayload(body, imagePath) {
  return {
    product_name: body.product_name?.trim(),
    description: body.description?.trim(),
    purchased_by: body.purchased_by?.trim(),
    purchase_date: body.purchase_date,
    purchase_value: Number(body.purchase_value || 0),
    maintenance_date: cleanNullable(body.maintenance_date),
    disposal_date: cleanNullable(body.disposal_date),
    notes: cleanNullable(body.notes?.trim()),
    image_path: imagePath
  };
}

function validateAsset(payload) {
  const missing = ['product_name', 'description', 'purchased_by', 'purchase_date'].filter((key) => !payload[key]);
  if (missing.length) {
    return `Missing required fields: ${missing.join(', ')}`;
  }
  if (Number.isNaN(payload.purchase_value) || payload.purchase_value < 0) {
    return 'Purchase value must be a positive number.';
  }
  return null;
}

assetsRouter.get('/', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || 'all');

    const clauses = [];
    const params = {};

    if (search) {
      clauses.push('(product_name LIKE :search OR description LIKE :search)');
      params.search = `%${search}%`;
    }

    if (status === 'active') {
      clauses.push('disposal_date IS NULL AND maintenance_date IS NULL');
    } else if (status === 'maintenance') {
      clauses.push('disposal_date IS NULL AND maintenance_date IS NOT NULL');
    } else if (status === 'disposed') {
      clauses.push('disposal_date IS NOT NULL');
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await pool.execute(
      `SELECT * FROM assets ${where} ORDER BY updated_at DESC, id DESC`,
      params
    );

    res.json(rows.map(withComputedFields));
  } catch (error) {
    next(error);
  }
});

assetsRouter.get('/summary', async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN disposal_date IS NULL AND maintenance_date IS NULL THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN disposal_date IS NULL AND maintenance_date IS NOT NULL THEN 1 ELSE 0 END) AS maintenance,
        COALESCE(SUM(purchase_value), 0) AS total_purchase_value
      FROM assets
    `);
    res.json({
      total: Number(rows[0].total || 0),
      active: Number(rows[0].active || 0),
      maintenance: Number(rows[0].maintenance || 0),
      total_purchase_value: Number(rows[0].total_purchase_value || 0)
    });
  } catch (error) {
    next(error);
  }
});

assetsRouter.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM assets WHERE id = :id', { id: req.params.id });
    if (!rows.length) {
      return res.status(404).json({ message: 'Asset not found.' });
    }
    return res.json(withComputedFields(rows[0]));
  } catch (error) {
    return next(error);
  }
});

assetsRouter.post('/', upload.single('image'), async (req, res, next) => {
  const payload = assetPayload(req.body, toPublicImagePath(req.file));
  const validationError = validateAsset(payload);

  if (validationError) {
    await removeUploadedFile(payload.image_path);
    return res.status(400).json({ message: validationError });
  }

  try {
    const [result] = await pool.execute(
      `INSERT INTO assets
        (product_name, description, purchased_by, purchase_date, purchase_value, maintenance_date, disposal_date, notes, image_path)
       VALUES
        (:product_name, :description, :purchased_by, :purchase_date, :purchase_value, :maintenance_date, :disposal_date, :notes, :image_path)`,
      payload
    );
    const [rows] = await pool.execute('SELECT * FROM assets WHERE id = :id', { id: result.insertId });
    return res.status(201).json(withComputedFields(rows[0]));
  } catch (error) {
    await removeUploadedFile(payload.image_path);
    return next(error);
  }
});

assetsRouter.put('/:id', upload.single('image'), async (req, res, next) => {
  try {
    const [existingRows] = await pool.execute('SELECT * FROM assets WHERE id = :id', { id: req.params.id });
    if (!existingRows.length) {
      await removeUploadedFile(toPublicImagePath(req.file));
      return res.status(404).json({ message: 'Asset not found.' });
    }

    const existing = existingRows[0];
    const nextImagePath = req.file ? toPublicImagePath(req.file) : existing.image_path;
    const payload = assetPayload(req.body, nextImagePath);
    const validationError = validateAsset(payload);

    if (validationError) {
      await removeUploadedFile(toPublicImagePath(req.file));
      return res.status(400).json({ message: validationError });
    }

    await pool.execute(
      `UPDATE assets
       SET product_name = :product_name,
           description = :description,
           purchased_by = :purchased_by,
           purchase_date = :purchase_date,
           purchase_value = :purchase_value,
           maintenance_date = :maintenance_date,
           disposal_date = :disposal_date,
           notes = :notes,
           image_path = :image_path
       WHERE id = :id`,
      { ...payload, id: req.params.id }
    );

    if (req.file && existing.image_path) {
      await removeUploadedFile(existing.image_path);
    }

    const [rows] = await pool.execute('SELECT * FROM assets WHERE id = :id', { id: req.params.id });
    return res.json(withComputedFields(rows[0]));
  } catch (error) {
    await removeUploadedFile(toPublicImagePath(req.file));
    return next(error);
  }
});

assetsRouter.delete('/:id', async (req, res, next) => {
  try {
    const [existingRows] = await pool.execute('SELECT * FROM assets WHERE id = :id', { id: req.params.id });
    if (!existingRows.length) {
      return res.status(404).json({ message: 'Asset not found.' });
    }

    await pool.execute('DELETE FROM assets WHERE id = :id', { id: req.params.id });
    await removeUploadedFile(existingRows[0].image_path);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
