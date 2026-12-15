const express = require('express');
const {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  getProjectFinancials,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', getProjects);
router.post('/', createProject);
router.get('/:id/financials', getProjectFinancials);
router.put('/:id', updateProject);
router.delete('/:id', authorize('admin'), deleteProject);

module.exports = router;
