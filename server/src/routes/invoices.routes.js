import { Router } from 'express';
import { download, generate, getNextNumber, list } from '../controllers/invoices.controller.js';

const router = Router();

router.get('/next-number', getNextNumber);
router.post('/generate', generate);
router.get('/', list);
router.get('/:number/pdf', download);

export default router;
